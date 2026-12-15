import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'
import { markdownToLexical } from '../lib/richtext'

type Node = {
  type?: string
  tag?: string
  text?: string
  fields?: { url?: string }
  children?: Node[]
}

const ALT: Record<number, [string, string]> = {
  94: ['Crne sportske carape', 'Crne sportske čarape'],
  95: ['Elegantne muske carape', 'Elegantne muške čarape'],
  139: ['kamin sa carapama', 'Ilustracija kamina sa vatrom i tri crvene novogodišnje čarape'],
  142: [
    'zena sa carapama na sofi',
    'Žena na sofi u braon termo čarapama sa preklopljenom manžetnom, iza nje jelka',
  ],
  144: [
    'novogodisnje carape u kutiji',
    'Četiri para novogodišnjih čarapa sa mašnom, pahuljama i Deda Mrazom u crvenoj poklon kutiji',
  ],
  156: ['trkaci na stazi', 'Trkači u belim i crnim sportskim čarapama na crvenoj atletskoj stazi'],
  177: [
    'novogodisnje carape u paketu',
    'Četiri para novogodišnjih čarapa u crvenoj kutiji, okružena poklonima',
  ],
  179: ['cambio teget kutija', 'Teget Cambio poklon kutija sa četiri para čarapa'],
  180: [
    'set muskih carapa u 4 boje',
    'Četiri para muških čarapa: teget sa prugama, siva sa rombićima i jednobojna teget',
  ],
  188: [
    'zenske carape na tufne i pruge',
    'Ženske čarape sa krupnim tufnama, tačkicama i prugama u krem i braon boji',
  ],
  189: [
    'zenske carape sa sitnim tackicama',
    'Ženske čarape na sitne tačkice u crnoj, krem, teget i sivoj boji',
  ],
  190: [
    'zenske-carape-sa-masnicama-i-tackicama-12-pari',
    'Ženske čarape sa mašnicama i tačkicama',
  ],
  207: [
    'zenske-carape-sa-masnicama-u-cetiri-boje-12',
    'Ženske čarape sa sitnim mašnicama u četiri boje',
  ],
  210: ['Termo carape za cirkulaciju', 'Par crnih termo čarapa sa mekim rubom'],
  233: [
    'Termo carapa za olaksanu cirkulaciju',
    'Crne termo čarape sa mekim rubom i oznakama karakteristika modela',
  ],
}

const FAQ: Record<string, [string, string][]> = {
  'Koju veličinu čarapa da izaberem?': [
    [
      'oznaka 41-46 znači da je čarapa za brojeve od 41 do 46.',
      'oznaka 41-45 znači da je čarapa za brojeve od 41 do 45. Veličine su 37-41, 41-45 i 47-50, a dostupne su navedene uz svaki model.',
    ],
  ],
  'Da li mogu da vratim čarape?': [
    [
      'postupak i obrazac su na stranici Reklamacije i odustanak.',
      'postupak je u Uslovima korišćenja, u odeljku Povrat robe, a obrazac na stranici Reklamacije i odustanak.',
    ],
  ],
  'Da li čarape prodajete pojedinačno ili u paketu?': [
    [
      'Oba. Svaki model možete da kupite kao pojedinačan par ili u paketu od 12 pari iste boje i veličine. Paket je isplativiji: nazuvice 1.200 RSD, 3/4 čarape 1.400 RSD, a sportske i elegantne 1.600 RSD za 12 pari. Paket je i praktičan poklon, a stiže u zapečaćenom originalnom pakovanju.',
      'Većina modela prodaje se u pakovanju od 12 pari iste veličine. Ako je cena za jedan par, to piše na stranici proizvoda. Nazuvice su 1.399 RSD, 3/4 čarape 1.599 RSD, a sportske i klasične čarape 1.799 RSD. Termo modeli imaju posebnu cenu, navedenu uz svaki model. Čarape stižu u zapečaćenom originalnom pakovanju.',
    ],
  ],
}

const RETURNS = `## Povrat robe
Proizvod možete da vratite u roku od 14 dana od prijema, ako nije nošen i nije otvaran.
- Javite nam se na [office@cambiosocks.com](mailto:office@cambiosocks.com) i u poruci navedite adresu sa koje treba preuzeti paket i razlog povrata.
- Mi zakazujemo kurira koji preuzima paket na vašoj adresi.
- Novac vam uplaćujemo na vaš račun.`

const SIZES = `Veličinu čarapa birate prema broju obuće: oznaka na čarapi pokazuje raspon brojeva cipela kojima odgovara. Ako nosite broj 43, čarapa 41-45 je za vas.
## Kako se čitaju veličine čarapa?
Veličina čarape je raspon brojeva obuće, na primer 37-41. Čarapa je pletena tako da se lagano rasteže, pa jedna veličina pokriva nekoliko brojeva. Uvek gledajte broj cipela koji najčešće nosite, a ne broj patika koje su vam malo veće.
## Tabela veličina čarapa
- **37-41:** za obuću od broja 37 do 41
- **41-45:** za obuću od broja 41 do 45
- **47-50:** za obuću od broja 47 do 50
Iste oznake važe za [muške](/kolekcije/muske-carape), [ženske](/kolekcije/zenske-carape) i [sportske čarape](/kolekcije/sport-i-aktivne). Nije svaki model dostupan u sve tri veličine: ponuđene veličine su na stranici proizvoda.
## Šta ako nosim broj 41?
Broj 41 je i u rasponu 37-41 i u rasponu 41-45, pa birajte prema tome kako volite da čarapa stoji:
- **Manja veličina** čvršće prijanja uz stopalo. Bolja je za sportske čarape, jer nema nabora u patici.
- **Veća veličina** je opuštenija na prstima. Bolja je za svakodnevno nošenje i za šire stopalo.`

const LINKS: [string, string][] = [
  ['/proizvodi/muske-elegantne-carape', '/proizvodi/klasicne-crne-muske-carape-12-pari'],
  ['/proizvodi/zenske-carape-3-4', '/proizvodi/zenske-carape-3-4-par'],
  ['/proizvodi/muske-carape-3-4', '/proizvodi/zenske-carape-3-4-par'],
  ['/proizvodi/zenske-nazuvice', '/proizvodi/zenske-nazuvice-par'],
  ['/proizvodi/muske-nazuvice', '/proizvodi/zenske-nazuvice-par'],
]

const PARAGRAPHS: [string, string][] = [
  [
    'Zato su naše čarape u paketu od 12 pari, na primer ',
    'Zato su mnoge naše čarape u paketu od 12 pari, na primer [klasične crne](/proizvodi/klasicne-crne-muske-carape-12-pari) ili [ženske rebraste čarape](/proizvodi/zenske-rebraste-carape-12-pari).',
  ],
  [
    'Pogledajte bele 3/4 čarape klasične visine, ',
    'Pogledajte [sportske 3/4 čarape](/proizvodi/zenske-carape-3-4-par), koje imamo i u beloj boji, ili niske [nazuvice](/proizvodi/zenske-nazuvice-par) uz kratke pantalone.',
  ],
  [
    'Crne ',
    'Crne [klasične muške čarape](/proizvodi/klasicne-crne-muske-carape-12-pari) idu uz skoro svako odelo.',
  ],
  [
    'Za trening su tu nazuvice do članka, ',
    'Za trening su tu [sportske čarape](/proizvodi/sportske-carape-12-pari), [nazuvice do članka](/proizvodi/zenske-nazuvice-par) i [sportske 3/4 čarape](/proizvodi/zenske-carape-3-4-par). Sve modele pogledajte u kolekciji [Sportske čarape](/kolekcije/sport-i-aktivne).',
  ],
]

const text = (n: Node): string => n.text ?? (n.children ?? []).map(text).join('')
const nodes = (md: string) => markdownToLexical(md).root.children as unknown as Node[]
const isHeading = (n: Node, title: string) => n.type === 'heading' && text(n) === title
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T

function replaceText(n: Node, from: string, to: string): boolean {
  if (n.text?.includes(from)) {
    n.text = n.text.replace(from, to)
    return true
  }
  return (n.children ?? []).some((c) => replaceText(c, from, to))
}

function relink(n: Node): boolean {
  let changed = false
  const hit = LINKS.find(([from]) => n.fields?.url === from)
  if (hit && n.fields) {
    n.fields.url = hit[1]
    changed = true
  }
  for (const c of n.children ?? []) changed = relink(c) || changed
  return changed
}

function rewriteParagraph(n: Node): boolean {
  const children = n.children ?? []
  if (n.type !== 'paragraph' || !JSON.stringify(children).includes('"/proizvodi/')) return false
  for (const [marker, replacement] of PARAGRAPHS) {
    const at = children.findIndex((c) => c.text?.includes(marker))
    const next = children[at + 1]
    if (at < 0 || !next || !LINKS.some(([from]) => next.fields?.url === from)) continue
    const before = children[at].text!.slice(0, children[at].text!.lastIndexOf(marker))
    const tail = nodes(replacement)[0].children ?? []
    n.children = [
      ...children.slice(0, at),
      ...(before ? [{ ...children[at], text: before }] : []),
      ...tail,
    ]
    return true
  }
  return false
}

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const context = { disableRevalidate: true }
  const note = (msg: string) => payload.logger.info(`SEO sadržaj: ${msg}`)

  const product = async (slug: string) =>
    (
      await payload.find({
        collection: 'products',
        where: { slug: { equals: slug } },
        depth: 0,
        limit: 1,
        req,
      })
    ).docs[0]

  const sport = await product('muske-sportske-carape-par')
  if (sport && sport.title === 'Sportske čarape') {
    await payload.update({
      collection: 'products',
      id: sport.id,
      data: {
        title: 'Sportske čarape, 12 pari',
        slug: 'sportske-carape-12-pari',
        tags: (sport.tags ?? []).map((t) => (t === 'par' ? '12-pari' : t)),
        seo: {
          ...sport.seo,
          title: 'Sportske čarape, 12 pari',
          description:
            'Sportske čarape za trening, trčanje i dug dan na nogama. Pakovanje od 12 pari iste veličine. Dostava za 2 do 5 radnih dana.',
        },
      },
      context,
      req,
    })
    note('sportske čarape imaju novu adresu')
  } else note('PRESKOČENO: sportske čarape')

  const dots = await product('zenske-carape-sa-tufnama-i-prugama-12-pari')
  if (dots?.title === 'Ženske čarape sa velikim tufnama i prugama') {
    const title = 'Ženske čarape sa tufnama, tačkicama i prugama'
    await payload.update({
      collection: 'products',
      id: dots.id,
      data: { title, seo: { ...dots.seo, title } },
      context,
      req,
    })
    note('razdvojen naziv čarapa sa tufnama')
  } else note('PRESKOČENO: naziv čarapa sa tufnama')

  const media = await payload.find({
    collection: 'media',
    depth: 0,
    limit: 0,
    pagination: false,
    req,
  })
  let alts = 0
  for (const m of media.docs) {
    const known = ALT[m.id]
    const next =
      known && m.alt.trim() === known[0]
        ? known[1]
        : m.alt.replace(/, fotografija modela \d\d\.\d\d\.\d\d( \(\d\))?$/, '')
    if (next === m.alt) continue
    await payload.update({ collection: 'media', id: m.id, data: { alt: next }, context, req })
    alts++
  }
  note(`alt tekstovi: ${alts}`)

  const pages = await payload.find({
    collection: 'pages',
    where: { _status: { equals: 'published' } },
    depth: 0,
    limit: 100,
    req,
  })
  for (const page of pages.docs) {
    const layout = clone(page.layout ?? [])
    let changed = 0
    for (const block of layout) {
      if (page.slug === 'cesta-pitanja' && block.blockType === 'faq')
        for (const item of block.items ?? [])
          for (const [from, to] of FAQ[item.question] ?? [])
            if (item.answer.includes(from)) {
              item.answer = item.answer.replace(from, to)
              changed++
            }
      if (block.blockType !== 'richText') continue
      const root = block.content.root as unknown as Node
      const children = root.children ?? []
      if (page.slug === 'uslovi-koriscenja' && !children.some((n) => isHeading(n, 'Povrat robe'))) {
        const at = children.findIndex((n) => isHeading(n, 'Pravo na odustanak od ugovora'))
        children.splice(at < 0 ? children.length : at, 0, ...nodes(RETURNS))
        replaceText(root, 'Važi od 26. oktobra 2026.', 'Važi od 14. decembra 2026.')
        changed++
      }
      if (page.slug === 'dostava' && !JSON.stringify(root).includes('#povrat-robe')) {
        const at = children.findIndex((n) => isHeading(n, 'Vraćanje i zamena'))
        if (at >= 0) {
          children.splice(
            at + 2,
            0,
            ...nodes(
              'Kako se roba vraća opisano je u Uslovima korišćenja, u odeljku [Povrat robe](/uslovi-koriscenja#povrat-robe).',
            ),
          )
          changed++
        }
      }
    }
    if (!changed) continue
    await payload.update({
      collection: 'pages',
      id: page.id,
      data: { layout, _status: 'published' },
      context,
      req,
    })
    note(`stranica ${page.slug}: ${changed}`)
  }

  const posts = await payload.find({
    collection: 'posts',
    where: { _status: { equals: 'published' } },
    depth: 0,
    limit: 100,
    req,
  })
  for (const post of posts.docs) {
    const content = clone(post.content)
    const root = content.root as unknown as Node
    let changed = 0
    if (post.slug === 'tabela-velicina-carapa' && text(root).includes('42-44')) {
      const at = (root.children ?? []).findIndex((n) =>
        isHeading(n, 'Šta ako veličina ne odgovara?'),
      )
      if (at > 0) {
        root.children = [...nodes(SIZES), ...root.children!.slice(at)]
        changed++
      }
    }
    for (const n of root.children ?? []) if (rewriteParagraph(n)) changed++
    if (relink(root)) changed++
    if (!changed) continue
    await payload.update({
      collection: 'posts',
      id: post.id,
      data: { content, _status: 'published' },
      context,
      req,
    })
    note(`članak ${post.slug}: ${changed}`)
  }

  const home = await payload.findGlobal({ slug: 'home-page', depth: 0, req })
  const items = home.pairs?.items ?? []
  const faintBand = home.pairs?.bandColor === '#f1350f'
  if (faintBand || items.some((i) => i.link?.startsWith('proizvodi/'))) {
    await payload.updateGlobal({
      slug: 'home-page',
      data: {
        pairs: {
          ...home.pairs,
          ...(faintBand ? { bandColor: '#d42f0d' } : {}),
          items: items.map((i) =>
            i.link?.startsWith('proizvodi/') ? { ...i, link: `/${i.link}` } : i,
          ),
        },
      },
      context,
      req,
    })
    note('početna: ispravljeni link i boja trake')
  }
}

export async function down(_args: MigrateDownArgs): Promise<void> {}
