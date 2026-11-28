/**
 * Jednokratno (kopija -happy): lektura svih tekstova u CMS-u (pravopis, gramatika, dosledni nazivi).
 * - EXACT: cele rečenice/naslovi koji se menjaju;
 * - SUB: pravopisne zamene unutar teksta (e-mail, razmak pre °C, elastan, crta);
 * Prolazi kroz globale i kolekcije i čuva samo polja koja su se promenila. Bez APPLY samo ispisuje izmene.
 * Pokretanje: [APPLY=1] npm run payload -- run scripts/happy-proofread.ts
 */
import config from '@payload-config'
import { getPayload } from 'payload'

const payload = await getPayload({ config })
const ctx = { disableRevalidate: true }
const APPLY = Boolean(process.env.APPLY)

const EXACT: Record<string, string> = {
  // Početna
  'Od suptilnih tonova do smelih printova. Kroj koji prati stopalo, boje koje prate raspoloženje':
    'Od suptilnih tonova do smelih printova. Kroj koji prati stopalo, boje koje prate raspoloženje.',
  'Klasične boje i sportski krojevi za svakodnevno nošenje. Pojačana peta, pamuk koji diše, stil koji ne mora da se dokazuje':
    'Klasične boje i sportski krojevi za svakodnevno nošenje. Pojačana peta, pamuk koji diše, stil koji ne mora da se dokazuje.',
  'Napravljene za trening, trčanje i sve između. Pojačanje tamo gde treba, disanje tamo gde je najbitnije.':
    'Napravljene za trening, trčanje i sve između. Pojačanje tamo gde treba, prozračnost tamo gde je najvažnija.',
  'Najudobnije čarape koje sam ikad nosio. Nisu previše tanke, nisu previše debele - baš ono što treba za svakodnevno nošenje.':
    'Najudobnije čarape koje sam ikad nosio. Nisu ni pretanke ni predebele, baš ono što treba za svakodnevno nošenje.',
  'Najavljene kolekcije koje uskoro stižu u naš web-shop.':
    'Nove kolekcije koje uskoro stižu u našu onlajn prodavnicu.',
  'Cambio intimo muške bokserice, uskoro dolaze u naš web-shop':
    'Muške bokserice Cambio Intimo uskoro stižu u našu onlajn prodavnicu.',
  'Vaša e-mail adresa': 'Tvoja e-mail adresa',
  'Uzmi 10% popusta na prvu porudžbinu uz prijavu na newsletter':
    'Uzmi 10% popusta na prvu porudžbinu uz prijavu na newsletter.',
  // Podešavanja
  'Ponedeljak-petak · 09:00-17:00': 'Ponedeljak–petak · 9–17 h',
  'Pranje na 30 do 40°C sa sličnim bojama, naopačke. Bez izbeljivača i bez sušenja u mašini.':
    'Prati na 30 do 40 °C, okrenute naopako, sa sličnim bojama. Bez izbeljivača i bez sušenja u mašini.',
  // Kolekcije
  'Sport & aktivne': 'Sport i aktivne',
  // Stranice
  'Porudžbine šaljemo u roku od 1 do 2 radna dana od potvrde. Kurir isporučuje u roku od 2 do 5 radnih dana. Porudžbine primljene vikendom i praznikom obrađujemo prvog sledećeg radnog dana.':
    'Paket stiže na vašu adresu za 2 do 5 radnih dana od potvrde porudžbine. Porudžbine primljene vikendom i praznicima obrađujemo prvog sledećeg radnog dana.',
  'Porudžbine šaljemo u roku od 1 do 2 radna dana, a isporuka na teritoriji Srbije obično stiže za 2 do 5 radnih dana.':
    'Paket stiže za 2 do 5 radnih dana od potvrde porudžbine, bilo gde u Srbiji.',
  'Pronađite brze odgovore o poručivanju, isporuci, zameni i održavanju vaših omiljenih Cambio proizvoda.':
    'Brzi odgovori na pitanja o poručivanju, isporuci, zameni i održavanju Cambio čarapa.',
  'Da li vršite isporuku van Srbije?': 'Da li šaljete i van Srbije?',
  'Saglasan/na sam sa obradom podataka u svrhu odgovora na upit.':
    'Saglasan/saglasna sam sa obradom podataka radi odgovora na upit.',
  'Odgovaramo za manje od 24h': 'Odgovaramo za manje od 24 sata',
  'Imaš pitanje o čarapama, veličini ili porudžbini? Piši nam ili pozovi radnim danima od 9 do 17 h, odgovaramo brzo.':
    'Imate pitanje o čarapama, veličini ili porudžbini? Pišite nam ili nas pozovite radnim danima od 9 do 17 h.',
  'Kako Cambio prikuplja, koristi i čuva tvoje lične podatke kada kupuješ na sajtu ili se prijaviš na novosti.':
    'Kako Cambio prikuplja, koristi i čuva vaše lične podatke kada kupujete na sajtu ili se prijavite na novosti.',
  'Pre nego što smo postali brend, bili smo fabrika. Ovo je priča o tome kako se to promenilo':
    'Pre nego što smo postali brend, bili smo fabrika. Ovo je priča o tome kako se to promenilo.',
  'PARI MESEČNO': 'PAROVA MESEČNO',
  'Pogledaj Kolekciju': 'Pogledaj kolekciju',
  // Blog
  '5 saveta kako da produžite životnost vaše omiljene čarape':
    '5 saveta kako da produžite vek trajanja omiljenih čarapa',
  'U ovom članku objašnjavamo kako pravilno prati tekstil, zaštititi petu i sprečiti da se čarape previše istanjuju tokom vremena.':
    'Kako da pravilno perete čarape, zaštitite petu i sprečite da se vremenom istanje.',
  '3 načina da kombinujete čarape sa svakodnevnim outfitom':
    '3 načina da uklopite čarape u svakodnevnu garderobu',
  'Kako da čarape postanu više od detalja i postanu osnova lepog i uravnoteženog izgleda.':
    'Kako da čarape od sitnog detalja postanu osnova lepog i uravnoteženog izgleda.',
  'Razlog zašto pamučne čarape ostaju najbolji izbor za radne dane, trening i svakodnevno nošenje.':
    'Zašto su pamučne čarape i dalje najbolji izbor za posao, trening i svaki dan.',
  'Kako da izaberete čarape za trening koje neće ometati tokom aktivnosti':
    'Kako da izaberete čarape za trening koje vas neće ometati',
  // Proizvodi
  'Čarape muške sport': 'Muške sportske čarape',
  'Ženske sport čarape': 'Ženske sportske čarape',
  'Ženske sport frotir čarape': 'Ženske sportske frotir čarape',
  'Sport čarape': 'Sportske čarape',
  'Sport čarape imaju pojačan đon za amortizaciju, mrežastu zonu za disanje i elastičnu traku oko svoda stopala koja ih drži na mestu tokom treninga.':
    'Sportske čarape imaju pojačan đon za amortizaciju, mrežastu zonu za prozračnost i elastičnu traku oko svoda stopala koja ih drži na mestu tokom treninga.',
  'Jedno veliko srce sa printom, jednostavno i upečatljivo.':
    'Jedno veliko srce, jednostavno i upečatljivo.',
  // Alt tekstovi slika
  'Kalemovi predive na mašini za pletenje': 'Kalemovi prediva na mašini za pletenje',
  'Tople čarape u kremu, braon i sivoj boji pored poklona':
    'Tople čarape u krem, braon i sivoj boji pored poklona',
  'Ženske sport frotir čarape, par čarapa': 'Ženske sportske frotir čarape, par čarapa',
  'Ženske sport čarape, par čarapa': 'Ženske sportske čarape, par čarapa',
  'Sport čarape, par čarapa': 'Sportske čarape, par čarapa',
  'Čarape muške sport, par čarapa': 'Muške sportske čarape, par čarapa',
}

const SUB: [RegExp, string][] = [
  [/\bemail(om|a|u)?\b/g, 'e-mail$1'],
  [/(\d)°C/g, '$1 °C'],
  [/\belastin(a|u|om)?\b/g, 'elastan$1'],
  [/ - /g, ' – '],
]

const SKIP_KEYS = new Set([
  'id',
  'createdAt',
  'updatedAt',
  'slug',
  'url',
  'filename',
  'searchText',
  'email',
  'sourceUrl',
])
function fix(s: string): string {
  let t = EXACT[s.trim()] ?? s
  for (const [re, rep] of SUB) t = t.replace(re, rep)
  return t
}
function walk(o: unknown, where: string, hits: string[]): unknown {
  if (typeof o === 'string') {
    const n = fix(o)
    if (n !== o) hits.push(`${where}\n   - ${o.slice(0, 120)}\n   + ${n.slice(0, 120)}`)
    return n
  }
  if (Array.isArray(o)) return o.map((v, i) => walk(v, `${where}[${i}]`, hits))
  if (o && typeof o === 'object') {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(o))
      out[k] = SKIP_KEYS.has(k) ? v : walk(v, `${where}.${k}`, hits)
    return out
  }
  return o
}

let total = 0
for (const slug of ['home-page', 'header', 'footer', 'shop-settings', 'promo-bar'] as const) {
  const g = (await payload.findGlobal({ slug, depth: 0 })) as unknown as Record<string, unknown>
  const hits: string[] = []
  const next = walk(g, slug, hits) as Record<string, unknown>
  if (!hits.length) continue
  total += hits.length
  console.log(hits.join('\n'))
  if (APPLY) {
    const data: Record<string, unknown> = {}
    for (const k of Object.keys(next))
      if (JSON.stringify(next[k]) !== JSON.stringify(g[k])) data[k] = next[k]
    await payload.updateGlobal({ slug, data: data as never, context: ctx })
  }
}
for (const collection of ['shop-collections', 'pages', 'posts', 'products', 'media'] as const) {
  const res = await payload.find({ collection, limit: 500, depth: 0 })
  for (const doc of res.docs as unknown as Record<string, unknown>[]) {
    const hits: string[] = []
    const next = walk(doc, `${collection}/${doc.slug ?? doc.filename}`, hits) as Record<
      string,
      unknown
    >
    if (!hits.length) continue
    total += hits.length
    console.log(hits.join('\n'))
    if (APPLY) {
      const data: Record<string, unknown> = {}
      for (const k of Object.keys(next))
        if (JSON.stringify(next[k]) !== JSON.stringify(doc[k])) data[k] = next[k]
      await payload.update({ collection, id: doc.id as number, data: data as never, context: ctx })
    }
  }
}
console.log('izmena:', total, APPLY ? '(primenjeno)' : '(samo pregled)')
process.exit(0)
