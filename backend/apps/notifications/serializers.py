from rest_framework import serializers
from .models import Notification, ChatMessage

class NotificationSerializer(serializers.ModelSerializer):
    group_name = serializers.CharField(source='group.name', read_only=True)

    class Meta:
        model = Notification
        fields = [
            'id', 'group', 'group_name', 'title', 'title_am',
            'message', 'message_am', 'notification_type',
            'is_read', 'link_url', 'created_at'
        ]


class ChatMessageSerializer(serializers.ModelSerializer):
    sender_name = serializers.CharField(source='sender.full_name', read_only=True)
    sender_email = serializers.CharField(source='sender.email', read_only=True)
    recipient_name = serializers.CharField(source='recipient.full_name', read_only=True)
    recipient_email = serializers.CharField(source='recipient.email', read_only=True)
    group_name = serializers.CharField(source='group.name', read_only=True)
    reply_to_preview = serializers.SerializerMethodField()
    is_forwarded = serializers.SerializerMethodField()

    class Meta:
        model = ChatMessage
        fields = [
            'id', 'sender', 'sender_name', 'sender_email',
            'recipient', 'recipient_name', 'recipient_email',
            'group', 'group_name', 'message',
            'is_read', 'read_at',
            'is_edited', 'edited_at',
            'is_pinned', 'pinned_at', 'pinned_by',
            'reply_to', 'reply_to_preview',
            'forwarded_from_user', 'forwarded_from_name', 'is_forwarded',
            'created_at', 'updated_at',
        ]

    def get_reply_to_preview(self, obj):
        if not obj.reply_to_id or not obj.reply_to:
            return None
        return {
            'id': str(obj.reply_to.id),
            'sender': str(obj.reply_to.sender_id),
            'sender_name': obj.reply_to.sender.full_name if obj.reply_to.sender else 'Unknown',
            'message': obj.reply_to.message,
        }

    def get_is_forwarded(self, obj):
        return bool(obj.forwarded_from_name or obj.forwarded_from_user_id)

