import type { PublicReview } from '@/lib/catalog/reviews'
import { ReviewForm } from './ReviewForm'
import { Stars, ocenaWord } from './Stars'

const AVATAR_BG = ['#e6ddcf', '#e6cfdd', '#e6dbcf', '#cfe1e6', '#d9e6cf']

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('')

/** "danas", "juče", "pre 3 dana", "pre 2 nedelje", "pre mesec dana", "pre 5 meseci", "pre godinu dana" */
function ago(iso: string, now = Date.now()) {
  const days = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 86_400_000))
  const few = (n: number) => n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)
  if (days === 0) return 'danas'
  if (days === 1) return 'juče'
  if (days < 7) return `pre ${days} dana`
  if (days < 30) {
    const w = Math.floor(days / 7)
    return w === 1 ? 'pre nedelju dana' : `pre ${w} nedelje`
  }
  if (days < 365) {
    const m = Math.floor(days / 30)
    return m === 1 ? 'pre mesec dana' : `pre ${m} ${few(m) ? 'meseca' : 'meseci'}`
  }
  const y = Math.floor(days / 365)
  return y === 1 ? 'pre godinu dana' : `pre ${y} ${few(y) ? 'godine' : 'godina'}`
}

/**
 * Recenzije kao na originalu (desna kolona stranice proizvoda): prosek (33px), zvezdice, "Na osnovu N ocena",
 * raspodela 5..1 sa trakama 8px, "Recenzije (N)" i lista (krug 40px sa inicijalima, ime, datum, zvezdice, tekst).
 * Bez odobrenih recenzija se prikazuje postojeća ocena iz CMS-a (bez raspodele) ili poziv da se ostavi prva.
 * Ispod je forma "Napiši recenziju" (objava posle provere).
 */
export function ReviewsSection({
  productId,
  reviews,
  stats,
  fallback,
}: {
  productId: number
  reviews: PublicReview[]
  stats: { value: number; count: number; dist: number[] }
  fallback: { value: number; count: number } | null
}) {
  const has = reviews.length > 0
  const summary = has ? { value: stats.value, count: stats.count } : fallback
  const max = Math.max(1, ...stats.dist)

  return (
    <section id="recenzije" className="hh-rv" aria-labelledby="hh-rv-title">
      <h2 id="hh-rv-title" className="visually-hidden">
        Recenzije kupaca
      </h2>
      {summary && summary.count > 0 ? (
        <div className="hh-rv__head">
          <div className="hh-rv__score">
            <p className="hh-rv__value">{summary.value.toFixed(1)}</p>
            <Stars value={summary.value} size="lg" />
            <p className="hh-rv__based">
              Na osnovu {summary.count} {ocenaWord(summary.count)}
            </p>
          </div>
          {has ? (
            <table className="hh-rv__dist" aria-label="Raspodela ocena">
              <tbody>
                {stats.dist.map((n, i) => (
                  <tr key={i}>
                    <th scope="row">
                      {5 - i} <span aria-hidden>☆</span>
                      <span className="visually-hidden"> zvezdica</span>
                    </th>
                    <td>
                      <span className="hh-rv__bar">
                        <span style={{ width: `${(n / max) * 100}%` }} />
                      </span>
                      <span className="visually-hidden">{n}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : null}
        </div>
      ) : (
        <p className="hh-rv__empty">
          Još nema recenzija za ovaj proizvod. Budite prvi koji će ga oceniti.
        </p>
      )}

      {has ? (
        <details className="hh-rv__list" open>
          <summary>Recenzije ({reviews.length})</summary>
          <ul>
            {reviews.map((r, i) => (
              <li key={r.id} className="hh-rv__item">
                <span
                  className="hh-rv__avatar"
                  style={{ background: AVATAR_BG[i % AVATAR_BG.length] }}
                  aria-hidden
                >
                  {initials(r.name)}
                </span>
                <div>
                  <p className="hh-rv__meta">
                    <strong>{r.name}</strong>
                    <span aria-hidden> • </span>
                    <time dateTime={r.createdAt}>{ago(r.createdAt)}</time>
                  </p>
                  <Stars value={r.rating} size="md" />
                  {r.text ? <p className="hh-rv__text">{r.text}</p> : null}
                </div>
              </li>
            ))}
          </ul>
        </details>
      ) : null}

      <ReviewForm productId={productId} />
    </section>
  )
}
