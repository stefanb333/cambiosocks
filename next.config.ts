import path from 'path'
import { fileURLToPath } from 'url'
import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'

type Redirect = { source: string; destination: string; permanent: true }

const OLD_SITE: Record<string, string> = {
  '/sr/o-nama': '/o-nama',
  '/sr/kontakt-s': '/kontakt',
  '/sr/kontakt': '/kontakt',
  '/sr/muski-program': '/kolekcije/muske-carape',
  '/sr/zenski-program': '/kolekcije/zenske-carape',
  '/sr/deciji-program': '/kolekcije/sve',
  '/sr/donji-ves/muski-program': '/kolekcije/muske-carape',
  '/sr/donji-ves/donji-ves-zenski-program': '/kolekcije/zenske-carape',
  '/sr/donji-ves/donji-ves-deciji-program': '/kolekcije/sve',
  '/en/about-as': '/o-nama',
  '/en/contact-eng': '/kontakt',
  '/en/man': '/kolekcije/muske-carape',
  '/en/woman': '/kolekcije/zenske-carape',
  '/en/kids': '/kolekcije/sve',
  '/en/underwear/muski-program': '/kolekcije/muske-carape',
  '/en/underwear/donji-ves-zenski-program': '/kolekcije/zenske-carape',
  '/en/underwear/donji-ves-deciji-program': '/kolekcije/sve',
}

const MEN = '/kolekcije/muske-carape'

const RETIRED_PRODUCTS: Record<string, string> = {
  'zenske-carape-3-4-par': '/proizvodi/sport-3-4-carape-12-pari',
  'sportske-nazuvice-sa-jezickom-par': '/proizvodi/sportske-nazuvice-sa-jezickom-12-pari',
  'zenske-nazuvice-par': '/proizvodi/nazuvice-za-patike-12-pari',
  'muske-sportske-carape-par': '/proizvodi/sportske-carape-12-pari',
  'muske-sportske-carape': '/proizvodi/sportske-carape-12-pari',
  'zenske-sportske-carape': '/proizvodi/sportske-carape-12-pari',
  'zenske-sportske-carape-par': '/proizvodi/sportske-carape-12-pari',
  'bele-zenske-sportske-carape-12-pari': '/proizvodi/sportske-carape-12-pari',
  'bele-carape-za-svaki-dan-12-pari': '/proizvodi/sportske-carape-12-pari',
  'bele-sportske-carape-od-frotira-12-pari': '/proizvodi/sportske-termo-carape-12-pari',
  'zenske-sportske-frotir-carape-12-pari': '/proizvodi/sportske-termo-carape-12-pari',
  'muske-carape-3-4': '/proizvodi/sport-3-4-carape-12-pari',
  'muske-carape-3-4-par': '/proizvodi/sport-3-4-carape-12-pari',
  'zenske-carape-3-4': '/proizvodi/sport-3-4-carape-12-pari',
  'muske-nazuvice': '/proizvodi/nazuvice-za-patike-12-pari',
  'muske-nazuvice-par': '/proizvodi/nazuvice-za-patike-12-pari',
  'zenske-nazuvice': '/proizvodi/nazuvice-za-patike-12-pari',
  'muske-elegantne-carape': MEN,
  'muske-elegantne-carape-par': MEN,
  'klasicne-teget-muske-carape-12-pari': '/proizvodi/muske-carape-u-tamnoplavoj-boji-12-pari',
  'muske-frotir-carape-12-pari': '/proizvodi/klasicne-zenske-termo-carape-12-pari',
  'tamnosive-muske-frotir-carape-sa-crtama-12-pari':
    '/proizvodi/muske-frotir-carape-sa-crtama-u-sivom-melanzu-12-pari',
  'zenske-3-4-carape-sa-leopard-bordurom-12-pari':
    '/proizvodi/zenske-carape-sa-leopard-prugama-12-pari',
  'zenske-carape-sa-velikom-masnom-12-pari': '/proizvodi/zenske-carape-sa-leopard-masnom-12-pari',
  'zenske-termo-carape-sa-masnama-i-sirokom-ranflom-12-pari':
    '/proizvodi/zenske-termo-carape-sa-masnicama-paket-od-12-pari',
}

const siteRedirects: Redirect[] = [
  ...Object.entries(RETIRED_PRODUCTS).map(([slug, destination]): Redirect => ({
    source: `/proizvodi/${slug}`,
    destination,
    permanent: true,
  })),
  ...Object.entries(OLD_SITE).flatMap(([path, destination]): Redirect[] => [
    { source: path, destination, permanent: true },
    { source: `/index.php${path}`, destination, permanent: true },
  ]),
  { source: '/sr/:path*', destination: '/', permanent: true },
  { source: '/en/:path*', destination: '/', permanent: true },
  { source: '/index.php/:path*', destination: '/', permanent: true },
  { source: '/index.php', destination: '/', permanent: true },
]

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

// Javni R2 domen za slike (npr. https://media.cambiosocks.com), vidi .env.example.
const remotePatterns: NonNullable<NextConfig['images']>['remotePatterns'] = []
if (process.env.S3_PUBLIC_URL) {
  const url = new URL(process.env.S3_PUBLIC_URL)
  remotePatterns.push({
    protocol: url.protocol.replace(':', '') as 'https' | 'http',
    hostname: url.hostname,
    pathname: '/**',
  })
}

const nextConfig: NextConfig = {
  images: {
    // Statični pregled (out folder za Netlify): bez servera za optimizaciju, slike se služe direktno.
    unoptimized: process.env.NEXT_PUBLIC_STATIC_PREVIEW === '1',
    formats: ['image/avif', 'image/webp'],
    qualities: [75, 80, 85],
    deviceSizes: [360, 414, 640, 750, 828, 1080, 1200, 1440, 1920, 2560, 2880],
    imageSizes: [96, 128, 256, 320, 384],
    localPatterns: [{ pathname: '/api/media/file/**' }],
    remotePatterns,
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }
    return webpackConfig
  },
  turbopack: {
    root: path.resolve(dirname),
  },
  // Bez "X-Powered-By: Next.js" (ne otkrivamo tehnologiju sajta).
  poweredByHeader: false,
  async redirects() {
    return siteRedirects
  },
  async headers() {
    // Bezbednosna zaglavlja na svim odgovorima, i na stranicama koje pravi server (D-080).
    // netlify.toml ih dodaje samo statičnim fajlovima, pa checkout i admin bez ovoga nisu
    // zaštićeni od ugrađivanja u tuđi okvir (clickjacking).
    const security = [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
      {
        key: 'Content-Security-Policy',
        // Bez dodataka (object), bez tuđeg <base> i samo naš okvir; skripte ostaju otvorene zbog Next.js i plaćanja.
        value:
          "frame-ancestors 'self'; object-src 'none'; base-uri 'self'; form-action 'self' https://www.facebook.com; upgrade-insecure-requests",
      },
      { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
      { key: 'X-Permitted-Cross-Domain-Policies', value: 'none' },
      { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
    ]
    // Demo ili probni sajt (SITE_NOINDEX=1, D-069): nijedna stranica ne ulazi u Google, čak ni
    // ako neko negde objavi link.
    if (process.env.SITE_NOINDEX === '1')
      security.push({ key: 'X-Robots-Tag', value: 'noindex, nofollow' })
    return [
      { source: '/:path*', headers: security },
      // Admin nikad ne ulazi u Google, ni na pravom domenu.
      { source: '/admin/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] },
    ]
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
