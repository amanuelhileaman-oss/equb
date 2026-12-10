import uuid
from django.test import TestCase
from rest_framework.test import APIClient
from rest_framework import status
from django.utils import timezone
from apps.accounts.models import User
from apps.groups.models import EqubGroup, GroupMembership
from apps.authorization.models import GroupRole, MembershipRoleAssignment
from apps.notifications.models import ChatMessage


class BidirectionalChatTests(TestCase):
    def setUp(self):
        self.client = APIClient()

        # 1. Super Admin
        self.super_admin = User.objects.create_superuser(
            email='superadmin@equb.et',
            password='TestPassword123!',
            full_name='Super Admin'
        )

        # 2. Organizer
        self.organizer = User.objects.create_user(
            email='organizer@equb.et',
            password='TestPassword123!',
            full_name='Abebe Organizer'
        )

        # 3. Group
        self.group = EqubGroup.objects.create(
            name='Arada Equb',
            organizer=self.organizer,
            contribution_amount=1000,
            start_date=timezone.now().date(),
            status=EqubGroup.GroupStatus.ACTIVE
        )

        # 4. Member
        self.member = User.objects.create_user(
            email='member@equb.et',
            password='TestPassword123!',
            full_name='Chala Member'
        )
        self.member_membership = GroupMembership.objects.create(
            group=self.group,
            user=self.member,
            status=GroupMembership.MembershipStatus.ACTIVE
        )

        # 5. Treasurer
        self.treasurer = User.objects.create_user(
            email='treasurer@equb.et',
            password='TestPassword123!',
            full_name='Dawit Treasurer'
        )
        self.treasurer_membership = GroupMembership.objects.create(
            group=self.group,
            user=self.treasurer,
            status=GroupMembership.MembershipStatus.ACTIVE
        )
        treasurer_role, _ = GroupRole.objects.get_or_create(code='GROUP_TREASURER', defaults={'name': 'Group Treasurer'})
        MembershipRoleAssignment.objects.create(membership=self.treasurer_membership, role=treasurer_role)

    def test_super_admin_organizer_chat_allowed(self):
        # Super Admin sends message to Organizer
        self.client.force_authenticate(user=self.super_admin)
        res = self.client.post('/api/v1/chat/messages/', {
            'recipient_id': str(self.organizer.id),
            'message': 'Hello Organizer, how is the group progressing?'
        })
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(ChatMessage.objects.count(), 1)

        # Organizer retrieves messages and replies
        self.client.force_authenticate(user=self.organizer)
        get_res = self.client.get(f'/api/v1/chat/messages/?recipient_id={self.super_admin.id}')
        self.assertEqual(get_res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(get_res.data['messages']), 1)

        # Organizer sends reply
        reply_res = self.client.post('/api/v1/chat/messages/', {
            'recipient_id': str(self.super_admin.id),
            'message': 'Hello Super Admin! Everything is going smoothly.'
        })
        self.assertEqual(reply_res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(ChatMessage.objects.count(), 2)

    def test_organizer_member_and_treasurer_chat_allowed(self):
        # Organizer sends message to Member
        self.client.force_authenticate(user=self.organizer)
        res = self.client.post('/api/v1/chat/messages/', {
            'recipient_id': str(self.member.id),
            'message': 'Welcome to Arada Equb!'
        })
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)

        # Member sees messages and replies to Organizer
        self.client.force_authenticate(user=self.member)
        reply_res = self.client.post('/api/v1/chat/messages/', {
            'recipient_id': str(self.organizer.id),
            'message': 'Thank you Organizer!'
        })
        self.assertEqual(reply_res.status_code, status.HTTP_201_CREATED)

        # Treasurer chats with Organizer
        self.client.force_authenticate(user=self.treasurer)
        tre_res = self.client.post('/api/v1/chat/messages/', {
            'recipient_id': str(self.organizer.id),
            'message': 'Contributions reconciled.'
        })
        self.assertEqual(tre_res.status_code, status.HTTP_201_CREATED)

    def test_super_admin_cannot_chat_with_member_or_treasurer(self):
        # Super Admin attempts to message Member -> 403 Forbidden
        self.client.force_authenticate(user=self.super_admin)
        res = self.client.post('/api/v1/chat/messages/', {
            'recipient_id': str(self.member.id),
            'message': 'Direct message from SA'
        })
        self.assertEqual(res.status_code, status.HTTP_403_FORBIDDEN)
        self.assertIn('Super Admin can only communicate directly with Organizers', res.data['error'])

        # Super Admin attempts to message Treasurer -> 403 Forbidden
        res_tre = self.client.post('/api/v1/chat/messages/', {
            'recipient_id': str(self.treasurer.id),
            'message': 'Direct message to Treasurer'
        })
        self.assertEqual(res_tre.status_code, status.HTTP_403_FORBIDDEN)

        # Member attempts to message Super Admin -> 403 Forbidden
        self.client.force_authenticate(user=self.member)
        res_mem = self.client.post('/api/v1/chat/messages/', {
            'recipient_id': str(self.super_admin.id),
            'message': 'Attempt to contact SA'
        })
        self.assertEqual(res_mem.status_code, status.HTTP_403_FORBIDDEN)

    def test_member_cannot_chat_with_another_member(self):
        other_member = User.objects.create_user(
            email='other_member@equb.et',
            password='TestPassword123!',
            full_name='Other Member'
        )
        GroupMembership.objects.create(
            group=self.group,
            user=other_member,
            status=GroupMembership.MembershipStatus.ACTIVE
        )

        self.client.force_authenticate(user=self.member)
        res = self.client.post('/api/v1/chat/messages/', {
            'recipient_id': str(other_member.id),
            'message': 'Hey peer member'
        })
        self.assertEqual(res.status_code, status.HTTP_403_FORBIDDEN)

    def test_organizer_contacts_returns_grouped_dropdown_options(self):
        self.client.force_authenticate(user=self.organizer)
        res = self.client.get('/api/v1/chat/contacts/')
        self.assertEqual(res.status_code, status.HTTP_200_OK)

        data = res.data
        self.assertEqual(data['current_user_role'], 'ORGANIZER')
        self.assertTrue(len(data['super_admins']) >= 1)
        self.assertEqual(data['super_admins'][0]['role'], 'SUPER_ADMIN')
        self.assertTrue(len(data['group_members']) >= 2)
        # Should contain member and treasurer
        roles = [m['role'] for m in data['group_members']]
        self.assertIn('MEMBER', roles)
        self.assertIn('TREASURER', roles)

    def test_member_contacts_only_contains_organizer(self):
        self.client.force_authenticate(user=self.member)
        res = self.client.get('/api/v1/chat/contacts/')
        self.assertEqual(res.status_code, status.HTTP_200_OK)

        contacts = res.data['contacts']
        self.assertEqual(len(contacts), 1)
        self.assertEqual(contacts[0]['role'], 'ORGANIZER')
        self.assertEqual(contacts[0]['id'], str(self.organizer.id))

    def test_seen_receipt_double_check_state(self):
        # Super Admin sends message -> initially unread (single check)
        self.client.force_authenticate(user=self.super_admin)
        send_res = self.client.post('/api/v1/chat/messages/', {
            'recipient_id': str(self.organizer.id),
            'message': 'Please verify monthly ledger.'
        })
        self.assertEqual(send_res.status_code, status.HTTP_201_CREATED)
        self.assertFalse(send_res.data['is_read'])
        self.assertIsNone(send_res.data['read_at'])
        msg_id = send_res.data['id']

        # Organizer opens chat -> message marked read with read_at timestamp
        self.client.force_authenticate(user=self.organizer)
        self.client.get(f'/api/v1/chat/messages/?recipient_id={self.super_admin.id}')

        # Super Admin refreshes thread -> sees is_read=True (double check)
        self.client.force_authenticate(user=self.super_admin)
        sa_get = self.client.get(f'/api/v1/chat/messages/?recipient_id={self.organizer.id}')
        self.assertEqual(sa_get.status_code, status.HTTP_200_OK)
        self.assertEqual(sa_get.data['messages'][0]['id'], msg_id)
        self.assertTrue(sa_get.data['messages'][0]['is_read'])
        self.assertIsNotNone(sa_get.data['messages'][0]['read_at'])

    def test_edit_and_delete_own_message(self):
        self.client.force_authenticate(user=self.organizer)
        send_res = self.client.post('/api/v1/chat/messages/', {
            'recipient_id': str(self.treasurer.id),
            'message': 'Initial typo text'
        })
        msg_id = send_res.data['id']

        # Recipient cannot edit sender's message
        self.client.force_authenticate(user=self.treasurer)
        forbidden_edit = self.client.patch(f'/api/v1/chat/messages/{msg_id}/', {
            'message': 'Tampered text'
        })
        self.assertEqual(forbidden_edit.status_code, status.HTTP_403_FORBIDDEN)

        # Blank edit rejected
        self.client.force_authenticate(user=self.organizer)
        blank_edit = self.client.patch(f'/api/v1/chat/messages/{msg_id}/', {
            'message': '   '
        })
        self.assertEqual(blank_edit.status_code, status.HTTP_400_BAD_REQUEST)

        # Sender edits message
        edit_res = self.client.patch(f'/api/v1/chat/messages/{msg_id}/', {
            'message': 'Corrected ledger note'
        })
        self.assertEqual(edit_res.status_code, status.HTTP_200_OK)
        self.assertEqual(edit_res.data['message'], 'Corrected ledger note')
        self.assertTrue(edit_res.data['is_edited'])
        self.assertIsNotNone(edit_res.data['edited_at'])

        # Recipient cannot delete sender's message
        self.client.force_authenticate(user=self.treasurer)
        forbidden_del = self.client.delete(f'/api/v1/chat/messages/{msg_id}/')
        self.assertEqual(forbidden_del.status_code, status.HTTP_403_FORBIDDEN)

        # Sender deletes message
        self.client.force_authenticate(user=self.organizer)
        del_res = self.client.delete(f'/api/v1/chat/messages/{msg_id}/')
        self.assertEqual(del_res.status_code, status.HTTP_200_OK)
        self.assertTrue(del_res.data['deleted'])
        self.assertFalse(ChatMessage.objects.filter(id=msg_id).exists())

    def test_reply_quote_and_cross_conversation_rejection(self):
        # Organizer messages Member
        self.client.force_authenticate(user=self.organizer)
        orig_res = self.client.post('/api/v1/chat/messages/', {
            'recipient_id': str(self.member.id),
            'message': 'Contribution due Friday.'
        })
        orig_id = orig_res.data['id']

        # Member replies quoting that message
        self.client.force_authenticate(user=self.member)
        reply_res = self.client.post('/api/v1/chat/messages/', {
            'recipient_id': str(self.organizer.id),
            'message': 'Got it, I will pay tomorrow.',
            'reply_to_id': orig_id
        })
        self.assertEqual(reply_res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(reply_res.data['reply_to'], uuid.UUID(orig_id))
        self.assertEqual(reply_res.data['reply_to_preview']['message'], 'Contribution due Friday.')
        self.assertEqual(reply_res.data['reply_to_preview']['sender_name'], 'Abebe Organizer')

        # Cannot quote a message from a different conversation (Organizer <-> Treasurer)
        self.client.force_authenticate(user=self.organizer)
        cross_res = self.client.post('/api/v1/chat/messages/', {
            'recipient_id': str(self.treasurer.id),
            'message': 'Trying cross quote',
            'reply_to_id': orig_id
        })
        self.assertEqual(cross_res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_forward_message_respects_role_boundaries(self):
        # Treasurer sends message to Organizer
        self.client.force_authenticate(user=self.treasurer)
        tre_msg = self.client.post('/api/v1/chat/messages/', {
            'recipient_id': str(self.organizer.id),
            'message': 'Bank slip verified for Round 3.'
        })
        tre_msg_id = tre_msg.data['id']

        # Organizer forwards Treasurer's message to Super Admin (ALLOWED)
        self.client.force_authenticate(user=self.organizer)
        fwd_res = self.client.post(f'/api/v1/chat/messages/{tre_msg_id}/forward/', {
            'recipient_ids': [str(self.super_admin.id)]
        })
        self.assertEqual(fwd_res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(fwd_res.data['forwarded_count'], 1)
        fwd_msg = fwd_res.data['messages'][0]
        self.assertTrue(fwd_msg['is_forwarded'])
        self.assertEqual(fwd_msg['forwarded_from_name'], 'Dawit Treasurer')
        self.assertEqual(fwd_msg['message'], 'Bank slip verified for Round 3.')

        # Forwarded messages cannot be edited
        edit_fwd = self.client.patch(f'/api/v1/chat/messages/{fwd_msg["id"]}/', {
            'message': 'Altered forward'
        })
        self.assertEqual(edit_fwd.status_code, status.HTTP_400_BAD_REQUEST)

        # Treasurer cannot forward their message directly to Super Admin (FORBIDDEN)
        self.client.force_authenticate(user=self.treasurer)
        bad_fwd = self.client.post(f'/api/v1/chat/messages/{tre_msg_id}/forward/', {
            'recipient_ids': [str(self.super_admin.id)]
        })
        self.assertEqual(bad_fwd.status_code, status.HTTP_403_FORBIDDEN)

        # Unrelated Member cannot forward Organizer <-> Treasurer message (FORBIDDEN)
        self.client.force_authenticate(user=self.member)
        unauth_fwd = self.client.post(f'/api/v1/chat/messages/{tre_msg_id}/forward/', {
            'recipient_ids': [str(self.organizer.id)]
        })
        self.assertEqual(unauth_fwd.status_code, status.HTTP_403_FORBIDDEN)

    def test_telegram_delete_for_me_vs_everyone_bulk_delete_and_pin(self):
        # 1. Pin / Unpin message
        self.client.force_authenticate(user=self.organizer)
        m1 = self.client.post('/api/v1/chat/messages/', {
            'recipient_id': str(self.member.id),
            'message': 'Important rule notice.'
        }).data
        m2 = self.client.post('/api/v1/chat/messages/', {
            'recipient_id': str(self.member.id),
            'message': 'Second message to delete for self only.'
        }).data

        # Pin by recipient (Member) -> allowed
        self.client.force_authenticate(user=self.member)
        pin_res = self.client.post(f"/api/v1/chat/messages/{m1['id']}/pin/", {'is_pinned': True}, format='json')
        self.assertEqual(pin_res.status_code, status.HTTP_200_OK)
        self.assertTrue(pin_res.data['is_pinned'])

        # Unrelated Treasurer cannot pin
        self.client.force_authenticate(user=self.treasurer)
        bad_pin = self.client.post(f"/api/v1/chat/messages/{m1['id']}/pin/", {'is_pinned': True}, format='json')
        self.assertEqual(bad_pin.status_code, status.HTTP_403_FORBIDDEN)

        # 2. Delete for me only (?scope=self) keeps message visible to peer
        self.client.force_authenticate(user=self.member)
        self_del = self.client.delete(f"/api/v1/chat/messages/{m2['id']}/?scope=self")
        self.assertEqual(self_del.status_code, status.HTTP_200_OK)
        self.assertEqual(self_del.data['scope'], 'self')

        mem_msgs = self.client.get(f'/api/v1/chat/messages/?recipient_id={self.organizer.id}').data['messages']
        self.assertEqual([x['id'] for x in mem_msgs], [m1['id']])

        self.client.force_authenticate(user=self.organizer)
        org_msgs = self.client.get(f'/api/v1/chat/messages/?recipient_id={self.member.id}').data['messages']
        self.assertEqual(len(org_msgs), 2)

        # 3. Bulk delete for everyone by sender removes for both
        bulk_res = self.client.post('/api/v1/chat/messages/bulk-delete/', {
            'message_ids': [m1['id'], m2['id']],
            'also_delete_for_recipient': True
        }, format='json')
        self.assertEqual(bulk_res.status_code, status.HTTP_200_OK)
        self.assertEqual(bulk_res.data['deleted_count'], 2)
        self.assertFalse(ChatMessage.objects.filter(id__in=[m1['id'], m2['id']]).exists())
