import React from 'react';
import {
  Globe,
  MessageCircle,
  MessageSquare,
  Phone,
  Mail,
  Send,
  Video,
  Users,
  AtSign,
  Share2,
} from 'lucide-react';

const PLATFORM_BRAND_STYLES = {
  FACEBOOK: {
    background: '#1877F2',
    color: '#ffffff',
    label: 'Facebook',
  },
  INSTAGRAM: {
    background: 'linear-gradient(45deg, #f09433 0%, #e6683c 25%, #dc2743 50%, #cc2366 75%, #bc1888 100%)',
    color: '#ffffff',
    label: 'Instagram',
  },
  WHATSAPP: {
    background: '#25D366',
    color: '#ffffff',
    label: 'WhatsApp',
  },
  X: {
    background: '#000000',
    color: '#ffffff',
    label: 'X',
  },
  TIKTOK: {
    background: '#010101',
    color: '#ffffff',
    label: 'TikTok',
  },
  TELEGRAM: {
    background: 'linear-gradient(180deg, #37aee2 0%, #1e96c8 100%)',
    color: '#ffffff',
    label: 'Telegram',
  },
  YOUTUBE: {
    background: '#FF0000',
    color: '#ffffff',
    label: 'YouTube',
  },
  LINKEDIN: {
    background: '#0A66C2',
    color: '#ffffff',
    label: 'LinkedIn',
  },
  CUSTOM: {
    background: '#5865F2',
    color: '#ffffff',
    label: 'Other Social Media',
  },
};

export const CUSTOM_ICON_OPTIONS = [
  { key: 'chat', label: 'Chat' },
  { key: 'discord', label: 'Discord' },
  { key: 'viber', label: 'Viber' },
  { key: 'snapchat', label: 'Snapchat' },
  { key: 'signal', label: 'Signal' },
  { key: 'wechat', label: 'WeChat' },
  { key: 'threads', label: 'Threads' },
  { key: 'reddit', label: 'Reddit' },
  { key: 'phone', label: 'Phone' },
  { key: 'mail', label: 'Email' },
  { key: 'send', label: 'Direct' },
  { key: 'video', label: 'Video' },
  { key: 'users', label: 'Community' },
  { key: 'globe', label: 'Website' },
];

function getContrastingTextColor(hexColor) {
  const hex = (hexColor || '').replace('#', '').trim();
  if (!/^[0-9a-fA-F]{3}$|^[0-9a-fA-F]{6}$/.test(hex)) {
    return '#ffffff';
  }
  const full = hex.length === 3 ? hex.split('').map((c) => c + c).join('') : hex;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.7 ? '#0f172a' : '#ffffff';
}

export function getSocialPlatformBrand(platform, brandColor = '') {
  const base = PLATFORM_BRAND_STYLES[(platform || 'CUSTOM').toUpperCase()] || PLATFORM_BRAND_STYLES.CUSTOM;
  if (brandColor && brandColor.trim()) {
    return {
      ...base,
      background: brandColor.trim(),
      color: getContrastingTextColor(brandColor.trim()),
    };
  }
  return base;
}

export function CustomSymbolGlyph({ iconKey = 'chat', size = 18 }) {
  switch ((iconKey || 'chat').toLowerCase()) {
    case 'discord':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M20.317 4.37a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
        </svg>
      );
    case 'snapchat':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12.065 2c2.526 0 4.844 1.31 5.063 4.828.057.92-.054 2.349-.161 3.457.339.137.716.082 1.055-.042.299-.11.635-.08.87.1.339.259.455.736.178 1.097-.304.395-.82.587-1.345.792-.226.088-.612.24-.701.477-.066.176.046.394.157.562 1.071 1.622 2.461 2.752 3.963 3.195.324.095.55.394.528.731-.027.419-.414.702-.864.803-.746.167-1.464.316-2.078.64-.268.141-.38.458-.481.751-.105.302-.226.649-.626.649-.261 0-.553-.09-.873-.17-.475-.118-1.015-.252-1.662-.252-.655 0-1.188.141-1.716.292-.723.208-1.364.392-2.067.392-.689 0-1.326-.183-2.043-.389-.532-.152-1.069-.295-1.737-.295-.651 0-1.186.133-1.66.25-.321.08-.613.172-.874.172-.401 0-.521-.347-.627-.65-.1-.292-.213-.609-.481-.75-.614-.324-1.331-.473-2.077-.64-.45-.101-.837-.384-.864-.803-.022-.337.204-.636.528-.731 1.502-.443 2.892-1.573 3.963-3.195.111-.168.223-.386.157-.562-.089-.237-.475-.389-.701-.477-.525-.205-1.041-.397-1.345-.792-.277-.361-.161-.838.178-1.097.235-.18.571-.21.87-.1.339.124.716.179 1.055.042-.107-1.108-.218-2.537-.161-3.457C7.221 3.31 9.539 2 12.065 2z" />
        </svg>
      );
    case 'viber':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12.2 2C6.8 2 3 5.4 3 10.6c0 2.9 1.2 5.4 3.4 7v3.4l3.3-1.8c.8.2 1.6.3 2.5.3 5.4 0 8.8-3.4 8.8-8.9C21 5.4 17.6 2 12.2 2zm4.2 12.5c-.2.5-1.1 1-1.5 1-.4.1-.9.1-1.5-.1-.4-.1-.9-.3-1.5-.6-2.4-1.1-3.9-3.4-4.1-3.6-.1-.2-.9-1.2-.9-2.4s.6-1.7.8-1.9c.2-.2.5-.3.6-.3h.5c.2 0 .4 0 .5.4.2.5.7 1.6.7 1.7.1.1.1.3 0 .4-.1.1-.2.3-.3.4-.1.1-.2.3-.1.5.2.3.7 1.1 1.4 1.8.9.8 1.7 1.1 2 1.2.2.1.4.1.5-.1.2-.2.6-.7.8-.9.2-.2.3-.2.5-.1.2.1 1.4.7 1.7.8.2.1.4.2.4.3.1.2.1.6-.1 1.1z" />
        </svg>
      );
    case 'signal':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3a9 9 0 0 1 9 9 9 9 0 0 1-9 9c-1.5 0-3-.4-4.3-1.1L4 21l1.1-3.7A9 9 0 0 1 3 12a9 9 0 0 1 9-9z" strokeDasharray="3 2.5" />
          <path d="M12 6.5a5.5 5.5 0 0 1 5.5 5.5 5.5 5.5 0 0 1-5.5 5.5c-1 0-1.9-.3-2.7-.7l-2.3.7.7-2.3A5.5 5.5 0 0 1 6.5 12 5.5 5.5 0 0 1 12 6.5z" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'wechat':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M9.5 4C5.36 4 2 6.69 2 10c0 1.85 1.05 3.51 2.7 4.62L4 17l2.53-1.26c.93.26 1.93.41 2.97.41.24 0 .48-.01.71-.03A5.48 5.48 0 0 1 10 14.5c0-3.04 2.91-5.5 6.5-5.5.29 0 .58.02.86.05C16.71 6.13 13.45 4 9.5 4zm-2.5 5a1 1 0 1 1 0-2 1 1 0 0 1 0 2zm5 0a1 1 0 1 1 0-2 1 1 0 0 1 0 2z" />
          <path d="M16.5 10.5c-3.04 0-5.5 2.02-5.5 4.5s2.46 4.5 5.5 4.5c.82 0 1.6-.14 2.31-.4L21 20l-.6-1.95c1.01-.81 1.6-1.88 1.6-3.05 0-2.48-2.46-4.5-5.5-4.5zm-1.75 4a.75.75 0 1 1 0-1.5.75.75 0 0 1 0 1.5zm3.5 0a.75.75 0 1 1 0-1.5.75.75 0 0 1 0 1.5z" />
        </svg>
      );
    case 'reddit':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M14.2 3.2l-1.5 5.4c2.7.2 5 1.2 6.4 2.7.5-.3 1.1-.5 1.7-.5 1.2 0 2.2 1 2.2 2.2 0 .9-.5 1.6-1.3 2 .1.4.1.7.1 1.1 0 3.7-4.4 6.7-9.8 6.7S2.2 19.8 2.2 16.1c0-.4 0-.7.1-1.1-.8-.4-1.3-1.1-1.3-2 0-1.2 1-2.2 2.2-2.2.6 0 1.2.2 1.7.5 1.4-1.5 3.7-2.5 6.4-2.7l1.7-6.1a.8.8 0 0 1 1-.5l2.7.6a1.5 1.5 0 1 1-.3 1l-2.2-.5zm-5.7 10a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6zm7 0a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6zm-6.4 4.3c-.2-.2-.2-.5 0-.7s.5-.2.7 0c.7.6 1.6.9 2.2.9s1.5-.3 2.2-.9c.2-.2.5-.2.7 0s.2.5 0 .7c-.9.8-2 1.2-2.9 1.2s-2-.4-2.9-1.2z" />
        </svg>
      );
    case 'threads':
      return <AtSign size={size} strokeWidth={2.3} aria-hidden="true" />;
    case 'phone':
      return <Phone size={size} strokeWidth={2.2} aria-hidden="true" />;
    case 'mail':
      return <Mail size={size} strokeWidth={2.2} aria-hidden="true" />;
    case 'send':
      return <Send size={size} strokeWidth={2.2} aria-hidden="true" />;
    case 'video':
      return <Video size={size} strokeWidth={2.2} aria-hidden="true" />;
    case 'users':
      return <Users size={size} strokeWidth={2.2} aria-hidden="true" />;
    case 'globe':
      return <Globe size={size} strokeWidth={2.2} aria-hidden="true" />;
    case 'share':
      return <Share2 size={size} strokeWidth={2.2} aria-hidden="true" />;
    case 'chat':
    default:
      return <MessageCircle size={size} strokeWidth={2.2} aria-hidden="true" />;
  }
}

export function SocialMediaGlyph({ platform, iconKey = '', size = 18 }) {
  const key = (platform || 'CUSTOM').toUpperCase();

  switch (key) {
    case 'FACEBOOK':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M13.8 21v-8.1h2.7l.4-3.15h-3.1V7.74c0-.91.25-1.53 1.56-1.53h1.66V3.39c-.29-.04-1.28-.13-2.43-.13-2.41 0-4.06 1.47-4.06 4.17v2.32H7.8v3.15h2.73V21h3.27z" />
        </svg>
      );

    case 'INSTAGRAM':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="5" ry="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" stroke="none" />
        </svg>
      );

    case 'WHATSAPP':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.33 4.95L2.05 22l5.26-1.38a9.86 9.86 0 0 0 4.73 1.2h.01c5.46 0 9.91-4.45 9.91-9.91A9.85 9.85 0 0 0 12.04 2zm5.77 14.08c-.24.68-1.41 1.3-1.95 1.38-.5.07-1.14.1-1.84-.12-.43-.14-.98-.32-1.69-.63-2.97-1.28-4.91-4.27-5.06-4.47-.15-.2-1.21-1.61-1.21-3.07 0-1.46.77-2.18 1.04-2.48.27-.3.6-.37.8-.37.2 0 .4 0 .57.01.18.01.43-.07.67.51.24.59.83 2.04.9 2.19.07.15.12.32.02.52-.1.2-.15.32-.3.5-.15.17-.31.39-.45.52-.15.15-.3.31-.13.61.17.3.77 1.27 1.65 2.06 1.14 1.01 2.09 1.33 2.39 1.48.3.15.47.12.65-.07.17-.2.75-.87.95-1.17.2-.3.4-.25.67-.15.27.1 1.74.82 2.04.97.3.15.5.22.57.35.08.13.08.73-.16 1.41z" />
        </svg>
      );

    case 'X':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      );

    case 'TIKTOK':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M15.6 3.5c.6 1.6 1.9 2.8 3.6 3.1v2.6c-1.4-.05-2.7-.5-3.8-1.3v6.2a5.2 5.2 0 1 1-4.5-5.15v2.7a2.6 2.6 0 1 0 1.9 2.5V3.5h2.8z"
            fill="#25F4EE"
            transform="translate(-0.7, -0.5)"
          />
          <path
            d="M15.6 3.5c.6 1.6 1.9 2.8 3.6 3.1v2.6c-1.4-.05-2.7-.5-3.8-1.3v6.2a5.2 5.2 0 1 1-4.5-5.15v2.7a2.6 2.6 0 1 0 1.9 2.5V3.5h2.8z"
            fill="#FE2C55"
            transform="translate(0.7, 0.5)"
          />
          <path
            d="M15.6 3.5c.6 1.6 1.9 2.8 3.6 3.1v2.6c-1.4-.05-2.7-.5-3.8-1.3v6.2a5.2 5.2 0 1 1-4.5-5.15v2.7a2.6 2.6 0 1 0 1.9 2.5V3.5h2.8z"
            fill="#ffffff"
          />
        </svg>
      );

    case 'TELEGRAM':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M20.665 3.717L2.935 10.554c-1.21.486-1.203 1.161-.222 1.462l4.552 1.42 10.532-6.645c.498-.303.953-.14.579.192l-8.533 7.701-.314 4.692c.46 0 .663-.211.921-.46l2.211-2.15 4.599 3.397c.848.467 1.457.227 1.668-.785l3.019-14.228c.309-1.239-.473-1.8-1.282-1.434z"
            fill="#ffffff"
          />
          <path
            d="M9.843 14.685l-.314 4.692c.46 0 .663-.211.921-.46l2.211-2.15-2.818-2.082z"
            fill="#c8e7fa"
          />
          <path
            d="M7.265 13.436l2.578 1.249 8.533-7.701c.374-.332-.081-.495-.579-.192L7.265 13.436z"
            fill="#e4f4fd"
          />
        </svg>
      );

    case 'YOUTUBE':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M21.58 7.19a2.75 2.75 0 0 0-1.94-1.95C17.93 4.75 12 4.75 12 4.75s-5.93 0-7.64.49A2.75 2.75 0 0 0 2.42 7.19 28.8 28.8 0 0 0 2 12a28.8 28.8 0 0 0 .42 4.81 2.75 2.75 0 0 0 1.94 1.95c1.71.49 7.64.49 7.64.49s5.93 0 7.64-.49a2.75 2.75 0 0 0 1.94-1.95A28.8 28.8 0 0 0 22 12a28.8 28.8 0 0 0-.42-4.81z"
            fill="#ffffff"
          />
          <path d="M10 15.1V8.9l5.4 3.1-5.4 3.1z" fill="#FF0000" />
        </svg>
      );

    case 'LINKEDIN':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M6.94 8.5H3.56V19.5h3.38V8.5zM5.25 3.5a1.96 1.96 0 1 0 0 3.92 1.96 1.96 0 0 0 0-3.92zM20.44 13.02c0-3.09-1.65-4.76-4.12-4.76-1.85 0-2.68 1.02-3.14 1.74V8.5H9.81c.04.96 0 11 0 11h3.37v-6.14c0-.33.02-.66.12-.89.26-.66.86-1.34 1.87-1.34 1.32 0 1.85 1.01 1.85 2.48V19.5h3.42v-6.48z" />
        </svg>
      );

    default:
      return <CustomSymbolGlyph iconKey={iconKey} size={size} />;
  }
}

export function SocialMediaIconBadge({
  platform,
  brandColor = '',
  iconKey = '',
  iconImage = '',
  size = 34,
  withBorder = false,
  className = '',
  style = {},
}) {
  const brand = getSocialPlatformBrand(platform, brandColor);
  const iconSize = Math.max(13, Math.round(size * 0.56));

  return (
    <span
      className={className}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: '9999px',
        background: brand.background,
        color: brand.color,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        overflow: 'hidden',
        border: withBorder ? '2px solid rgba(255, 255, 255, 0.94)' : 'none',
        boxShadow: '0 3px 10px rgba(0, 0, 0, 0.2)',
        ...style,
      }}
    >
      {iconImage ? (
        <img
          src={iconImage}
          alt={brand.label}
          style={{
            width: '72%',
            height: '72%',
            objectFit: 'contain',
            borderRadius: '9999px',
          }}
        />
      ) : (
        <SocialMediaGlyph platform={platform} iconKey={iconKey} size={iconSize} />
      )}
    </span>
  );
}
