'use client'

import { Button } from '@payloadcms/ui'
import { useEffect, useState } from 'react'

type Preview = {
  configured: boolean
  shipmentId: number | null
  cod?: number
  warnings?: string[]
  address?: {
    adressType: number
    matchedPlace: string | null
    matchedStreet: string | null
    houseNumber: number
    apartment: string
  }
}
type Event = { code: number; name: string; at: string; location: string }
type Status = { events: Event[]; prediction: string; changedTo: string | null }

const STATUS_LABEL: Record<string, string> = { poslata: 'Poslata', isporucena: 'Isporučena' }

const fmt = (iso: string) => {
  const d = new Date(iso)
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleString('sr-Latn-RS', { dateStyle: 'short', timeStyle: 'short' })
}

/**
 * BEX deo bloka za kurira: najava pošiljke direktno u BEX (adresa se uparuje sa BEX adresarom),
 * adresnica kao PDF, status pošiljke i storniranje. Broj pošiljke se upisuje u "Broj pošiljke".
 */
export function BexPanel({ id }: { id: string | number }) {
  const [data, setData] = useState<Preview | null>(null)
  const [status, setStatus] = useState<Status | null>(null)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [confirm, setConfirm] = useState<'create' | 'cancel' | null>(null)

  useEffect(() => {
    let active = true
    fetch(`/api/orders/${id}/bex`, { credentials: 'include' })
      .then(async (r) => {
        const body = await r.json().catch(() => ({}))
        if (!r.ok) throw new Error(body.message || `Greška ${r.status}`)
        return body as Preview
      })
      .then((d) => active && setData(d))
      .catch((e: Error) => active && setError(e.message))
    return () => {
      active = false
    }
  }, [id])

  const post = async (action: 'create' | 'cancel' | 'status') => {
    setBusy(action)
    setError('')
    setConfirm(null)
    try {
      const r = await fetch(`/api/orders/${id}/bex/${action}`, {
        method: 'POST',
        credentials: 'include',
      })
      const body = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(body.message || `Greška ${r.status}`)
      if (action === 'status') {
        setStatus(body as Status)
        if (body.changedTo) window.location.reload()
      } else {
        // Broj pošiljke i status su upisani u porudžbinu: osveži formu
        window.location.reload()
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy('')
    }
  }

  if (!data && !error) return <p className="cambio-bex__muted">BEX: učitavam…</p>
  if (data && !data.configured)
    return (
      <p className="cambio-bex__muted">
        BEX nije podešen (BEX_API_TOKEN i BEX_CLIENT_ID u Netlify promenljivama).
      </p>
    )

  return (
    <div className="cambio-bex">
      <h4>BEX pošiljka</h4>
      {error ? <p className="cambio-bex__error">{error}</p> : null}

      {data && !data.shipmentId ? (
        <>
          {data.address ? (
            <ul className="cambio-bex__list">
              <li>
                Mesto u BEX adresaru:{' '}
                <strong>{data.address.matchedPlace ?? 'nije pronađeno'}</strong>
              </li>
              <li>
                Ulica u BEX adresaru:{' '}
                <strong>
                  {data.address.matchedStreet
                    ? `${data.address.matchedStreet} ${data.address.houseNumber || 'bb'}${data.address.apartment ? `/${data.address.apartment}` : ''}`
                    : 'nije pronađena (šalje se kako je upisano)'}
                </strong>
              </li>
              <li>
                Otkupnina: <strong>{data.cod ? `${data.cod} RSD` : 'nema'}</strong>
              </li>
            </ul>
          ) : null}
          {data.warnings?.length ? (
            <ul className="cambio-bex__warn">
              {data.warnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          ) : null}
          <div className="cambio-courier__actions">
            {confirm === 'create' ? (
              <>
                <Button
                  buttonStyle="primary"
                  size="small"
                  margin={false}
                  onClick={() => post('create')}
                  disabled={Boolean(busy)}
                >
                  {busy === 'create' ? 'Šaljem…' : 'Da, najavi pošiljku'}
                </Button>
                <Button
                  buttonStyle="secondary"
                  size="small"
                  margin={false}
                  onClick={() => setConfirm(null)}
                >
                  Odustani
                </Button>
              </>
            ) : (
              <Button
                buttonStyle="primary"
                size="small"
                margin={false}
                onClick={() => setConfirm('create')}
              >
                Najavi pošiljku u BEX
              </Button>
            )}
          </div>
          <p className="cambio-bex__muted">
            Pre najave sačuvajte izmene adrese. Najava je prava pošiljka: kurir dolazi po paket.
          </p>
        </>
      ) : null}

      {data?.shipmentId ? (
        <>
          <p>
            Broj pošiljke: <strong>{data.shipmentId}</strong>
          </p>
          <div className="cambio-courier__actions">
            <Button
              buttonStyle="primary"
              size="small"
              margin={false}
              el="anchor"
              url={`/api/orders/${id}/bex/label`}
              newTab
            >
              BEX adresnica (A6)
            </Button>
            <Button
              buttonStyle="secondary"
              size="small"
              margin={false}
              el="anchor"
              url={`/api/orders/${id}/bex/label?format=a4`}
              newTab
            >
              Adresnica A4
            </Button>
            <Button
              buttonStyle="secondary"
              size="small"
              margin={false}
              onClick={() => post('status')}
              disabled={Boolean(busy)}
            >
              {busy === 'status' ? 'Proveravam…' : 'Status pošiljke'}
            </Button>
            {confirm === 'cancel' ? (
              <Button
                buttonStyle="error"
                size="small"
                margin={false}
                onClick={() => post('cancel')}
                disabled={Boolean(busy)}
              >
                {busy === 'cancel' ? 'Storniram…' : 'Da, storniraj'}
              </Button>
            ) : (
              <Button
                buttonStyle="secondary"
                size="small"
                margin={false}
                onClick={() => setConfirm('cancel')}
              >
                Storniraj pošiljku
              </Button>
            )}
          </div>
          {status ? (
            <div className="cambio-bex__status">
              {status.events.length ? (
                <ol>
                  {status.events.map((e, i) => (
                    <li key={i}>
                      <strong>{e.name || `Status ${e.code}`}</strong> · {fmt(e.at)}
                      {e.location ? ` · ${e.location}` : ''}
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="cambio-bex__muted">Još nema statusa.</p>
              )}
              {status.prediction ? <p className="cambio-bex__muted">{status.prediction}</p> : null}
              {status.changedTo ? (
                <p>Status porudžbine je promenjen u: {STATUS_LABEL[status.changedTo]}</p>
              ) : null}
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  )
}
