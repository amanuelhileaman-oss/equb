from rest_framework import status
from rest_framework.test import APITestCase

from apps.accounts.models import User
from apps.audit_app.models import SocialMediaLink, resolve_social_media_url


class TestSocialMediaModule(APITestCase):
    def setUp(self):
        self.superadmin = User.objects.create_user(
            email="superadmin.social@digitalequb.et",
            password="AdminPassword123!",
            full_name="Super Admin Social",
            is_platform_admin=True,
            is_email_verified=True,
            account_status=User.AccountStatus.ACTIVE,
        )
        self.member = User.objects.create_user(
            email="member.social@digitalequb.et",
            password="MemberPassword123!",
            full_name="Member Social",
            is_platform_admin=False,
            is_email_verified=True,
            account_status=User.AccountStatus.ACTIVE,
        )

    def test_resolve_social_media_url_handles_usernames_and_urls(self):
        self.assertEqual(resolve_social_media_url("TELEGRAM", "@equb_admin"), "https://t.me/equb_admin")
        self.assertEqual(resolve_social_media_url("WHATSAPP", "+251 91-123-4567"), "https://wa.me/251911234567")
        self.assertEqual(resolve_social_media_url("TIKTOK", "equb.et"), "https://www.tiktok.com/@equb.et")
        self.assertEqual(resolve_social_media_url("FACEBOOK", "https://facebook.com/digitalequb"), "https://facebook.com/digitalequb")

        with self.assertRaises(ValueError):
            resolve_social_media_url("TELEGRAM", "javascript:alert(1)")

    def test_admin_permissions_enforced(self):
        res_anon = self.client.get("/api/v1/admin/social-media/")
        self.assertEqual(res_anon.status_code, status.HTTP_401_UNAUTHORIZED)

        self.client.force_authenticate(user=self.member)
        res_member = self.client.get("/api/v1/admin/social-media/")
        self.assertEqual(res_member.status_code, status.HTTP_403_FORBIDDEN)

    def test_superadmin_crud_and_public_endpoint(self):
        self.client.force_authenticate(user=self.superadmin)

        # Create using username
        create_tg = self.client.post(
            "/api/v1/admin/social-media/",
            {
                "platform": "TELEGRAM",
                "username_or_url": "@equb_superadmin",
                "display_order": 1,
                "is_active": True,
            },
            format="json",
        )
        self.assertEqual(create_tg.status_code, status.HTTP_201_CREATED)
        tg_id = create_tg.data["id"]
        self.assertEqual(create_tg.data["short_code"], "tg")
        self.assertEqual(create_tg.data["resolved_url"], "https://t.me/equb_superadmin")

        # Create inactive using full URL
        create_fb = self.client.post(
            "/api/v1/admin/social-media/",
            {
                "platform": "FACEBOOK",
                "username_or_url": "https://facebook.com/digitalequb",
                "display_order": 2,
                "is_active": False,
            },
            format="json",
        )
        self.assertEqual(create_fb.status_code, status.HTTP_201_CREATED)
        fb_id = create_fb.data["id"]

        # Public endpoint returns only active channels (unauthenticated)
        self.client.force_authenticate(user=None)
        public_res = self.client.get("/api/v1/public/social-media/")
        self.assertEqual(public_res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(public_res.data), 1)
        self.assertEqual(public_res.data[0]["id"], tg_id)

        # Update channel (activate Facebook and update URL)
        self.client.force_authenticate(user=self.superadmin)
        patch_res = self.client.patch(
            f"/api/v1/admin/social-media/{fb_id}/",
            {"is_active": True, "username_or_url": "digitalequb_official"},
            format="json",
        )
        self.assertEqual(patch_res.status_code, status.HTTP_200_OK)
        self.assertEqual(patch_res.data["resolved_url"], "https://facebook.com/digitalequb_official")

        # Public endpoint now returns both
        self.client.force_authenticate(user=None)
        public_res_2 = self.client.get("/api/v1/public/social-media/")
        self.assertEqual(len(public_res_2.data), 2)

        # Delete Telegram channel
        self.client.force_authenticate(user=self.superadmin)
        del_res = self.client.delete(f"/api/v1/admin/social-media/{tg_id}/")
        self.assertEqual(del_res.status_code, status.HTTP_200_OK)
        self.assertFalse(SocialMediaLink.objects.filter(id=tg_id).exists())

    def test_custom_other_social_media_with_color_and_icon(self):
        self.client.force_authenticate(user=self.superadmin)

        # Reject bare handle without domain for CUSTOM
        bad_res = self.client.post(
            "/api/v1/admin/social-media/",
            {
                "platform": "CUSTOM",
                "name": "Discord",
                "brand_color": "#5865F2",
                "icon_key": "chat",
                "username_or_url": "myserver",
            },
            format="json",
        )
        self.assertEqual(bad_res.status_code, status.HTTP_400_BAD_REQUEST)

        # Create custom channel with full URL, hex color, and symbol key
        good_res = self.client.post(
            "/api/v1/admin/social-media/",
            {
                "platform": "CUSTOM",
                "name": "Discord",
                "brand_color": "#5865F2",
                "icon_key": "discord",
                "username_or_url": "discord.gg/digitalequb",
                "display_order": 3,
                "is_active": True,
            },
            format="json",
        )
        self.assertEqual(good_res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(good_res.data["brand_color"], "#5865F2")
        self.assertEqual(good_res.data["icon_key"], "discord")
        self.assertEqual(good_res.data["resolved_url"], "https://discord.gg/digitalequb")

        self.client.force_authenticate(user=None)
        pub_res = self.client.get("/api/v1/public/social-media/")
        self.assertEqual(pub_res.status_code, status.HTTP_200_OK)
        self.assertEqual(pub_res.data[0]["brand_color"], "#5865F2")
        self.assertEqual(pub_res.data[0]["icon_key"], "discord")
