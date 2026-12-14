'use server'

import { z } from 'zod'
import { clientIp } from '@/lib/client-ip'
import { sendEmail } from '@/lib/email/send'
import { newsletterWelcomeEmail } from '@/lib/email/templates'
import { welcomeAllowed } from '@/lib/email/welcome-limit'
import { getPayload } from '@/lib/payload'
import { rateLimit } from '@/lib/rate-limit'

export type PopupState = { status: 'idle' | 'success' | 'error'; message: string; code?: string }

const schema = z.object({
  firstName: z.string().trim().min(1, 'Upišite ime.').max(60),
  lastName: z.string().trim().min(1, 'Upišite prezime.').max(60),
  email: z.string().trim().toLowerCase().email('Unesite ispravnu e-mail adresu.'),
  // Honeypot: popunjavaju ga samo botovi. Ne sme da se zove "company" ni slično: pregledači
  // takvo polje sami popune iz sačuvanih podataka, pa pravi posetilac dobije grešku.
  hp_check: z.string().max(0).optional(),
})

/**
 * Popup sa popustom, 2. korak: upisuje ime, prezime i e-mail u prijave i vraća kod za popust iz
 * CMS-a (Popup sa popustom -> Kod). Nova prijava dobija kod i na e-mail; ko je već prijavljen
 * dobija isti kod na ekranu, bez novog e-maila. Kod se čita na serveru, ne šalje ga pregledač.
 */
export async function claimPopupDiscount(
  _prev: PopupState,
  formData: FormData,
): Promise<PopupState> {
  const parsed = schema.safeParse({
    firstName: formData.get('firstName'),
    lastName: formData.get('lastName'),
    email: formData.get('email'),
    hp_check: formData.get('hp_check') || undefined,
  })
  if (!parsed.success) {
    return {
      status: 'error',
      message: parsed.error.issues[0]?.message ?? 'Proverite unete podatke.',
    }
  }

  if (!rateLimit(`popup:${await clientIp()}`, 5, 60 * 60 * 1000)) {
    return { status: 'error', message: 'Previše pokušaja. Pokušajte ponovo kasnije.' }
  }

  const { firstName, lastName, email } = parsed.data
  const payload = await getPayload()
  const popup = await payload.findGlobal({ slug: 'newsletter-popup', depth: 0 })
  const code = popup.code?.trim()
  if (!popup.enabled || !code) {
    return { status: 'error', message: 'Popust trenutno nije dostupan.' }
  }

  const existing = await payload.find({
    collection: 'subscribers',
    where: { and: [{ email: { equals: email } }, { source: { equals: 'newsletter' } }] },
    limit: 1,
    depth: 0,
  })
  const current = existing.docs[0]
  if (!current) {
    await payload.create({
      collection: 'subscribers',
      data: { email, source: 'newsletter', firstName, lastName },
    })
    if (await welcomeAllowed(payload)) {
      const result = await sendEmail({ to: email, ...newsletterWelcomeEmail(code) })
      if (!result.ok) payload.logger.error(`Popup email nije poslat: ${result.error}`)
    }
  } else if (!current.firstName || !current.lastName) {
    await payload.update({
      collection: 'subscribers',
      id: current.id,
      data: { firstName: current.firstName || firstName, lastName: current.lastName || lastName },
    })
  }

  return { status: 'success', message: '', code }
}
