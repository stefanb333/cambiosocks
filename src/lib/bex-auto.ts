import { bexConfigured, createShipment, shipmentRequest } from '@/lib/bex'
import type { Order } from '@/payload-types'
import type { Payload } from 'payload'

/** Upozorenja koja ne zaustavljaju automatsku najavu (BEX skraćuje stan/sprat). */
const HARMLESS = /Stan\/sprat/

/** Više porudžbina od ovoga za isti email ili telefon u 24h ne ide samo u BEX, proverava osoblje. */
const MAX_AUTO_PER_DAY = 3

/**
 * Automatska najava pošiljke u BEX čim stigne porudžbina. Najavljuje se samo ako je adresa
 * potpuno uparena sa BEX adresarom: inače bi pošiljka završila kod operatera na ispravci.
 * Takve porudžbine ostaju "Nova" sa napomenom, pa ih osoblje najavljuje ručno iz admina.
 * Nikad ne baca grešku: porudžbina kupca se ne sme poništiti zbog kurira.
 */
export async function autoAnnounce(
  payload: Payload,
  order: Order,
): Promise<'najavljena' | 'preskocena' | 'greska' | 'vec' | 'iskljuceno'> {
  if (!bexConfigured() || process.env.BEX_AUTO === 'off') return 'iskljuceno'
  if (order.trackingNumber || order.status === 'otkazana') return 'vec'
  const note = async (line: string) => {
    await payload
      .update({
        collection: 'orders',
        id: order.id,
        overrideAccess: true,
        context: { skipEmails: true },
        data: {
          internalNote: [order.internalNote, line].filter(Boolean).join('\n'),
        } as never,
      })
      .catch(() => null)
  }
  try {
    const recent = await payload.count({
      collection: 'orders',
      overrideAccess: true,
      where: {
        and: [
          { or: [{ email: { equals: order.email } }, { phone: { equals: order.phone } }] },
          { createdAt: { greater_than: new Date(Date.now() - 24 * 3600_000).toISOString() } },
          { status: { not_equals: 'otkazana' } },
        ],
      },
    })
    if (recent.totalDocs > MAX_AUTO_PER_DAY) {
      await note(
        `BEX automatska najava preskočena: ${recent.totalDocs} porudžbina sa istim email-om ili telefonom u 24h. Proveriti pre slanja.`,
      )
      return 'preskocena'
    }
    const { warnings } = await shipmentRequest(order, payload)
    const blocking = warnings.filter((w) => !HARMLESS.test(w))
    if (blocking.length) {
      await note(`BEX automatska najava preskočena, proveriti ručno: ${blocking.join(' ')}`)
      return 'preskocena'
    }
    const shipmentId = await createShipment(order, payload)
    await payload.update({
      collection: 'orders',
      id: order.id,
      overrideAccess: true,
      context: { skipEmails: true },
      data: {
        trackingNumber: String(shipmentId),
        status: 'potvrdjena',
        statusNote: 'BEX pošiljka automatski najavljena',
        internalNote: [order.internalNote, `BEX pošiljka ${shipmentId} automatski najavljena.`]
          .filter(Boolean)
          .join('\n'),
      } as never,
    })
    return 'najavljena'
  } catch (e) {
    await note(`BEX automatska najava nije uspela: ${e instanceof Error ? e.message : String(e)}`)
    return 'greska'
  }
}
