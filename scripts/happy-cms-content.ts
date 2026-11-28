/**
 * Jednokratno (kopija -happy): nove slike iz G:/WEB/cambio/ng u CMS Media i popuna novih polja
 * Početne stranice (hero, 4 kategorije, "Dve slike", "Kartice poklona", "Traka sa panelom", velika slika),
 * slika kolekcije "Ženske čarape" i tekstovi zaglavlja. Posle ovoga klijent sve menja u adminu.
 * Slike su prethodno smanjene (webp) u folder iz argumenta PREP; ponovno pokretanje koristi već otpremljene.
 * Pokretanje: PREP=<folder> npm run payload -- run scripts/happy-cms-content.ts
 */
import config from '@payload-config'
import path from 'node:path'
import fs from 'node:fs'
import { getPayload } from 'payload'

const PREP = process.env.PREP || ''
const PUBLIC_NY = path.resolve(process.cwd(), 'public/nova-godina')
const payload = await getPayload({ config })
const ctx = { disableRevalidate: true }

async function media(file: string, alt: string, dir = PREP): Promise<number> {
  const filename = path.basename(file)
  const found = await payload.find({
    collection: 'media',
    where: { filename: { equals: filename } },
    limit: 1,
    depth: 0,
  })
  if (found.docs[0]) return found.docs[0].id
  const full = path.join(dir, file)
  if (!fs.existsSync(full)) throw new Error(`Nema fajla: ${full}`)
  const doc = await payload.create({
    collection: 'media',
    data: { alt },
    filePath: full,
    context: ctx,
  })
  console.log('otpremljeno', filename, doc.id)
  return doc.id
}

const img = {
  heroDesktop: await media(
    'ng-hero-desktop.webp',
    'Zimska šuma pod snegom i Deda Mraz na saonicama na nebu, Cambio',
  ),
  heroMobile: await media(
    'ng-hero-mobile.webp',
    'Zimska šuma pod snegom i Deda Mraz na saonicama na nebu, Cambio',
  ),
  zaNju: await media('ng-za-nju.webp', 'ZA NJU: ženske čarape sa prazničnim dezenom'),
  zaNjega: await media('ng-za-njega.webp', 'ZA NJEGA: muške čarape sa novogodišnjim motivima'),
  sport: await media('ng-sport.webp', 'SPORT: bele sportske čarape'),
  set: await media('ng-poklon-set.webp', 'POKLON SET: novogodišnja kutija i čarape'),
  showcaseLeft: await media(
    'ng-nova-godina-zene.webp',
    'Žena na sofi u braon čarapama pored jelke',
  ),
  pokloni1: await media(
    'ng-pokloni-1.webp',
    'Tople čarape u kremu, braon i sivoj boji pored poklona',
  ),
  pokloni2: await media('ng-pokloni-2.webp', 'Braon čarape sa tufnama uz prazničnu dekoraciju'),
  kamin: await media('ng-kamin.webp', 'Ukrašen kamin sa crvenim čarapama na zelenom zidu'),
  sveBoje: await media('ng-sve-boje.webp', 'Šarene novogodišnje čarape među jelkinim ukrasima'),
  zene: await media(
    'ng-zenska-kolekcija.webp',
    'Žena u prugastim čarapama sedi kraj jelke i kamina',
  ),
  termo: await media('termo.webp', 'Ženske termo čarape u četiri boje', PUBLIC_NY),
  karticaNju: await media('za-nju.webp', 'Ženske čarape sa mašnicama u četiri boje', PUBLIC_NY),
  karticaNjega: await media('za-njega.webp', 'Muške karirane čarape', PUBLIC_NY),
}

const home = await payload.findGlobal({ slug: 'home-page', depth: 0 })
const cards = home.categories?.cards ?? []
const byTitle = (re: RegExp) => cards.find((c) => re.test(`${c.title} ${c.tag2 ?? ''}`))
const card = (re: RegExp, image: number, title: string, url: string) => {
  const c = byTitle(re)
  return {
    ...(c ?? {}),
    title: c?.title || title,
    image,
    cta: { label: c?.cta?.label || 'Pogledaj', url: c?.cta?.url || url, newTab: false },
  }
}

await payload.updateGlobal({
  slug: 'home-page',
  context: ctx,
  data: {
    hero: {
      ...home.hero,
      image: img.heroDesktop,
      mobileImage: img.heroMobile,
      showText: false,
      link: '/kolekcije/nova-godina',
    },
    categories: {
      ...home.categories,
      cards: [
        card(/nju|žen|zen/i, img.zaNju, 'Za nju', '/kolekcije/zenske-carape'),
        card(/njeg|muš|mus/i, img.zaNjega, 'Za njega', '/kolekcije/muske-carape'),
        card(/sport/i, img.sport, 'Sport', '/kolekcije/sport-i-aktivne'),
        {
          title: 'Poklon set',
          image: img.set,
          cta: { label: 'Pogledaj', url: '/kolekcije/nova-godina', newTab: false },
        },
      ],
    },
    showcase: {
      enabled: true,
      left: {
        image: img.showcaseLeft,
        title: 'Nova godina — Cambio kolekcija',
        text: 'Tople termo čarape i praznični dezeni za duge zimske dane, za sebe ili kao poklon pod jelkom.',
        link: '/kolekcije/nova-godina',
      },
      right: {
        slides: [{ image: img.pokloni1 }, { image: img.pokloni2 }],
        interval: 5,
        title: 'Pokloni za celu porodicu',
        text: 'Čarape za nju, za njega i za sport, spremne za poklon. Dostava za 2 do 5 radnih dana, plaćanje pouzećem.',
        link: '/kolekcije/sve',
      },
    },
    giftCards: {
      enabled: true,
      heading: 'Pokloni za Novu godinu',
      items: [
        {
          image: img.termo,
          title: 'Termo čarape',
          text: 'Topla pletiva za hladne dane i duge zimske šetnje.',
          link: '/kolekcije/nova-godina',
        },
        {
          image: img.karticaNju,
          title: 'Poklon za nju',
          text: 'Mašnice, tufne i srca u bojama koje se slažu uz praznični outfit.',
          link: '/kolekcije/zenske-carape',
        },
        {
          image: img.karticaNjega,
          title: 'Poklon za njega',
          text: 'Klasični dezeni i tamni tonovi koji idu uz svako odelo i farmerke.',
          link: '/kolekcije/muske-carape',
        },
      ],
    },
    promoBand: {
      enabled: true,
      image: img.kamin,
      title: 'Novogodišnja kolekcija je stigla',
      text: 'Debela termo pletiva, mašnice i praznične boje. Izaberite par za sebe ili obradujte nekog ko voli udobnost.',
      ctaLabel: 'Pogledaj kolekciju',
      ctaLink: '/kolekcije/nova-godina',
      color: '#004f26',
    },
    ctaBanner: { ...home.ctaBanner, image: img.sveBoje },
  } as never,
})
console.log('početna popunjena')

// Slika kolekcije "Ženske čarape" (velika slika pred ženskom kolekcijom na početnoj i zaglavlje kolekcije)
const zen = await payload.find({
  collection: 'shop-collections',
  where: { slug: { equals: 'zenske-carape' } },
  limit: 1,
  depth: 0,
})
if (zen.docs[0]) {
  await payload.update({
    collection: 'shop-collections',
    id: zen.docs[0].id,
    data: { image: img.zene } as never,
    context: ctx,
  })
  console.log('kolekcija Ženske čarape: nova slika')
}

// Zaglavlje: tekstovi newslettera u meniju (podrazumevani), crna traka ostaje automatska
const header = await payload.findGlobal({ slug: 'header', depth: 0 })
await payload.updateGlobal({
  slug: 'header',
  context: ctx,
  data: {
    menuNewsletterText:
      header.menuNewsletterText ||
      'Prijavite se na Cambio novosti i uzmite 10% popusta* na prvu porudžbinu, uz najnovije kolekcije i ponude.',
    menuNewsletterNote:
      header.menuNewsletterNote || '*Popust se ne može kombinovati sa drugim ponudama.',
  } as never,
})
console.log('zaglavlje popunjeno')
process.exit(0)
