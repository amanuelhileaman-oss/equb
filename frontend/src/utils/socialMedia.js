export const SOCIAL_PLATFORM_PRESETS = [
  { key: 'FACEBOOK', name: 'Facebook', short_code: 'f', placeholder: '@digitalequb or https://facebook.com/digitalequb', baseUrl: 'https://facebook.com/' },
  { key: 'INSTAGRAM', name: 'Instagram', short_code: 'ig', placeholder: '@digitalequb or https://instagram.com/digitalequb', baseUrl: 'https://instagram.com/' },
  { key: 'WHATSAPP', name: 'WhatsApp', short_code: 'wa', placeholder: '+251911234567 or https://wa.me/251911234567', baseUrl: 'https://wa.me/' },
  { key: 'X', name: 'X', short_code: 'X', placeholder: '@digitalequb or https://x.com/digitalequb', baseUrl: 'https://x.com/' },
  { key: 'TIKTOK', name: 'TikTok', short_code: 'tt', placeholder: '@digitalequb or https://www.tiktok.com/@digitalequb', baseUrl: 'https://www.tiktok.com/@' },
  { key: 'TELEGRAM', name: 'Telegram', short_code: 'tg', placeholder: '@digitalequb or https://t.me/digitalequb', baseUrl: 'https://t.me/' },
  { key: 'YOUTUBE', name: 'YouTube', short_code: 'yt', placeholder: '@digitalequb or https://youtube.com/@digitalequb', baseUrl: 'https://www.youtube.com/@' },
  { key: 'LINKEDIN', name: 'LinkedIn', short_code: 'in', placeholder: 'digitalequb or https://linkedin.com/in/digitalequb', baseUrl: 'https://www.linkedin.com/in/' },
  { key: 'CUSTOM', name: 'Other Social Media', short_code: 'sm', placeholder: 'https://discord.gg/digitalequb or snapchat.com/add/equb', baseUrl: 'https://' },
];

export const STANDARD_SOCIAL_PRESETS = SOCIAL_PLATFORM_PRESETS.filter((p) => p.key !== 'CUSTOM');

export const CUSTOM_COLOR_SWATCHES = [
  { label: 'Discord Indigo', color: '#5865F2' },
  { label: 'Viber Purple', color: '#7360F2' },
  { label: 'Signal Blue', color: '#3A76F0' },
  { label: 'Snapchat Yellow', color: '#FFFC00' },
  { label: 'Reddit Orange', color: '#FF4500' },
  { label: 'WeChat Green', color: '#07C160' },
  { label: 'Pinterest Red', color: '#E60023' },
  { label: 'Threads Black', color: '#111827' },
  { label: 'Teal', color: '#0D9488' },
  { label: 'Rose', color: '#E11D48' },
];

export function getSocialPlatformPreset(platformKey) {
  return SOCIAL_PLATFORM_PRESETS.find((p) => p.key === platformKey) || SOCIAL_PLATFORM_PRESETS[SOCIAL_PLATFORM_PRESETS.length - 1];
}

export function previewSocialUrl(platformKey, usernameOrUrl) {
  const raw = (usernameOrUrl || '').trim();
  if (!raw) return '';
  const lower = raw.toLowerCase();
  if (lower.startsWith('http://') || lower.startsWith('https://') || lower.startsWith('mailto:') || lower.startsWith('tel:')) {
    return raw;
  }
  if (raw.includes('/') && raw.split('/')[0].includes('.')) {
    return `https://${raw}`;
  }
  if (platformKey === 'CUSTOM') {
    if (raw.includes('.') && !raw.includes(' ') && !raw.startsWith('@')) {
      return `https://${raw}`;
    }
    return '';
  }
  const handle = raw.replace(/^@+/, '').trim();
  if (platformKey === 'WHATSAPP') {
    const digits = handle.replace(/\D/g, '');
    return `https://wa.me/${digits || handle}`;
  }
  const preset = getSocialPlatformPreset(platformKey);
  return `${preset.baseUrl}${handle}`;
}
