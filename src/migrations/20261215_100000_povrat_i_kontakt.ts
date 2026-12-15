import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'
import { markdownToLexical } from '../lib/richtext'

type Node = {
  type?: string
  tag?: string
  text?: string
  url?: string
  fields?: { url?: string }
  children?: Node[]
}

const OLD_EMAIL = 'cambio.carape@gmail.com'
const EMAIL = 'office@cambiosocks.com'
const MAIL = `[${EMAIL}](mailto:${EMAIL})`
const DATE = 'Važi od 15. decembra 2026.'
const ADDRESS = 'Pante Gajića 22, 36300 Novi Pazar, Srbija'

const COLORS: Record<number, string> = {
  60: 'braon, krem, bež',
  24: 'crna, bela, siva, teget',
  28: 'crna',
  57: 'crna',
  21: 'bela, crna, siva, teget',
  85: 'crna, teget, bela, siva',
  23: 'bela, crna, siva, teget',
  26: 'siva, krem, braon, bež',
  59: 'crna',
  82: 'bela, crna, teget, siva',
  78: 'roze, krem, crna, siva',
  79: 'bordo, roze, krem, bež',
  80: 'bež, braon, krem',
  81: 'roze, ljubičasta, krem, siva, bež',
  83: 'crna, teget, bela, siva',
  84: 'crna, teget, plava, braon, siva',
  86: 'crna, siva, bela, plava, teget, braon',
  87: 'teget, plava, siva, zelena',
  88: 'teget, plava, siva, zelena',
  89: 'crna, braon, bež, bela',
  90: 'crna, braon, bež, bela',
  91: 'teget, plava, bela, bež, crna',
  92: 'bež, krem, crna, siva, roze',
  40: 'crna, teget, plava, siva',
  47: 'braon, krem, crna, siva',
  37: 'siva',
  38: 'siva',
  41: 'teget, plava, crna, siva, zelena',
  42: 'siva, crna, krem, braon, teget',
  50: 'crna, krem, teget, bež',
  51: 'crna, krem, braon, bež',
  53: 'teget, krem, braon, bež',
  54: 'crna, teget, krem, braon',
  55: 'braon, krem, zelena, bež',
  56: 'crna, braon, krem, bordo',
  58: 'crna, krem, teget, siva',
  77: 'crna, bela, siva, krem, braon',
  76: 'crna, teget, krem, siva',
  75: 'siva, crna, krem, braon',
  74: 'siva, crna, krem, braon',
  73: 'krem, crna, siva, bela',
  71: 'siva, crna, krem, bež',
  70: 'bordo, krem, teget, crna',
  69: 'teget, braon, crna, zelena',
  68: 'šarene, crna, bela, siva, narandžasta, plava, tirkizna, ljubičasta, zelena',
  67: 'šarene, roze, zelena, plava, žuta, siva, crvena',
  66: 'krem, bež, braon, crna',
  32: 'zelena, maslinasta',
  35: 'braon',
  34: 'braon',
  30: 'bordo',
  43: 'siva',
  44: 'teget, plava',
  36: 'bež',
  65: 'krem, bež, teget, crna',
  52: 'krem, braon',
  62: 'krem, bež, crna, siva',
  63: 'bež, krem, teget, crna',
  64: 'bež, braon, teget, crna',
}

const PACKS: { id: number; from: string; to: string }[] = [
  { id: 21, from: 'zenske-carape-3-4-par', to: 'sport-3-4-carape-12-pari' },
  { id: 85, from: 'sportske-nazuvice-sa-jezickom-par', to: 'sportske-nazuvice-sa-jezickom-12-pari' },
  { id: 23, from: 'zenske-nazuvice-par', to: 'nazuvice-za-patike-12-pari' },
]
const PACK_SENTENCE = 'U pakovanju je 12 pari iste veličine.'
const PACK_FEATURE = 'Pakovanje od 12 pari iste veličine'

const RETURNS_PAGE = `${DATE}
Proizvod možete da vratite u roku od **14 dana od dana prijema**, ako nije nošen i nije otvaran, odnosno ako je u originalnom fabričkom pakovanju. Razlog povrata ne morate da navodite.
## Kako vraćate proizvod
- Pišite nam na ${MAIL} i navedite broj porudžbine i adresu sa koje kurir treba da preuzme paket.
- Mi zakazujemo kurira, koji preuzima paket na vašoj adresi.
- Kada paket stigne, novac vraćamo uplatom na tekući račun koji navedete, najkasnije u roku od 14 dana od dana kada ste nam se javili.
Umesto e-maila možete da pošaljete i obrazac za odustanak sa stranice [Reklamacije i odustanak](/reklamacije).
## Troškovi
Sve troškove kurira snosi Cambio: i dostavu porudžbine i preuzimanje paketa koji vraćate. Dostava je besplatna za sve porudžbine.
## Fabričko pakovanje
Čarape isporučujemo u zapečaćenom fabričkom pakovanju. Iz higijenskih razloga ne mogu se vratiti ako je pakovanje otvoreno ili su čarape nošene. Pakovanje zato otvorite tek kada ste sigurni da proizvod zadržavate.
## Zamena veličine
Ako vam veličina ne odgovara, javite nam se u roku od 14 dana od prijema i dogovorićemo zamenu. Proizvod treba da bude nenošen i u originalnom fabričkom pakovanju. Troškove kurira i za zamenu snosi Cambio.
## Reklamacija
Ako proizvod ima nedostatak, reklamaciju podnosite u roku od **90 dana od dana prijema**. Postupak je opisan na stranici [Reklamacije i odustanak](/reklamacije).`

const CLAIMS_PAGE = `${DATE}
## Reklamacija proizvoda
Reklamaciju možete da podnesete ako proizvod ima nedostatak, ne odgovara opisu sa sajta ili ste dobili pogrešan proizvod, veličinu ili boju.
- Reklamaciju podnosite u roku od **90 dana od dana prijema proizvoda**.
- Sve troškove kurira za slanje reklamiranog proizvoda i zamene snosi Cambio.
### Kako se podnosi reklamacija
Pišite nam na ${MAIL}, pozovite +381 63 785 9390 ili pošaljite pismo na adresu ${ADDRESS}. Navedite:
- ime i prezime i kontakt telefon ili e-mail,
- broj porudžbine (nalazi se u e-mailu sa potvrdom),
- opis nedostatka i, ako je moguće, fotografiju,
- šta tražite: zamenu proizvoda, umanjenje cene ili raskid ugovora i povraćaj novca.
Kao dokaz o kupovini dovoljan je račun ili e-mail sa potvrdom porudžbine.
### Šta se dešava posle prijave
- Prijem reklamacije potvrđujemo bez odlaganja, e-mailom.
- Kurira koji preuzima reklamirani proizvod zakazujemo mi.
- Najkasnije u roku od 8 dana od prijema odgovaramo da li reklamaciju prihvatamo, šta predlažemo i u kom roku je rešavamo.
- Reklamaciju rešavamo najkasnije u roku od 15 dana od dana podnošenja.
- Reklamacije evidentiramo i evidenciju čuvamo najmanje dve godine.
Ako reklamaciju odbijemo, obavestićemo vas o mogućnosti vansudskog rešavanja spora.
## Odustanak od kupovine u roku od 14 dana
Od kupovine možete da odustanete u roku od **14 dana od dana prijema proizvoda**, bez navođenja razloga, ako proizvod nije nošen i nije otvaran, odnosno ako je u originalnom fabričkom pakovanju.
- Pišite nam na ${MAIL} ili pošaljite obrazac ispod, e-mailom ili poštom na adresu ${ADDRESS}. Navedite broj porudžbine i adresu sa koje kurir treba da preuzme paket.
- Mi zakazujemo kurira, koji preuzima paket na vašoj adresi. Sve troškove kurira snosi Cambio.
- Novac vraćamo najkasnije u roku od 14 dana od dana kada smo primili vašu izjavu, uplatom na tekući račun koji navedete. Povraćaj možemo da zadržimo dok ne primimo proizvode.
**Važno, fabričko pakovanje:** čarape isporučujemo u zapečaćenom fabričkom pakovanju. Iz higijenskih razloga ne mogu se vratiti ako je pakovanje otvoreno ili su čarape nošene. Ovo ne utiče na reklamaciju: proizvod sa nedostatkom možete da reklamirate.
Ukratko o svemu ovome: stranica [Povrat robe](/povrat-robe).
## Zamena veličine
Ako vam veličina ne odgovara, javite nam se u roku od 14 dana od prijema i dogovorićemo zamenu. Proizvod treba da bude nenošen i u originalnom fabričkom pakovanju. Troškove kurira i za zamenu snosi Cambio.
## Obrazac za odustanak od ugovora zaključenog na daljinu
Popunite i pošaljite ovaj obrazac samo ako želite da odustanete od ugovora.
**Prima:** Cambio doo Novi Pazar, ${ADDRESS}, e-mail: ${EMAIL}
- Ovim obaveštavam da odustajem od ugovora o kupovini sledećih proizvoda: ______________________
- Broj porudžbine: ______________________
- Datum prijema proizvoda: ______________________
- Ime i prezime potrošača: ______________________
- Adresa potrošača (za preuzimanje paketa): ______________________
- Broj tekućeg računa za povraćaj novca: ______________________
- Potpis potrošača (samo ako se obrazac šalje poštom): ______________________
- Datum: ______________________
## Vansudsko rešavanje potrošačkih sporova
Cambio doo Novi Pazar je, u skladu sa Zakonom o zaštiti potrošača, obavezan da učestvuje u postupku vansudskog rešavanja potrošačkih sporova. Postupak pred telom za vansudsko rešavanje je besplatan i pokreće se nakon podnete reklamacije, najkasnije u roku od godinu dana od dana njenog podnošenja. Listu tela vodi i javno objavljuje ministarstvo nadležno za zaštitu potrošača.`

const TERMS: Record<string, string> = {
  'Povrat robe': `## Povrat robe
Proizvod možete da vratite u roku od 14 dana od prijema, ako nije nošen i nije otvaran, odnosno ako je u originalnom fabričkom pakovanju.
- Javite nam se na ${MAIL} i u poruci navedite broj porudžbine i adresu sa koje treba preuzeti paket.
- Mi zakazujemo kurira koji preuzima paket na vašoj adresi. Sve troškove kurira snosi Cambio.
- Novac vam uplaćujemo na tekući račun koji navedete.
Detaljno: stranica [Povrat robe](/povrat-robe).`,
  'Pravo na odustanak od ugovora': `## Pravo na odustanak od ugovora
Kupovinom u online prodavnici zaključujete ugovor na daljinu. Kao potrošač, imate pravo da odustanete od ugovora u roku od **14 dana od dana kada ste primili proizvode**, bez navođenja razloga, ako proizvod nije nošen i nije otvaran.
- Odustanak izjavljujete e-mailom na ${MAIL}, slanjem obrasca za odustanak (stranica [Reklamacije i odustanak](/reklamacije)) ili poštom na adresu ${ADDRESS}. Rok je ispoštovan ako izjavu pošaljete pre njegovog isteka.
- Kurira koji preuzima proizvode na vašoj adresi zakazujemo mi. Sve troškove kurira snosi Cambio.
- Novac vraćamo najkasnije u roku od 14 dana od dana kada smo primili vašu izjavu o odustanku, uplatom na tekući račun koji navedete. Povraćaj možemo da zadržimo dok ne primimo proizvode.
**Važno, fabričko pakovanje:** čarape isporučujemo u zapečaćenom fabričkom pakovanju. Iz higijenskih razloga pravo na odustanak nemate ako je pakovanje otvoreno nakon isporuke ili su čarape nošene (Zakon o zaštiti potrošača, član 38).`,
  Reklamacije: `## Reklamacije
Reklamaciju možete da podnesete u roku od **90 dana od dana prijema proizvoda**. Na reklamaciju odgovaramo najkasnije u roku od 8 dana, a rešavamo je najkasnije u roku od 15 dana od dana podnošenja. Sve troškove kurira snosi Cambio. Postupak je detaljno opisan na stranici [Reklamacije i odustanak](/reklamacije).`,
}

const DELIVERY: Record<string, string> = {
  'Cena dostave': `## Cena dostave
Dostava je besplatna za sve porudžbine. Sve troškove kurira snosi Cambio, i kod isporuke i kod povrata.`,
  Plaćanje: `## Plaćanje
Plaćanje je pouzećem: iznos porudžbine plaćate kuriru gotovinom prilikom preuzimanja pošiljke. Fiskalni račun dobijate uz pošiljku.`,
  'Vraćanje i zamena': `## Vraćanje i zamena
Proizvod možete da vratite u roku od 14 dana od prijema, ako nije nošen i nije otvaran. Kurira zakazujemo mi, a sve troškove snosi Cambio. Reklamaciju za nedostatke podnosite u roku od 90 dana od prijema. Sve o tome je na stranicama [Povrat robe](/povrat-robe) i [Reklamacije i odustanak](/reklamacije).`,
}

const PRIVACY: Record<string, string> = {
  'Zašto ih obrađujemo i na osnovu čega': `## Zašto ih obrađujemo i na osnovu čega
- Obrada i isporuka porudžbine i komunikacija u vezi sa njom: izvršenje ugovora koji zaključujete sa nama.
- Vođenje evidencija i čuvanje računa i reklamacija: zakonske obaveze (propisi o računovodstvu, porezima i zaštiti potrošača).
- Slanje newslettera i ponuda: vaš pristanak, koji možete da opozovete u svakom trenutku, linkom za odjavu ili e-mailom. Opoziv ne utiče na zakonitost obrade pre opoziva.
- Odgovor na poruku iz kontakt forme: vaš pristanak, koji dajete pri slanju poruke.
- Objava recenzije: vaš pristanak, koji dajete pri slanju recenzije. Na zahtev poslat e-mailom recenziju uklanjamo.
- Merenje posete sajta i oglasa (Google Analytics i Meta Pixel): vaš pristanak, koji dajete u traci za kolačiće i koji možete da povučete u svakom trenutku.
- Bezbednost sajta i sprečavanje zloupotreba: naš legitimni interes.
Podaci potrebni za porudžbinu su neophodni: bez njih ne možemo da isporučimo proizvode. Prijava na newsletter je dobrovoljna. Ne donosimo odluke isključivo automatizovanom obradom, niti pravimo profile kupaca.`,
  'Kome podatke prosleđujemo': `## Kome podatke prosleđujemo
- Kurirskoj službi: ime, adresu, telefon i iznos za naplatu, radi isporuke.
- Pružaocima usluga koji za nas obrađuju podatke (obrađivači), samo u meri potrebnoj za rad prodavnice: hosting sajta (Netlify), baza podataka i čuvanje fotografija (Supabase) i slanje emailova (Resend).
- Kompanijama Google (Google Analytics) i Meta (Meta Pixel): podatke o poseti i kupovini na sajtu, samo ako ste dali saglasnost za kolačiće.
- Državnim organima, kada to zahteva zakon.
Podatke ne prodajemo i ne ustupamo trećim licima za njihov marketing.
Neki od navedenih pružalaca usluga imaju sedište van Republike Srbije (Evropska unija i Sjedinjene Američke Države). Prenos podataka vršimo samo uz mere zaštite propisane Zakonom o zaštiti podataka o ličnosti, kao što su standardne ugovorne klauzule.`,
  'Kolačići i lokalno skladište': `## Kolačići i lokalno skladište
Pri prvoj poseti prikazujemo traku za kolačiće, u kojoj birate da li prihvatate ili odbijate kolačiće za analitiku i oglase. Dok ne prihvatite, Google Analytics i Meta Pixel se ne učitavaju.
Uz vašu saglasnost koristimo Google Analytics (analitika posete) i Meta Pixel (merenje oglasa). Podatke tada obrađuju i kompanije Google i Meta.
Izbor možete da promenite u svakom trenutku, preko "Podešavanja kolačića" u dnu stranice. Kada saglasnost povučete, brišemo kolačiće koje su ovi servisi upisali na našem sajtu.
Sadržaj korpe i vaš izbor o kolačićima čuvaju se u vašem pregledaču (lokalno skladište). Korpa do nas stiže tek kada pošaljete porudžbinu. Ove podatke možete da obrišete brisanjem podataka sajta u pregledaču.`,
}

const FAQ: Record<string, string> = {
  'Da li mogu da vratim čarape?':
    'Da, u roku od 14 dana od prijema, ako čarape nisu nošene i pakovanje nije otvoreno. Pišite nam na office@cambiosocks.com, mi zakazujemo kurira koji preuzima paket na vašoj adresi, a sve troškove kurira snosi Cambio. Detalji su na stranici Povrat robe.',
  'Da li je moguća zamena veličine?':
    'Da, ako vam veličina ne odgovara, javite nam se u roku od 14 dana od prijema i dogovorićemo zamenu. Čarape treba da budu nenošene i u originalnom fabričkom pakovanju. Troškove kurira snosi Cambio.',
  'Šta ako čarape imaju nedostatak?':
    'Proizvod sa nedostatkom možete da reklamirate u roku od 90 dana od prijema. Na reklamaciju odgovaramo u roku od 8 dana, rešavamo je u roku od 15 dana, a sve troškove kurira snosi Cambio.',
  'Da li čarape prodajete pojedinačno ili u paketu?':
    'Sve čarape prodajemo isključivo u pakovanju od 12 pari iste veličine. Nazuvice su 1.399 RSD, 3/4 čarape 1.599 RSD, a sportske i klasične čarape 1.799 RSD. Termo modeli imaju posebnu cenu, navedenu uz svaki model. Čarape stižu u zapečaćenom fabričkom pakovanju.',
  'Da li prodajete čarape na veliko?':
    'Da, kao proizvođač radimo i sa partnerima i prodavnicama. Pišite nam na office@cambiosocks.com ili preko kontakt forme (tema Saradnja) i poslaćemo ponudu.',
}

const text = (n: Node): string => n.text ?? (n.children ?? []).map(text).join('')
const nodes = (md: string) => markdownToLexical(md).root.children as unknown as Node[]
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T
const isH2 = (n: Node, title?: string) =>
  n.type === 'heading' && n.tag === 'h2' && (title === undefined || text(n) === title)

function swapEmail(n: Node): number {
  let count = 0
  if (n.text?.includes(OLD_EMAIL)) {
    n.text = n.text.split(OLD_EMAIL).join(EMAIL)
    count++
  }
  if (n.fields?.url?.includes(OLD_EMAIL)) {
    n.fields.url = n.fields.url.split(OLD_EMAIL).join(EMAIL)
    count++
  }
  for (const c of n.children ?? []) count += swapEmail(c)
  return count
}

function replaceSection(root: Node, title: string, md: string): boolean {
  const children = root.children ?? []
  const start = children.findIndex((n) => isH2(n, title))
  if (start < 0) return false
  let end = children.findIndex((n, i) => i > start && isH2(n))
  if (end < 0) end = children.length
  const next = nodes(md)
  const before = children.slice(start, end).map(text).join('\n')
  if (before === next.map(text).join('\n')) return false
  children.splice(start, end - start, ...next)
  return true
}

function setDate(root: Node): void {
  const first = root.children?.[0]
  if (first && /^Važi od /.test(text(first))) root.children![0] = nodes(DATE)[0]
}

function swapPackText(n: Node): boolean {
  let changed = false
  if (n.text?.includes('Cena je za jedan par.')) {
    n.text = n.text.replace('Cena je za jedan par.', PACK_SENTENCE)
    changed = true
  }
  if (n.text?.startsWith('Sportski par za trening')) {
    n.text = n.text.replace('Sportski par za trening', 'Sportske čarape za trening')
    changed = true
  }
  for (const c of n.children ?? []) changed = swapPackText(c) || changed
  return changed
}

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const context = { disableRevalidate: true }
  const note = (msg: string) => payload.logger.info(`Povrat i kontakt: ${msg}`)

  for (const pack of PACKS) {
    const p = await payload.findByID({ collection: 'products', id: pack.id, depth: 0, req }).catch(() => null)
    if (!p || p.slug !== pack.from) {
      note(`PRESKOČENO: proizvod ${pack.id}`)
      continue
    }
    const description = clone(p.description)
    const root = description?.root as unknown as Node | undefined
    if (root && !swapPackText(root)) root.children?.push(...nodes(PACK_SENTENCE))
    const features = (p.features ?? []).filter((f) => !/jedan par/i.test(f.text ?? ''))
    await payload.update({
      collection: 'products',
      id: p.id,
      data: {
        slug: pack.to,
        description,
        features: [{ text: PACK_FEATURE }, ...features.map(({ text: t }) => ({ text: t }))],
        tags: [...new Set((p.tags ?? []).map((t) => (t === 'par' ? '12-pari' : t)))],
        seo: {
          ...p.seo,
          description: `${p.shortDescription?.trim() ?? p.title} Pakovanje od 12 pari. Besplatna dostava za 2 do 5 radnih dana.`,
        },
      },
      context,
      req,
    })
    note(`proizvod ${pack.id} je paket od 12 pari`)
  }

  let colored = 0
  for (const [id, colors] of Object.entries(COLORS)) {
    const p = await payload
      .findByID({ collection: 'products', id: Number(id), depth: 0, req })
      .catch(() => null)
    if (!p || p.searchColors) continue
    await payload.update({
      collection: 'products',
      id: p.id,
      data: { searchColors: colors },
      context,
      req,
    })
    colored++
  }
  note(`boje za pretragu: ${colored}`)

  const pages = await payload.find({ collection: 'pages', depth: 0, limit: 100, req })
  for (const page of pages.docs) {
    if (page._status !== 'published') continue
    const layout = clone(page.layout ?? [])
    let changed = 0
    for (const block of layout) {
      if (block.blockType === 'contact' && block.email === OLD_EMAIL) {
        block.email = EMAIL
        changed++
      }
      if (block.blockType === 'faq')
        for (const item of block.items ?? []) {
          const answer = FAQ[item.question]
          if (answer && item.answer !== answer) {
            item.answer = answer
            changed++
          }
          if (item.answer.includes(OLD_EMAIL)) {
            item.answer = item.answer.split(OLD_EMAIL).join(EMAIL)
            changed++
          }
        }
      if (block.blockType !== 'richText') continue
      const root = block.content.root as unknown as Node
      if (page.slug === 'reklamacije' && text(root).includes('dve godine od dana isporuke')) {
        root.children = nodes(CLAIMS_PAGE)
        changed++
      }
      const sections =
        page.slug === 'uslovi-koriscenja'
          ? TERMS
          : page.slug === 'dostava'
            ? DELIVERY
            : page.slug === 'privatnost'
              ? PRIVACY
              : {}
      for (const [title, md] of Object.entries(sections)) if (replaceSection(root, title, md)) changed++
      if (page.slug === 'uslovi-koriscenja') {
        for (const n of root.children ?? []) {
          const t = text(n)
          if (t.startsWith('Sve cene su izražene u dinarima') && !t.includes('12 pari')) {
            n.children = nodes(
              'Sve cene su izražene u dinarima (RSD) i konačne su, sa uračunatim PDV-om. Sve čarape prodajemo u pakovanju od 12 pari iste veličine, a cena na sajtu je cena pakovanja. Dostava je besplatna za sve porudžbine.',
            )[0].children
            changed++
          }
          if (t.startsWith('Plaćanje je pouzećem: iznos porudžbine, sa troškovima dostave,')) {
            n.children = nodes(
              'Plaćanje je pouzećem: iznos porudžbine plaćate gotovinom kuriru prilikom preuzimanja pošiljke. Fiskalni račun dobijate uz pošiljku.',
            )[0].children
            changed++
          }
        }
      }
      changed += swapEmail(root)
      if (changed && ['uslovi-koriscenja', 'dostava', 'privatnost'].includes(page.slug ?? ''))
        setDate(root)
    }
    const seo = { ...page.seo }
    if (page.slug === 'reklamacije' && seo.description?.includes('reklamacija 2 godine')) {
      seo.description =
        'Kako da reklamirate ili vratite čarape: povrat u roku od 14 dana, reklamacija u roku od 90 dana, sve troškove kurira snosi Cambio. Obrazac za odustanak na stranici.'
      changed++
    }
    if (!changed) continue
    await payload.update({
      collection: 'pages',
      id: page.id,
      data: { layout, seo, _status: 'published' },
      context,
      req,
    })
    note(`stranica ${page.slug}: ${changed}`)
  }

  const existing = await payload.find({
    collection: 'pages',
    where: { slug: { equals: 'povrat-robe' } },
    depth: 0,
    limit: 1,
    req,
  })
  if (!existing.docs.length) {
    await payload.create({
      collection: 'pages',
      data: {
        title: 'Povrat robe',
        slug: 'povrat-robe',
        _status: 'published',
        layout: [
          {
            blockType: 'richText',
            content: markdownToLexical(RETURNS_PAGE) as never,
          },
        ],
        seo: {
          title: 'Povrat robe',
          description:
            'Povrat čarapa u roku od 14 dana od prijema, ako nisu nošene ni otvarane. Kurira zakazujemo mi, a sve troškove snosi Cambio.',
        },
      },
      context,
      req,
    })
    note('nova stranica Povrat robe')
  }

  const posts = await payload.find({ collection: 'posts', depth: 0, limit: 100, req })
  for (const post of posts.docs) {
    if (post._status !== 'published') continue
    const content = clone(post.content)
    let changed = swapEmail(content.root as unknown as Node)
    const relink = (n: Node) => {
      const hit = PACKS.find((p) => n.fields?.url === `/proizvodi/${p.from}`)
      if (hit && n.fields) {
        n.fields.url = `/proizvodi/${hit.to}`
        changed++
      }
      ;(n.children ?? []).forEach(relink)
    }
    relink(content.root as unknown as Node)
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

  const footer = await payload.findGlobal({ slug: 'footer', depth: 0, req })
  const groups = (footer.groups ?? []).map((g) => ({
    ...g,
    links: (g.links ?? []).map((l) =>
      l.url?.includes(OLD_EMAIL) ? { ...l, url: `mailto:${EMAIL}` } : l,
    ),
  }))
  const legal = footer.legalLinks ?? []
  const hasReturns = legal.some((l) => l.url === '/povrat-robe')
  const at = legal.findIndex((l) => l.url === '/dostava')
  const legalLinks = hasReturns
    ? legal
    : [
        ...legal.slice(0, at + 1),
        { label: 'Povrat robe', url: '/povrat-robe', newTab: false },
        ...legal.slice(at + 1),
      ]
  if (!hasReturns || JSON.stringify(groups) !== JSON.stringify(footer.groups)) {
    await payload.updateGlobal({
      slug: 'footer',
      data: { groups, legalLinks },
      context,
      req,
    })
    note('footer: e-mail i link Povrat robe')
  }

  const settings = await payload.findGlobal({ slug: 'shop-settings', depth: 0, req })
  if (settings.email === OLD_EMAIL || !settings.email) {
    await payload.updateGlobal({
      slug: 'shop-settings',
      data: { email: EMAIL },
      context,
      req,
    })
    note('podešavanja prodavnice: kontakt e-mail')
  }
}

export async function down(_args: MigrateDownArgs): Promise<void> {}
