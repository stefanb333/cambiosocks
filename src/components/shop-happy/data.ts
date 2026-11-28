import 'server-only'
import { unstable_cache } from 'next/cache'
import { getPayload } from '@/lib/payload'

export type FaqItem = { question: string; answer: string }

/**
 * Česta pitanja ispod liste proizvoda (kao na originalu). Čitaju se iz CMS stranice
 * "Česta pitanja" (blok "faq"), istim upitom kao stranica; ništa se ne dodaje u CMS.
 */
export const getFaqItems = unstable_cache(
  async (limit = 4): Promise<FaqItem[]> => {
    const payload = await getPayload()
    const { docs } = await payload.find({
      collection: 'pages',
      where: { and: [{ slug: { equals: 'cesta-pitanja' } }, { _status: { equals: 'published' } }] },
      depth: 0,
      limit: 1,
    })
    const blocks = (docs[0]?.layout ?? []) as {
      blockType: string
      items?: { question: string; answer: string }[] | null
    }[]
    const faq = blocks.find((b) => b.blockType === 'faq')
    return (faq?.items ?? [])
      .slice(0, limit)
      .map((i) => ({ question: i.question, answer: i.answer }))
  },
  ['happy-faq-items'],
  { tags: ['pages'] },
)
