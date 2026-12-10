from django.db import transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import permissions, status, views
from rest_framework.response import Response

from apps.accounts.models import User
from apps.groups.models import EqubGroup, GroupMembership, TreasurerAssignmentRecord
from .models import ChatMessage
from .serializers import ChatMessageSerializer


def get_user_role(user):
    """Determine the primary role for chat authorization."""
    if user.is_platform_admin or user.is_superuser:
        return 'SUPER_ADMIN'

    if hasattr(user, 'organizer_profile') or EqubGroup.objects.filter(organizer=user).exists():
        return 'ORGANIZER'

    # Check if active treasurer in any group
    is_treasurer = GroupMembership.objects.filter(
        user=user,
        status=GroupMembership.MembershipStatus.ACTIVE,
        role_assignments__role__code='GROUP_TREASURER'
    ).exists() or TreasurerAssignmentRecord.objects.filter(user=user, is_active=True).exists()
    if is_treasurer:
        return 'TREASURER'

    return 'MEMBER'


def check_chat_permission(user_a, user_b):
    """
    Enforces strict chat boundaries:
    - Super Admin <-> Organizer (ALLOWED)
    - Organizer <-> Member / Treasurer (ALLOWED)
    - Super Admin <-> Member / Treasurer (STRICTLY FORBIDDEN)
    - Member <-> Member (FORBIDDEN)
    - Treasurer <-> Treasurer / Member (FORBIDDEN)
    """
    role_a = get_user_role(user_a)
    role_b = get_user_role(user_b)

    # 1. Super Admin <-> Organizer
    if (role_a == 'SUPER_ADMIN' and role_b == 'ORGANIZER') or (role_b == 'SUPER_ADMIN' and role_a == 'ORGANIZER'):
        return True, None

    # 2. Organizer <-> Member or Treasurer
    if (role_a == 'ORGANIZER' and role_b in ['MEMBER', 'TREASURER']) or (role_b == 'ORGANIZER' and role_a in ['MEMBER', 'TREASURER']):
        return True, None

    # 3. Super Admin <-> Member / Treasurer
    if (role_a == 'SUPER_ADMIN' and role_b in ['MEMBER', 'TREASURER']) or (role_b == 'SUPER_ADMIN' and role_a in ['MEMBER', 'TREASURER']):
        return False, "Super Admin can only communicate directly with Organizers. Direct chat with Members or Treasurers is not permitted."

    # 4. Member / Treasurer <-> Member / Treasurer
    if role_a in ['MEMBER', 'TREASURER'] and role_b in ['MEMBER', 'TREASURER']:
        return False, "Chat is only permitted between Members/Treasurers and their Group Organizer."

    return False, "Communication between these two accounts is not permitted."


def _build_contact_entry(current_user, other_user, role, role_label, group_name, group_id=None):
    """Build a standardized chat contact summary with unread counts and last message receipt state."""
    unread = ChatMessage.objects.filter(
        sender=other_user,
        recipient=current_user,
        is_read=False,
        deleted_for_recipient=False,
    ).count()
    last_msg = ChatMessage.objects.filter(
        Q(sender=current_user, recipient=other_user, deleted_for_sender=False) |
        Q(sender=other_user, recipient=current_user, deleted_for_recipient=False)
    ).order_by('-created_at').first()

    entry = {
        'id': str(other_user.id),
        'full_name': other_user.full_name,
        'email': other_user.email,
        'role': role,
        'role_label': role_label,
        'group_name': group_name,
        'unread_count': unread,
        'last_message': last_msg.message if last_msg else '',
        'last_message_time': last_msg.created_at.isoformat() if last_msg else None,
        'last_message_sender_id': str(last_msg.sender_id) if last_msg else None,
        'last_message_is_read': bool(last_msg.is_read) if last_msg else False,
        'last_message_is_forwarded': bool(last_msg and (last_msg.forwarded_from_name or last_msg.forwarded_from_user_id)),
    }
    if group_id is not None:
        entry['group_id'] = str(group_id)
    return entry


def _resolve_group(group_id):
    if not group_id:
        return None
    try:
        return EqubGroup.objects.get(id=group_id)
    except (EqubGroup.DoesNotExist, ValueError):
        return None


class ChatContactsView(views.APIView):
    """
    Returns the allowed list of chat contacts based on the user's role.
    - Super Admin: List of all Organizers.
    - Organizer: Super Admin + all Members & Treasurers in their groups (grouped for dropdown selection).
    - Member / Treasurer: The Organizer(s) of their Equb group(s).
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        role = get_user_role(user)
        contacts = []
        super_admins = []
        group_members = []

        if role == 'SUPER_ADMIN':
            organizers = User.objects.filter(
                Q(organized_groups__isnull=False) | Q(organizer_profile__isnull=False)
            ).exclude(id=user.id).distinct()

            for org in organizers:
                groups_list = list(EqubGroup.objects.filter(organizer=org).values_list('name', flat=True)[:3])
                group_desc = ", ".join(groups_list) if groups_list else "Organizer"
                contacts.append(_build_contact_entry(
                    user, org, 'ORGANIZER', 'Group Organizer', group_desc
                ))

        elif role == 'ORGANIZER':
            sa_users = User.objects.filter(
                Q(is_platform_admin=True) | Q(is_superuser=True)
            ).filter(is_active=True).distinct()

            for sa in sa_users:
                sa_contact = _build_contact_entry(
                    user, sa, 'SUPER_ADMIN', 'Platform Super Admin', 'Platform Support & Administration'
                )
                super_admins.append(sa_contact)
                contacts.append(sa_contact)

            org_groups = EqubGroup.objects.filter(organizer=user)
            memberships = GroupMembership.objects.filter(
                group__in=org_groups,
                status=GroupMembership.MembershipStatus.ACTIVE
            ).exclude(user=user).select_related('user', 'group').prefetch_related('role_assignments__role')

            seen_user_ids = set()
            for m in memberships:
                member_user = m.user
                is_tre = (
                    any(ra.role.code == 'GROUP_TREASURER' for ra in m.role_assignments.all())
                    or TreasurerAssignmentRecord.objects.filter(group=m.group, user=member_user, is_active=True).exists()
                )
                role_label = 'Treasurer' if is_tre else 'Member'
                contact_role = 'TREASURER' if is_tre else 'MEMBER'

                member_contact = _build_contact_entry(
                    user, member_user, contact_role, role_label, m.group.name, group_id=m.group.id
                )
                group_members.append(member_contact)
                if member_user.id not in seen_user_ids:
                    seen_user_ids.add(member_user.id)
                    contacts.append(member_contact)

        else:
            user_groups = EqubGroup.objects.filter(
                memberships__user=user,
                memberships__status=GroupMembership.MembershipStatus.ACTIVE
            ).select_related('organizer').distinct()

            seen_orgs = set()
            for g in user_groups:
                org = g.organizer
                if org.id not in seen_orgs:
                    seen_orgs.add(org.id)
                    contacts.append(_build_contact_entry(
                        user, org, 'ORGANIZER', 'Group Organizer', g.name, group_id=g.id
                    ))

        total_unread = sum(c['unread_count'] for c in contacts)

        return Response({
            'current_user_role': role,
            'total_unread': total_unread,
            'contacts': contacts,
            'super_admins': super_admins,
            'group_members': group_members
        })


class ChatMessagesView(views.APIView):
    """
    Handles bidirectional message retrieval and sending.
    - GET ?recipient_id=<uuid>
    - POST { recipient_id, message, group_id?, reply_to_id? }
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        recipient_id = request.query_params.get('recipient_id')
        if not recipient_id:
            return Response({'error': 'recipient_id query parameter is required.'}, status=status.HTTP_400_BAD_REQUEST)

        recipient = get_object_or_404(User, id=recipient_id)

        allowed, err_msg = check_chat_permission(request.user, recipient)
        if not allowed:
            return Response({'error': err_msg}, status=status.HTTP_403_FORBIDDEN)

        # Mark unread incoming messages from this recipient as read (for double-check receipt)
        now = timezone.now()
        ChatMessage.objects.filter(
            sender=recipient,
            recipient=request.user,
            is_read=False,
            deleted_for_recipient=False,
        ).update(is_read=True, read_at=now)

        messages = ChatMessage.objects.filter(
            Q(sender=request.user, recipient=recipient, deleted_for_sender=False) |
            Q(sender=recipient, recipient=request.user, deleted_for_recipient=False)
        ).select_related(
            'sender', 'recipient', 'group', 'reply_to', 'reply_to__sender', 'forwarded_from_user', 'pinned_by'
        ).order_by('created_at')

        serializer = ChatMessageSerializer(messages, many=True)
        return Response({
            'recipient': {
                'id': str(recipient.id),
                'full_name': recipient.full_name,
                'email': recipient.email,
                'role': get_user_role(recipient)
            },
            'messages': serializer.data
        })

    def post(self, request):
        recipient_id = request.data.get('recipient_id')
        message_text = (request.data.get('message') or '').strip()
        group_id = request.data.get('group_id')
        reply_to_id = request.data.get('reply_to_id')

        if not recipient_id:
            return Response({'error': 'recipient_id is required.'}, status=status.HTTP_400_BAD_REQUEST)

        if not message_text:
            return Response({'error': 'message content cannot be blank.'}, status=status.HTTP_400_BAD_REQUEST)

        recipient = get_object_or_404(User, id=recipient_id)

        allowed, err_msg = check_chat_permission(request.user, recipient)
        if not allowed:
            return Response({'error': err_msg}, status=status.HTTP_403_FORBIDDEN)

        reply_to = None
        if reply_to_id:
            reply_to = ChatMessage.objects.filter(
                id=reply_to_id
            ).filter(
                Q(sender=request.user, recipient=recipient) | Q(sender=recipient, recipient=request.user)
            ).first()
            if not reply_to:
                return Response(
                    {'error': 'Replied message was not found in this conversation.'},
                    status=status.HTTP_400_BAD_REQUEST
                )

        chat_message = ChatMessage.objects.create(
            sender=request.user,
            recipient=recipient,
            group=_resolve_group(group_id),
            reply_to=reply_to,
            message=message_text
        )

        serializer = ChatMessageSerializer(chat_message)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class ChatMessageDetailView(views.APIView):
    """
    Handles editing and deleting a specific chat message by its sender.
    - PATCH { message }
    - DELETE
    """
    permission_classes = [permissions.IsAuthenticated]

    def _get_sender_owned_message(self, request, message_id):
        msg = get_object_or_404(
            ChatMessage.objects.select_related('sender', 'recipient', 'group', 'reply_to', 'reply_to__sender'),
            id=message_id
        )
        if msg.sender_id != request.user.id:
            return None, Response(
                {'error': 'Only the sender can edit or delete this message.'},
                status=status.HTTP_403_FORBIDDEN
            )
        allowed, err_msg = check_chat_permission(request.user, msg.recipient)
        if not allowed:
            return None, Response({'error': err_msg}, status=status.HTTP_403_FORBIDDEN)
        return msg, None

    def patch(self, request, message_id):
        msg, err_response = self._get_sender_owned_message(request, message_id)
        if err_response:
            return err_response

        if msg.forwarded_from_name or msg.forwarded_from_user_id:
            return Response(
                {'error': 'Forwarded messages cannot be edited.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        new_text = (request.data.get('message') or '').strip()
        if not new_text:
            return Response({'error': 'message content cannot be blank.'}, status=status.HTTP_400_BAD_REQUEST)

        if new_text != msg.message:
            msg.message = new_text
            msg.is_edited = True
            msg.edited_at = timezone.now()
            msg.save(update_fields=['message', 'is_edited', 'edited_at', 'updated_at'])

        serializer = ChatMessageSerializer(msg)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def delete(self, request, message_id):
        scope = (request.query_params.get('scope') or request.data.get('scope') or '').strip().lower()
        also_for_peer = request.data.get('also_delete_for_recipient')
        is_self_delete = scope == 'self' or (also_for_peer is False and scope != 'everyone')

        if is_self_delete:
            msg = get_object_or_404(
                ChatMessage.objects.select_related('sender', 'recipient'),
                id=message_id
            )
            if request.user.id not in (msg.sender_id, msg.recipient_id):
                return Response(
                    {'error': 'You do not have permission to delete this message.'},
                    status=status.HTTP_403_FORBIDDEN
                )
            peer = msg.recipient if msg.sender_id == request.user.id else msg.sender
            allowed, err_msg = check_chat_permission(request.user, peer)
            if not allowed:
                return Response({'error': err_msg}, status=status.HTTP_403_FORBIDDEN)

            deleted_id = str(msg.id)
            if msg.sender_id == request.user.id:
                msg.deleted_for_sender = True
                update_field = 'deleted_for_sender'
            else:
                msg.deleted_for_recipient = True
                update_field = 'deleted_for_recipient'

            if msg.deleted_for_sender and msg.deleted_for_recipient:
                msg.delete()
            else:
                msg.save(update_fields=[update_field, 'updated_at'])

            return Response({'deleted': True, 'scope': 'self', 'id': deleted_id}, status=status.HTTP_200_OK)

        msg, err_response = self._get_sender_owned_message(request, message_id)
        if err_response:
            return err_response

        deleted_id = str(msg.id)
        msg.delete()
        return Response({'deleted': True, 'scope': 'everyone', 'id': deleted_id}, status=status.HTTP_200_OK)


class ChatMessageBulkDeleteView(views.APIView):
    """
    Deletes or hides multiple selected messages in one atomic operation.
    - POST { message_ids: [...], also_delete_for_recipient?: bool }
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        raw_ids = request.data.get('message_ids', [])
        if not isinstance(raw_ids, list) or not raw_ids:
            return Response(
                {'error': 'message_ids must be a non-empty list.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        also_for_peer = bool(request.data.get('also_delete_for_recipient', False))
        unique_ids = list(dict.fromkeys(str(mid) for mid in raw_ids if mid))
        messages = list(
            ChatMessage.objects.filter(id__in=unique_ids).select_related('sender', 'recipient')
        )
        if not messages:
            return Response({'error': 'No matching chat messages found.'}, status=status.HTTP_404_NOT_FOUND)

        for msg in messages:
            if request.user.id not in (msg.sender_id, msg.recipient_id):
                return Response(
                    {'error': 'You do not have permission to delete one or more selected messages.'},
                    status=status.HTTP_403_FORBIDDEN
                )

        deleted_ids = []
        with transaction.atomic():
            for msg in messages:
                deleted_ids.append(str(msg.id))
                if also_for_peer and msg.sender_id == request.user.id:
                    msg.delete()
                else:
                    if msg.sender_id == request.user.id:
                        msg.deleted_for_sender = True
                        update_field = 'deleted_for_sender'
                    else:
                        msg.deleted_for_recipient = True
                        update_field = 'deleted_for_recipient'
                    if msg.deleted_for_sender and msg.deleted_for_recipient:
                        msg.delete()
                    else:
                        msg.save(update_fields=[update_field, 'updated_at'])

        return Response({
            'deleted_count': len(deleted_ids),
            'deleted_ids': deleted_ids,
        }, status=status.HTTP_200_OK)


class ChatMessagePinView(views.APIView):
    """
    Pins or unpins a message in a 1-on-1 conversation for either participant.
    - POST { is_pinned?: bool }
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, message_id):
        msg = get_object_or_404(
            ChatMessage.objects.select_related('sender', 'recipient', 'group', 'reply_to', 'reply_to__sender', 'forwarded_from_user', 'pinned_by'),
            id=message_id
        )
        if request.user.id not in (msg.sender_id, msg.recipient_id):
            return Response(
                {'error': 'You do not have permission to pin or unpin this message.'},
                status=status.HTTP_403_FORBIDDEN
            )
        if (msg.sender_id == request.user.id and msg.deleted_for_sender) or (
            msg.recipient_id == request.user.id and msg.deleted_for_recipient
        ):
            return Response({'error': 'Message not found.'}, status=status.HTTP_404_NOT_FOUND)

        peer = msg.recipient if msg.sender_id == request.user.id else msg.sender
        allowed, err_msg = check_chat_permission(request.user, peer)
        if not allowed:
            return Response({'error': err_msg}, status=status.HTTP_403_FORBIDDEN)

        desired = request.data.get('is_pinned')
        new_pin_state = (not msg.is_pinned) if desired is None else bool(desired)
        msg.is_pinned = new_pin_state
        msg.pinned_at = timezone.now() if new_pin_state else None
        msg.pinned_by = request.user if new_pin_state else None
        msg.save(update_fields=['is_pinned', 'pinned_at', 'pinned_by', 'updated_at'])

        serializer = ChatMessageSerializer(msg)
        return Response(serializer.data, status=status.HTTP_200_OK)


class ChatMessageForwardView(views.APIView):
    """
    Forwards an existing chat message (sent or received) to one or more permitted contacts.
    - POST { recipient_id } or { recipient_ids: [...], group_id? }
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, message_id):
        original = get_object_or_404(
            ChatMessage.objects.select_related('sender', 'recipient', 'forwarded_from_user'),
            id=message_id
        )

        # Only participants of the original conversation may forward the message
        if request.user.id not in (original.sender_id, original.recipient_id):
            return Response(
                {'error': 'You do not have permission to forward this message.'},
                status=status.HTTP_403_FORBIDDEN
            )

        if hasattr(request.data, 'getlist'):
            recipient_ids = request.data.getlist('recipient_ids')
            if not recipient_ids:
                single_id = request.data.get('recipient_id')
                recipient_ids = [single_id] if single_id else []
        else:
            recipient_ids = request.data.get('recipient_ids')
            if not recipient_ids:
                single_id = request.data.get('recipient_id')
                recipient_ids = [single_id] if single_id else []

        if not isinstance(recipient_ids, list) or len(recipient_ids) == 0:
            return Response(
                {'error': 'At least one recipient_id is required to forward a message.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Deduplicate preserving order
        unique_recipient_ids = list(dict.fromkeys(str(rid) for rid in recipient_ids if rid))
        targets = []
        for rid in unique_recipient_ids:
            target = get_object_or_404(User, id=rid)
            allowed, err_msg = check_chat_permission(request.user, target)
            if not allowed:
                return Response({'error': err_msg}, status=status.HTTP_403_FORBIDDEN)
            targets.append(target)

        orig_user = original.forwarded_from_user or original.sender
        orig_name = original.forwarded_from_name or original.sender.full_name or original.sender.email
        group = _resolve_group(request.data.get('group_id')) or original.group

        created_messages = []
        with transaction.atomic():
            for target in targets:
                forwarded = ChatMessage.objects.create(
                    sender=request.user,
                    recipient=target,
                    group=group,
                    message=original.message,
                    forwarded_from_user=orig_user,
                    forwarded_from_name=orig_name
                )
                created_messages.append(forwarded)

        serializer = ChatMessageSerializer(created_messages, many=True)
        return Response({
            'forwarded_count': len(created_messages),
            'messages': serializer.data
        }, status=status.HTTP_201_CREATED)
