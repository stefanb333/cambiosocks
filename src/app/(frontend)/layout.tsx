import { Inter, Pacifico, Plus_Jakarta_Sans } from 'next/font/google'
import { CartDrawer } from '@/components/cart/CartDrawer'
import { CartProvider } from '@/components/cart/CartProvider'
import { Analytics } from '@/components/analytics/Analytics'
import { DiscountPopup } from '@/components/layout/DiscountPopup'
import { Footer } from '@/components/layout/Footer'
import { PreviewGuard } from '@/components/layout/PreviewGuard'
import { MotionProvider, motionBootScript } from '@/components/motion/MotionProvider'
import { preloaderBootScript } from '@/components/preloader/boot'
import { Preloader } from '@/components/preloader/Preloader'
import { JsonLd } from '@/components/seo/JsonLd'
import { CmsImage } from '@/components/ui/CmsImage'
import { RowImageLoader } from '@/components/ui/RowImageLoader'
import { getNewsletterPopup, getShopInfo } from '@/lib/data'
import { panelStyle } from '@/lib/panel-color'
import { jsonLdGraph, organizationSchema, SITE_URL, websiteSchema } from '@/lib/seo'
import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import 'lenis/dist/lenis.css'
import './globals.css'
import './motion.css'
// HS dugmad (HappyButton) se koriste i u korpi, poručivanju i footeru, pa su stilovi globalni.
import '@/components/home-happy/happy-home.css'

// Inter za naslove, Plus Jakarta Sans za tekst. latin-ext pokriva č, ć, š, ž, đ.
const inter = Inter({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '600', '700', '800', '900'],
  display: 'swap',
  variable: '--font-inter',
  // Bez preload-a: 130 KB fonta za naslove ne sme da se takmiči sa glavnom slikom (LCP).
  // Zamenski font ima podešene metrike (size-adjust), pa zamena ne pomera sadržaj (D-052).
  preload: false,
})

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-jakarta',
})

// Rukopisni natpis (Pacifico) za oznaku "Termo" na karticama proizvoda; učitava se tek kad je oznaka na stranici.
const pacifico = Pacifico({
  subsets: ['latin', 'latin-ext'],
  weight: '400',
  display: 'swap',
  variable: '--font-tag',
  preload: false,
})

const description =
  'Udobne muške, ženske, sportske i termo čarape u desetinama boja i dezena. Dostava širom Srbije za 2 do 5 radnih dana, plaćanje pouzećem.'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Cambio čarape | Muške, ženske i sportske čarape',
    template: '%s | Cambio čarape',
  },
  description,
  applicationName: 'Cambio',
  category: 'shopping',
  icons: { icon: '/favicon.svg?v=2', apple: '/apple-touch-icon.png' },
  // Podrazumevana slika i kartica za deljenje; stranice proizvoda i članaka imaju svoju.
  openGraph: {
    type: 'website',
    siteName: 'Cambio čarape',
    locale: 'sr_RS',
    description,
    images: [
      { url: '/og.jpg', width: 1200, height: 630, alt: 'Bele Cambio čarape na plavom nebu' },
    ],
  },
  twitter: { card: 'summary_large_image' },
  // Veliki pregled slike i pun isečak teksta u Google rezultatima (i AI pregledima).
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#0462cd',
}

export default async function FrontendLayout({
  children,
  modal,
}: {
  children: ReactNode
  modal?: ReactNode
}) {
  const [shop, popup] = await Promise.all([getShopInfo(), getNewsletterPopup()])
  // Profili na mrežama (Podešavanja prodavnice) povezuju sajt sa brendom u Google Knowledge Graph-u.
  const sameAs = [shop.instagram, shop.facebook, shop.tiktok].filter((u) => u.startsWith('http'))
  return (
    // suppressHydrationWarning: skripta u <head> dodaje klasu "motion" pre hidratacije.
    <html
      lang="sr-Latn"
      className={`${inter.variable} ${jakarta.variable} ${pacifico.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: motionBootScript }} />
        <script dangerouslySetInnerHTML={{ __html: preloaderBootScript }} />
        {/* Firma i sajt (schema.org) na svakoj stranici: osnova za Google i AI pretraživače. */}
        <JsonLd data={jsonLdGraph(organizationSchema(sameAs), websiteSchema())} />
      </head>
      <body>
        {/* Uvodni ekran samo pri ulasku na sajt */}
        <Preloader />
        <a
          href="#sadrzaj"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-[8px] focus:bg-white focus:px-4 focus:py-3 focus:shadow-lg"
        >
          Preskoči na sadržaj
        </a>
        <CartProvider>
          {children}
          <Footer />
          {/* Korpa otvorena klikom: sloj preko stranice (@modal/(.)korpa) */}
          {modal}
          <CartDrawer />
        </CartProvider>
        {/* Popup sa popustom u 3 koraka; sve iz CMS-a (Sajt -> Popup sa popustom) */}
        {popup.enabled !== false && popup.code ? (
          <DiscountPopup
            image={
              typeof popup.image === 'object' && popup.image ? (
                <CmsImage media={popup.image} alt="" fill sizes="(min-width: 760px) 430px, 440px" />
              ) : null
            }
            panelStyle={panelStyle(popup.panelColor)}
            delaySeconds={popup.delaySeconds ?? 8}
            repeatAfterDays={popup.repeatAfterDays ?? 7}
            heading={popup.heading || 'Hoćeš 10% popusta?'}
            text={popup.text || ''}
            buttonLabel={popup.buttonLabel || 'Želim popust'}
            formHeading={popup.formHeading || 'Još samo malo'}
            formText={popup.formText || ''}
            firstNameLabel={popup.firstNameLabel || 'Ime'}
            lastNameLabel={popup.lastNameLabel || 'Prezime'}
            emailLabel={popup.emailLabel || 'E-mail adresa'}
            submitLabel={popup.submitLabel || 'Pošalji'}
            consentText={popup.consentText || ''}
            successHeading={popup.successHeading || 'Tvoj kod za popust'}
            successText={popup.successText || ''}
            copyLabel={popup.copyLabel || 'Kopiraj kod'}
            closeLabel={popup.closeLabel || 'Nastavi kupovinu'}
            tabLabel={popup.tabLabel || 'Ostvari 10% popusta'}
          />
        ) : null}
        <MotionProvider />
        <RowImageLoader />
        <Analytics />
        {/* Samo statični pregled (out folder): forme bez servera su isključene */}
        {process.env.NEXT_PUBLIC_STATIC_PREVIEW === '1' ? <PreviewGuard /> : null}
      </body>
    </html>
  )
}
