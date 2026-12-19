import { SITE_URL } from '@/lib/seo'
import type { Media, Order } from '@/payload-types'
import type { Payload } from 'payload'

export type LineImages = Map<number, string>

const imageId = (image: number | Media | null | undefined) =>
  typeof image === 'object' ? (image?.id ?? null) : (image ?? null)

/** Nazivi fajlova mogu imati razmake i slova van ASCII; poštanski klijenti ne učitavaju slike sa neukodiranom adresom. */
export function emailSafeUrl(url: string) {
  try {
    return new URL(url).href
  } catch {
    return encodeURI(url)
  }
}

/** Apsolutne adrese slika stavki, za email (ključ je ID slike). Greška ne sme da zaustavi email. */
export async function lineImages(payload: Payload, order: Order): Promise<LineImages> {
  const ids = (order.lineItems ?? []).map((i) => imageId(i.image)).filter((id) => id !== null)
  const images: LineImages = new Map()
  if (!ids.length) return images
  try {
    const { docs } = await payload.find({
      collection: 'media',
      where: { id: { in: ids } },
      depth: 0,
      limit: ids.length,
      pagination: false,
      overrideAccess: true,
    })
    for (const m of docs as Media[]) {
      const url = m.sizes?.card?.url || m.url
      if (url) images.set(m.id, emailSafeUrl(url.startsWith('http') ? url : `${SITE_URL}${url}`))
    }
  } catch (error) {
    payload.logger.error({ msg: `Slike za email ${order.name} nisu učitane`, error })
  }
  return images
}

export const lineImage = (images: LineImages | undefined, image: number | Media | null | undefined) =>
  images?.get(imageId(image) ?? 0)
