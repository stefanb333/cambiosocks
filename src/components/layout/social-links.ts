import type { SocialLink } from './SiteExtras'

/**
 * Adrese društvenih mreža iz Podešavanja prodavnice (Facebook, Instagram, TikTok URL).
 * PLACEHOLDER: dok je polje u CMS-u prazno, link vodi na početnu stranu te mreže.
 */
export const SOCIAL_PLACEHOLDERS = {
  facebook: 'https://www.facebook.com/',
  instagram: 'https://www.instagram.com/',
  tiktok: 'https://www.tiktok.com/',
} as const

/** Facebook, Instagram, TikTok (redosled po zahtevu). */
export function socialLinks(shop: {
  instagram?: string | null
  tiktok?: string | null
  facebook?: string | null
}): SocialLink[] {
  return [
    { label: 'Facebook', href: shop.facebook || SOCIAL_PLACEHOLDERS.facebook, icon: 'facebook' },
    {
      label: 'Instagram',
      href: shop.instagram || SOCIAL_PLACEHOLDERS.instagram,
      icon: 'instagram',
    },
    { label: 'TikTok', href: shop.tiktok || SOCIAL_PLACEHOLDERS.tiktok, icon: 'tiktok' },
  ]
}
