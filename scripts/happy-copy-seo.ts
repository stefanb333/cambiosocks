/**
 * Jednokratno (kopija -happy): prirodniji tekstovi i SEO u CMS-u, plus slike zaglavlja kolekcija
 * Muške čarape, Nova godina i Sport. Ton kao na originalu: kratko, toplo, obraćanje sa "ti",
 * srpski pravopis (velika slova samo na početku), bez praznih fraza.
 * Pokretanje: PREP=<folder sa slikama> npm run payload -- run scripts/happy-copy-seo.ts
 */
import config from '@payload-config'
import fs from 'node:fs'
import path from 'node:path'
import { getPayload } from 'payload'

const PREP = process.env.PREP || ''
const payload = await getPayload({ config })
const ctx = { disableRevalidate: true }

/** Jednostavan Lexical dokument od pasusa */
const rich = (...paras: string[]) => ({
  root: {
    type: 'root',
    format: '',
    indent: 0,
    version: 1,
    direction: 'ltr',
    children: paras.map((text) => ({
      type: 'paragraph',
      format: '',
      indent: 0,
      version: 1,
      direction: 'ltr',
      textFormat: 0,
      textStyle: '',
      children: [
        { type: 'text', text, format: 0, style: '', mode: 'normal', detail: 0, version: 1 },
      ],
    })),
  },
})

async function media(file: string, alt: string): Promise<number> {
  const found = await payload.find({
    collection: 'media',
    where: { filename: { equals: file } },
    limit: 1,
    depth: 0,
  })
  if (found.docs[0]) {
    await payload.update({ collection: 'media', id: found.docs[0].id, data: { alt }, context: ctx })
    return found.docs[0].id
  }
  const full = path.join(PREP, file)
  if (!fs.existsSync(full)) throw new Error(`Nema fajla: ${full}`)
  const doc = await payload.create({
    collection: 'media',
    data: { alt },
    filePath: full,
    context: ctx,
  })
  console.log('otpremljeno', file, doc.id)
  return doc.id
}

/* ---------------------------------------------------------- Kolekcije */
const COLLECTIONS: Record<
  string,
  {
    image?: [string, string]
    heroHeading: string
    heroText: string
    seoTitle: string
    seoDescription: string
  }
> = {
  'muske-carape': {
    image: [
      'muske-carape-karo-dezen.webp',
      'Muške čarape sa karo dezenom u sivoj, crnoj i teget boji pored poklona',
    ],
    heroHeading: 'Muške čarape',
    heroText:
      'Za posao, trening i lenje nedelje. Klasična crna i teget, karo dezeni i poneki veseli detalj, sa pojačanom petom i prstima da par potraje.',
    seoTitle: 'Muške čarape: klasične, karo i sportske',
    seoDescription:
      'Muške čarape za posao, trening i svaki dan: klasične boje, karo dezeni i sportski modeli sa pojačanom petom. Dostava za 2 do 5 radnih dana, plaćanje pouzećem.',
  },
  'zenske-carape': {
    heroHeading: 'Ženske čarape',
    heroText:
      'Mašnice, tufne, srca i tigrasti print, ali i mirni tonovi za dane kada ne želiš da se ističeš. Mekane, udobne i lake za kombinovanje.',
    seoTitle: 'Ženske čarape sa mašnicama, tufnama i srcima',
    seoDescription:
      'Ženske čarape sa mašnicama, tufnama, srcima i tigrastim printom, plus termo modeli za zimu. Dostava širom Srbije za 2 do 5 radnih dana, plaćanje pouzećem.',
  },
  'sport-i-aktivne': {
    image: ['bele-sportske-carape-tenis.webp', 'Bele sportske čarape i patike na teniskom terenu'],
    heroHeading: 'Sport i aktivne čarape',
    heroText:
      'Za teren, teretanu i jutarnje trčanje. Frotirsko stopalo ublažava korak, a pojačana peta i prsti izdrže i najduže treninge.',
    seoTitle: 'Sportske čarape za trening i trčanje',
    seoDescription:
      'Sportske čarape sa frotirskim stopalom i pojačanom petom, za trening, trčanje i tenis. Muški i ženski modeli, dostava za 2 do 5 radnih dana i plaćanje pouzećem.',
  },
  'nova-godina': {
    image: [
      'novogodisnje-carape-pod-jelkom.webp',
      'Novogodišnje čarape sa prazničnim dezenom ispred jelke i poklona',
    ],
    heroHeading: 'Nova godina',
    heroText:
      'Praznični dezeni, mekana termo pletiva i parovi koji lepo izgledaju ispod jelke. Za tebe, za porodicu i za svakoga kome želiš toplu zimu.',
    seoTitle: 'Novogodišnje i termo čarape za poklon',
    seoDescription:
      'Novogodišnje čarape sa prazničnim dezenima i tople termo čarape, idealne za poklon. Pogledaj modele za nju i za njega, uz dostavu za 2 do 5 radnih dana.',
  },
  sve: {
    heroHeading: 'Sve čarape',
    heroText:
      'Cela Cambio kolekcija na jednom mestu. Filtriraj po boji, veličini i dužini i nađi par za posao, trening ili poklon.',
    seoTitle: 'Sve čarape: muške, ženske, sportske i termo',
    seoDescription:
      'Cela Cambio ponuda: muške, ženske, sportske i termo čarape u desetinama boja i dezena. Filtriraj po veličini, boji i dužini. Plaćanje pouzećem.',
  },
}

for (const [slug, c] of Object.entries(COLLECTIONS)) {
  const found = await payload.find({
    collection: 'shop-collections',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 0,
  })
  const doc = found.docs[0]
  if (!doc) {
    console.log('nema kolekcije', slug)
    continue
  }
  const image = c.image ? await media(c.image[0], c.image[1]) : undefined
  await payload.update({
    collection: 'shop-collections',
    id: doc.id,
    context: ctx,
    data: {
      heroHeading: c.heroHeading,
      heroText: c.heroText,
      description: rich(c.heroText),
      ...(image ? { image } : {}),
      seo: {
        ...((doc as unknown as { seo?: object }).seo ?? {}),
        title: c.seoTitle,
        description: c.seoDescription,
      },
    } as never,
  })
  console.log('kolekcija', slug)
}

/* ---------------------------------------------------------- Početna */
const home = await payload.findGlobal({ slug: 'home-page', depth: 0 })
const fixCard = (c: NonNullable<NonNullable<typeof home.categories>['cards']>[number]) => ({
  ...c,
  tag1: c.tag1 ? c.tag1.replace('Godina', 'godina') : c.tag1,
  tag2: c.tag2 ? c.tag2.replace(/^Za Nju$/, 'Za nju').replace(/^Za Njega$/, 'Za njega') : c.tag2,
  cta: c.cta ? { ...c.cta, label: 'Pogledaj kolekciju' } : c.cta,
})
await payload.updateGlobal({
  slug: 'home-page',
  context: ctx,
  data: {
    hero: {
      ...home.hero,
      // h1 početne (vidljiv čitačima ekrana i pretraživačima)
      heading: 'Muške, ženske i sportske čarape',
      subheading:
        'Stigla je novogodišnja kolekcija: termo čarape i praznični dezeni za celu porodicu. Plaćaš pouzećem, a paket stiže za 2 do 5 radnih dana.',
      primaryCta: { ...home.hero?.primaryCta, label: 'Poruči odmah' },
      secondaryCta: { ...home.hero?.secondaryCta, label: 'Upoznaj Cambio' },
    },
    categories: {
      ...home.categories,
      heading: 'Čarape za svakoga',
      subheading: 'Za nju, za njega, za trening i za poklon.',
      cards: (home.categories?.cards ?? []).map(fixCard),
    },
    showcase: {
      ...home.showcase,
      left: {
        ...home.showcase?.left,
        title: 'Nova godina u Cambio čarapama',
        text: 'Topla termo pletiva i praznični dezeni za duge zimske večeri. Za tebe ili za nekoga pod jelkom.',
      },
      right: {
        ...home.showcase?.right,
        title: 'Pokloni za celu porodicu',
        text: 'Za nju, za njega i za one koji ne sede mirno. Lako se pakuju, a uvek dobro dođu.',
      },
    },
    giftCards: {
      ...home.giftCards,
      heading: 'Pokloni za Novu godinu',
      items: (home.giftCards?.items ?? []).map((it, i) => ({
        ...it,
        ...[
          {
            title: 'Termo čarape',
            text: 'Debelo pletivo za hladne jutarnje šetnje i večeri uz čaj.',
          },
          {
            title: 'Poklon za nju',
            text: 'Mašnice, tufne i srca u bojama koje idu uz praznični džemper.',
          },
          {
            title: 'Poklon za njega',
            text: 'Karo dezeni i tamni tonovi koji idu i uz odelo i uz farmerke.',
          },
        ][i],
      })),
    },
    promoBand: {
      ...home.promoBand,
      title: 'Novogodišnja kolekcija je stigla',
      text: 'Debela termo pletiva, mašnice i praznične boje. Uzmi par za sebe ili obraduj nekoga ko uvek ima hladne noge.',
      ctaLabel: 'Pogledaj kolekciju',
    },
    featured: {
      ...home.featured,
      heading: 'Parovi koje bismo mi prvi stavili u korpu',
      note: 'Nisu slučajni bestseleri, nego parovi koje i sami nosimo, u fabrici i van nje.',
      buttonLabel: 'Dodaj u korpu',
      colorsLabel: 'Dostupne boje',
    },
    ctaBanner: {
      ...home.ctaBanner,
      headingLine1: 'Sve boje',
      headingLine2: 'na jednom mestu',
      text: 'Od crne klasike do najluđih printova. Cela Cambio kolekcija, sa filterima za veličinu, boju i dužinu.',
      cta: { ...home.ctaBanner?.cta, label: 'Pogledaj sve čarape' },
    },
    reviews: {
      ...home.reviews,
      heading: 'Šta kažu oni koji ih već nose',
      subheading: 'Ocene kupaca koji Cambio nose svaki dan. To je mnogo srećnih stopala.',
      topCta: { ...home.reviews?.topCta, label: 'Pogledaj kolekciju' },
    },
    newsletter: {
      ...home.newsletter,
      heading: 'Hoćeš 10% popusta?',
      subheading: 'Prijavi se na Cambio novosti',
      placeholder: 'Tvoja e-mail adresa',
      note: 'Prijavi se i **uzmi 10% popusta** na prvu porudžbinu, a o novim kolekcijama saznaj pre svih.',
    },
  } as never,
})
console.log('početna')

/* ---------------------------------------------------------- Zaglavlje i podnožje */
const header = await payload.findGlobal({ slug: 'header', depth: 0 })
await payload.updateGlobal({
  slug: 'header',
  context: ctx,
  data: {
    navItems: (header.navItems ?? []).map((n) => ({
      ...n,
      label: n.label === 'O Nama' ? 'O nama' : n.label,
    })),
    searchPlaceholder: 'Pretraži čarape',
    menuNewsletterText:
      'Prijavi se na Cambio novosti i uzmi 10% popusta* na prvu porudžbinu. Nove kolekcije i akcije stižu prvo kod tebe.',
    menuNewsletterNote: '*Popust se ne sabira sa drugim akcijama.',
  } as never,
})
const footer = await payload.findGlobal({ slug: 'footer', depth: 0 })
const LABELS: Record<string, string> = {
  'O Nama': 'O nama',
  'Naša Priča': 'Naša priča',
  'Česta Pitanja': 'Česta pitanja',
  'Cambio Blog': 'Blog',
}
await payload.updateGlobal({
  slug: 'footer',
  context: ctx,
  data: {
    heading: 'Dobro došli u Cambio',
    newsletterNote: 'Uzmi 10% popusta na prvu porudžbinu i saznaj za nove kolekcije pre svih.',
    groups: (footer.groups ?? []).map((g) => ({
      ...g,
      heading: LABELS[g.heading ?? ''] ?? g.heading,
      links: (g.links ?? []).map((l) => ({ ...l, label: LABELS[l.label ?? ''] ?? l.label })),
    })),
  } as never,
})
console.log('zaglavlje i podnožje')

/* ---------------------------------------------------------- Stranice */
const PAGES: Record<string, { title?: string; description: string }> = {
  'o-nama': {
    title: 'O nama: čarape koje pravimo od 1995.',
    description:
      'Cambio pravi čarape od 1995. godine. Upoznaj ljude, fabriku i pamuk koji stoje iza svakog para koji stigne do tebe.',
  },
  kontakt: {
    description:
      'Imaš pitanje o čarapama, veličini ili porudžbini? Piši nam ili pozovi radnim danima od 9 do 17 h, odgovaramo brzo.',
  },
  'cesta-pitanja': {
    description:
      'Odgovori na najčešća pitanja o poručivanju, veličinama, dostavi, zameni i pranju Cambio čarapa, na jednom mestu.',
  },
  dostava: {
    title: 'Dostava i plaćanje',
    description:
      'Paket stiže za 2 do 5 radnih dana bilo gde u Srbiji. Plaćanje pouzećem, zamena veličine u roku od 14 dana.',
  },
  privatnost: {
    description:
      'Kako Cambio prikuplja, koristi i čuva tvoje lične podatke kada kupuješ na sajtu ili se prijaviš na novosti.',
  },
  'uslovi-koriscenja': {
    description:
      'Uslovi kupovine na Cambio sajtu: poručivanje, cene, plaćanje pouzećem, dostava, zamena i reklamacije.',
  },
}
for (const [slug, s] of Object.entries(PAGES)) {
  const found = await payload.find({
    collection: 'pages',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 0,
  })
  const doc = found.docs[0]
  if (!doc) continue
  await payload.update({
    collection: 'pages',
    id: doc.id,
    context: ctx,
    data: {
      seo: {
        ...((doc as unknown as { seo?: object }).seo ?? {}),
        ...(s.title ? { title: s.title } : {}),
        description: s.description,
      },
    } as never,
  })
}
console.log('stranice')

/* ---------------------------------------------------------- Proizvodi (SEO naslov i opis) */
const SHIP = 'Dostava za 2 do 5 radnih dana, plaćanje pouzećem.'
const PRODUCTS: Record<string, [string, string]> = {
  'zenske-carape-velika-masna': [
    'Ženske čarape sa velikom mašnom',
    'Ženske čarape sa velikom vezenom mašnom, za dane kada želiš mali detalj koji se primeti.',
  ],
  'zenske-carape-tufne-i-pruge': [
    'Ženske čarape sa tufnama i prugama',
    'Ženske čarape koje spajaju tufne i tanke pruge u toplim tonovima, lake za kombinovanje.',
  ],
  'zenske-carape-masnice': [
    'Ženske čarape sa mašnicama',
    'Ženske čarape sa sitnim mašnicama po celoj dužini, u četiri nežne boje.',
  ],
  'zenske-carape-masnica-i-tackice': [
    'Ženske čarape sa tačkicama i mašnicom',
    'Ženske čarape sa sitnim tačkicama i mašnicom na manžetni, nežne i razigrane.',
  ],
  'zenske-carape-tigrasti-print': [
    'Ženske čarape sa tigrastim printom',
    'Ženske čarape sa tigrastim printom u neutralnim tonovima, uz farmerke i patike.',
  ],
  'zenske-carape-veliko-srce': [
    'Ženske čarape sa velikim srcem',
    'Ženske čarape sa jednim velikim srcem, jednostavne i upečatljive.',
  ],
  'zenske-carape-tufne': [
    'Ženske čarape sa tufnama',
    'Ženske čarape sa krupnim i sitnim tufnama u toplim tonovima, klasika koja ne dosadi.',
  ],
  'zenske-carape-tigraste': [
    'Ženske čarape sa tigrastim prugama',
    'Ženske čarape sa tigrastim detaljem na manžetni, za dane kada ti treba malo hrabrosti.',
  ],
  'zenske-carape-srca': [
    'Ženske čarape sa srcima',
    'Ženske čarape sa sitnim srcima po celoj čarapi, u nežnim tonovima.',
  ],
  'zenske-carape-sara': [
    'Ženske čarape sa šarenom manžetnom',
    'Ženske čarape sa šarenom trakom na manžetni, za svakodnevno nošenje.',
  ],
  'zenske-termo-carape-sa-masnom': [
    'Ženske termo čarape sa mašnom',
    'Tople ženske termo čarape sa preklopljenom manžetnom i vezenom mašnom.',
  ],
  'zenske-termo-carape-masnice': [
    'Ženske termo čarape sa mašnicama',
    'Tople ženske termo čarape sa sitnim mašnicama, za hladne dane kod kuće i napolju.',
  ],
  'zenske-termo-carape-cvetic': [
    'Ženske termo čarape sa cvetićem',
    'Ženske termo čarape sa sitnim tačkama i cvetićem na manžetni, tople i mekane.',
  ],
  'zenske-termo-carape': [
    'Ženske termo čarape',
    'Jednostavne ženske termo čarape za hladne dane, tople i udobne od jutra do večeri.',
  ],
  'zenske-sport-frotir-carape': [
    'Ženske sportske frotir čarape',
    'Bele ženske sportske čarape sa frotirskim stopalom, za trening i duge šetnje.',
  ],
  'set-3-para-muskih-carapa': [
    'Set od 3 para muških čarapa',
    'Tri para klasičnih muških čarapa u jednom pakovanju, po povoljnijoj ceni.',
  ],
  'zenske-sport-carape': [
    'Ženske sportske čarape',
    'Lagane ženske sportske čarape sa pojačanom petom, za trening i aktivne dane.',
  ],
  'zenske-carape': [
    'Ženske čarape za svaki dan',
    'Ženske čarape u mirnim tonovima i veselim printovima, kroj koji prati stopalo.',
  ],
  'sport-carape': [
    'Sportske čarape',
    'Sportske čarape za trening i trčanje, sa pojačanjem na peti i prstima.',
  ],
  'carape-muske-sport': [
    'Muške sportske čarape',
    'Muške sportske čarape sa pojačanom petom i prstima, za trening, šetnju i dane u pokretu.',
  ],
  'muske-carape': [
    'Muške čarape za svaki dan',
    'Muške čarape u klasičnim bojama, sa pojačanom petom, za posao i svaki dan.',
  ],
}
for (const [slug, [title, desc]] of Object.entries(PRODUCTS)) {
  const found = await payload.find({
    collection: 'products',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 0,
  })
  const doc = found.docs[0]
  if (!doc) {
    console.log('nema proizvoda', slug)
    continue
  }
  await payload.update({
    collection: 'products',
    id: doc.id,
    context: ctx,
    data: {
      seo: {
        ...((doc as unknown as { seo?: object }).seo ?? {}),
        title,
        description: `${desc} ${SHIP}`,
      },
    } as never,
  })
}
console.log('proizvodi')
process.exit(0)
