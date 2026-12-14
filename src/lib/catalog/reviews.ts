import 'server-only'
import { unstable_cache } from 'next/cache'
import { getPayload } from '@/lib/payload'
import type { PublicReview } from '@/lib/reviews'

// Recenzije dolaze iz postojeće kolekcije "reviews" (Prodaja > Recenzije, status "Odobrena").
export { getProductReviews, type PublicReview } from '@/lib/reviews'

/** Prosek i raspodela po zvezdicama (5..1) iz odobrenih recenzija. */
export function reviewStats(reviews: PublicReview[]) {
  const count = reviews.length
  const dist = [5, 4, 3, 2, 1].map(
    (star) => reviews.filter((r) => Math.round(r.rating) === star).length,
  )
  const value = count ? reviews.reduce((s, r) => s + r.rating, 0) / count : 0
  return { value, count, dist }
}

/** Prosečna ocena svih odobrenih recenzija (traka "Prosečna ocena" na početnoj). */
export const getReviewSummary = unstable_cache(
  async (): Promise<{ average: number; count: number } | null> => {
    const { docs } = await (
      await getPayload()
    ).find({
      collection: 'reviews',
      where: {
        and: [{ status: { equals: 'approved' } }, { 'product.status': { equals: 'active' } }],
      },
      limit: 5000,
      depth: 0,
      pagination: false,
      select: { rating: true },
    })
    if (!docs.length) return null
    return { average: docs.reduce((s, r) => s + r.rating, 0) / docs.length, count: docs.length }
  },
  ['review-summary'],
  { tags: ['reviews', 'products'] },
)
