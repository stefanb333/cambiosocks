import Image from 'next/image'
import Link from 'next/link'
import { cardTagText, isMedical, type ListingProduct } from '@/lib/catalog/listing-shared'
import { mediaSrc } from '@/lib/media'
import { formatPrice } from '@/lib/money'
import { QuickAdd } from './QuickAdd'

/**
 * Varijanta kartice proizvoda za početnu (Happy Socks mreža): bela kartica u mreži sa linijama
 * od 1px, slika 4:5, krugovi boja 24px, naziv, cena (stara precrtana + popust), "Na stanju"
 * i okruglo dugme korpe (QuickAdd) koje se na desktopu pojavljuje na hover.
 * Podaci su isti kao za ListingCard (katalog iz CMS-a); ListingCard ostaje nepromenjen.
 */
export function HappyProductCard({ product }: { product: ListingProduct }) {
  const href = `/proizvodi/${product.slug}`
  const src = mediaSrc(product.image?.url)
  const sale =
    product.compareAtPrice && product.compareAtPrice > product.minPrice
      ? product.compareAtPrice
      : null
  const tag = cardTagText(product)
  const percent = sale ? Math.round((1 - product.minPrice / sale) * 100) : 0

  return (
    <article className="hh-pcard">
      <div className="hh-media">
        {src ? (
          <Image
            src={src}
            alt={product.image?.alt ?? product.title}
            fill
            sizes="(min-width: 960px) 25vw, 50vw"
            style={{
              objectPosition:
                product.image?.focalX != null
                  ? `${product.image.focalX}% ${product.image.focalY}%`
                  : undefined,
            }}
          />
        ) : null}
        {/* Oznaka na slici, kao "New In" na Happy Socks */}
        {tag ? <span className="hh-tag">{tag}</span> : null}
        {/* Crveni krst u desnom uglu: samo medicinski modeli */}
        {isMedical(product) ? (
          <span className="hh-cross" role="img" aria-label="Medicinske čarape">
            <svg viewBox="0 0 24 24" aria-hidden>
              <path d="M9 2h6v7h7v6h-7v7H9v-7H2V9h7z" fill="#e2231a" />
            </svg>
          </span>
        ) : null}
      </div>
      <div className="hh-pcard__details">
        <div>
          <div
            className="hh-pcard__colors"
            aria-label={
              product.colors.length
                ? `Boje: ${product.colors.map((c) => c.name).join(', ')}`
                : undefined
            }
          >
            {product.colors.slice(0, 5).map((c) => (
              <span
                key={c.name}
                className="hh-swatch"
                style={{ background: c.hex }}
                title={c.name}
              />
            ))}
          </div>
          <Link href={href} className="hh-pcard__title">
            {product.title}
          </Link>
          {product.pack ? <p className="hh-pcard__pack">{product.pack}</p> : null}
          <p className="hh-price">
            {sale ? (
              <>
                <span className="visually-hidden">Stara cena</span>
                <s>{formatPrice(sale)}</s>
                <span className="hh-chip">-{percent}%</span>
                <span className="visually-hidden">Cena sa popustom</span>
                <span className="hh-price__final--sale">{formatPrice(product.minPrice)}</span>
              </>
            ) : (
              <span>{formatPrice(product.minPrice)}</span>
            )}
          </p>
        </div>
        <div className="hh-pcard__bottom">
          <span className={`hh-badge ${product.available ? '' : 'hh-badge--out'}`}>
            {product.available ? 'Na stanju' : 'Rasprodato'}
          </span>
          {product.available ? <QuickAdd slug={product.slug} title={product.title} /> : null}
        </div>
      </div>
    </article>
  )
}
