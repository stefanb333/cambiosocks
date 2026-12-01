/**
 * Novi nazivi i opisi proizvoda (bez "muške/ženske" i bez "12 pari" u nazivu; "Ženske" ostaje samo na izraženo ženskim modelima), u stilu Happy Socks:
 * kratak veseo uvod, pa osobine u tačkama. Osobine su preuzete iz dosadašnjih opisa, bez novih
 * tvrdnji o sastavu. Ključ je ID proizvoda.
 */
export type ProductText = {
  /** Naziv */
  t: string
  /** Kratak opis */
  s: string
  /** Uvodni pasus */
  d: string
  /** Boje ili dezeni u pakovanju (tačka u opisu) */
  c?: string
  /** Ostale osobine */
  f?: string[]
  /** Paket od 12 pari */
  pack?: boolean
}

/** Izraženo ženski modeli (mašnice, tufne, srca, leopard, tigar, cvetići, ranfla): samo 37-41 */
export const ONLY_SMALL = new Set([26, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 58, 60, 61])

const CLASSIC = ['Pojačana peta i prsti', 'Pamuk koji diše']
const NAZUVICE = [
  'Niske, do članka: ne vire iz patika, a peta je pokrivena',
  'Elastična manžetna drži ih na mestu',
  ...CLASSIC,
]
const CREW = ['Klasična visina, do sredine lista', ...CLASSIC]
const SPORT = ['Za teretanu, trčanje, mali fudbal i šetnju', ...CLASSIC]

export const TEXTS: Record<number, ProductText> = {
  12: {
    t: 'Elegantne čarape u paketu',
    s: 'Klasika uz odelo i cipele, spremna za ceo mesec.',
    d: 'Odelo, cipele i par koji prati ritam. Jednobojna crna, sivi karo ili sitni romb: izaberi svoj dezen i zaboravi na jutarnju potragu za čistim čarapama.',
    c: 'Modeli: crna, crna sa sivim karo dezenom i crna sa sitnim rombom',
    f: [...CLASSIC, 'Manžetna drži bez stezanja'],
    pack: true,
  },
  13: {
    t: 'Klasične 3/4 čarape u paketu',
    s: 'Bele čarape klasične visine za patike i svaki dan.',
    d: 'Bela koja ide uz sve. Uz farmerke, trenerku ili šorts, ostaju na mestu od jutarnje kafe do večernje šetnje.',
    c: 'Boja: bela',
    f: CREW,
    pack: true,
  },
  14: {
    t: 'Čarape užeg kroja u paketu',
    s: 'Bele čarape užeg kroja koje prate oblik stopala.',
    d: 'Bela koja ide uz sve, u kroju koji prati stopalo. Bez nabora na prstima i peti, uz patike, helanke ili trenerku.',
    c: 'Boja: bela',
    f: [
      'Uži kroj koji prati oblik stopala',
      'Klasična visina, do sredine lista',
      'Pamuk koji diše',
    ],
    pack: true,
  },
  15: {
    t: 'Klasične nazuvice u paketu',
    s: 'Niske čarape do članka za patike, trening i leto.',
    d: 'Vidiš patike, ne vidiš čarape. A peta je i dalje zaštićena, i na treningu i u dugoj letnjoj šetnji.',
    c: 'Boja: bela',
    f: NAZUVICE,
    pack: true,
  },
  16: {
    t: 'Nazuvice za patike u paketu',
    s: 'Nevidljive uz patike, tu kad zatrebaju.',
    d: 'Uz farmerke, suknju ili haljinu: nazuvice se ne vide, a stopalo ostaje udobno ceo dan.',
    c: 'Boja: bela',
    f: NAZUVICE,
    pack: true,
  },
  19: {
    t: 'Elegantne čarape',
    s: 'Par za odelo, posao i svečane prilike.',
    d: 'Mali detalj koji zaokružuje odelo. Čarapa do sredine lista koja ne klizi u cipeli, od sastanka do svadbe.',
    c: 'Modeli: crna, crna sa sivim karo dezenom i crna sa sitnim rombom',
    f: [...CLASSIC, 'Manžetna drži bez stezanja'],
  },
  20: {
    t: 'Klasične 3/4 čarape',
    s: 'Čarape klasične visine za patike i svaki dan.',
    d: 'Pouzdan par za svaki dan: pokriva članak, ne spada u patici i lepo stoji uz farmerke i trenerku.',
    c: 'Boje: bela, crna, siva i teget',
    f: CREW,
  },
  21: {
    t: 'Čarape užeg kroja',
    s: 'Uži kroj koji prati stopalo, u četiri boje.',
    d: 'Četiri boje, jedan udoban kroj. Bez nabora na prstima i peti, uz patike, helanke ili trenerku.',
    c: 'Boje: bela, crna, siva i teget',
    f: [
      'Uži kroj koji prati oblik stopala',
      'Klasična visina, do sredine lista',
      'Pamuk koji diše',
    ],
  },
  22: {
    t: 'Klasične nazuvice',
    s: 'Niske čarape do članka za patike, trening i leto.',
    d: 'Vidiš patike, ne vidiš čarape. Izaberi boju i pusti članke da dišu.',
    c: 'Boje: bela, crna, siva i teget',
    f: NAZUVICE,
  },
  23: {
    t: 'Nazuvice za patike',
    s: 'Nevidljive uz patike, tu kad zatrebaju.',
    d: 'Uz farmerke, suknju ili haljinu: nazuvice se ne vide, a stopalo ostaje udobno.',
    c: 'Boje: bela, crna, siva i teget',
    f: NAZUVICE,
  },
  24: {
    t: 'Sportske čarape',
    s: 'Za trening, trčanje i dug dan na nogama.',
    d: 'Od zagrevanja do poslednje serije. Pamuk upija znoj, a pojačani delovi izdrže česte treninge i pranja.',
    c: 'Boje: crna, bela, siva i teget',
    f: SPORT,
  },
  25: {
    t: 'Sportske čarape za trening',
    s: 'Lagan korak na treningu i posle njega.',
    d: 'Teretana, trčanje ili gradska šetnja: par koji prati tempo i ostaje udoban.',
    c: 'Boje: bela, crna, siva i teget',
    f: SPORT,
  },
  26: {
    t: 'Ženske termo čarape sa mašnicama i širokom manžetnom',
    s: 'Tople čarape sa mašnicama i širokom preklopljenom manžetnom.',
    d: 'Hladno napolju, toplo u čarapama. Mašnice različitih veličina i široka manžetna koja lepo viri uz kraće nogavice.',
    c: 'Boje: crna, braon, krem i bež',
    f: ['Toplo termo pletivo', 'Široka preklopljena manžetna'],
    pack: true,
  },
  27: {
    t: 'Bele sportske čarape',
    s: 'Bele čarape za trening, teretanu i svaki dan.',
    d: 'Čista bela energija za trening i sve posle njega.',
    c: 'Boja: bela',
    pack: true,
  },
  28: {
    t: 'Klasične crne čarape',
    s: 'Crna bez šara, za posao i svaki dan.',
    d: 'Klasika koja nikad ne promašuje. Uz odelo, farmerke i sve između.',
    c: 'Boja: crna',
    pack: true,
  },
  29: {
    t: 'Bele čarape za svaki dan',
    s: 'Jednostavne bele čarape sa rebrastom manžetnom.',
    d: 'Svež početak svakog dana: jednostavno, belo i udobno.',
    c: 'Boja: bela',
    f: ['Rebrasta manžetna'],
    pack: true,
  },
  30: {
    t: 'Bordo čarape',
    s: 'Duboka bordo boja uz odelo i uz farmerke.',
    d: 'Dodaj toplu notu kombinaciji. Bordo koja se primeti taman koliko treba.',
    c: 'Boja: bordo',
    pack: true,
  },
  31: {
    t: 'Crne termo čarape',
    s: 'Mekano termo pletivo za hladnije dane.',
    d: 'Mekane, tople i spremne za zimu. Termo pletivo koje prija stopalu od jutra do večeri.',
    c: 'Boja: crna',
    f: ['Termo pletivo koje greje'],
    pack: true,
  },
  32: {
    t: 'Maslinastozelene čarape',
    s: 'Topla zemljana nijansa za svaki dan.',
    d: 'Boja prirode za gradske dane. Lako se slaže uz teksas i tople tonove.',
    c: 'Boja: maslinastozelena',
    pack: true,
  },
  33: {
    t: 'Bele sportske rebraste čarape',
    s: 'Sportske čarape sa rebrastom nogavicom za trening i rekreaciju.',
    d: 'Mekan doček za svaki skok i korak. Bela klasika za sportske dane.',
    c: 'Boja: bela',
    f: ['Mekano pletivo', 'Rebrasta nogavica'],
    pack: true,
  },
  34: {
    t: 'Čarape u boji lešnika',
    s: 'Topla svetlo braon nijansa.',
    d: 'Slatka nijansa bez ijedne kalorije. Uz bež, braon i teksas stoji kao salivena.',
    c: 'Boja: lešnik',
    pack: true,
  },
  35: {
    t: 'Čarape u boji tamne čokolade',
    s: 'Diskretna tamno braon uz odelo i patike.',
    d: 'Tamna čokolada za one koji vole mirne, bogate boje.',
    c: 'Boja: tamna čokolada',
    pack: true,
  },
  36: {
    t: 'Bež čarape',
    s: 'Neutralna nijansa uz svetlu garderobu.',
    d: 'Tiha boja koja se slaže sa svime. Savršena uz svetle kombinacije.',
    c: 'Boja: bež',
    pack: true,
  },
  37: {
    t: 'Svetlosive termo čarape sa crtama',
    s: 'Mekano termo pletivo sa tankim rebrastim crtama.',
    d: 'Oblak za stopala. Svetlosive termo čarape sa nežnim crtama za udobne dane.',
    c: 'Boja: svetlosiva',
    f: ['Termo pletivo', 'Tanke rebraste crte'],
    pack: true,
  },
  38: {
    t: 'Termo čarape u sivom melanžu',
    s: 'Sivi melanž sa rebrastim crtama za svaki dan.',
    d: 'Mekane i nenametljive, u melanžu koji ide uz sve.',
    c: 'Boja: sivi melanž',
    f: ['Termo pletivo', 'Rebraste crte'],
    pack: true,
  },
  39: {
    t: 'Tamnosive termo čarape sa crtama',
    s: 'Termo pletivo za hladnije dane i duže nošenje.',
    d: 'Kad zahladi, tamnosivo termo pletivo preuzima stvar.',
    c: 'Boja: tamnosiva',
    f: ['Termo pletivo', 'Rebraste crte'],
    pack: true,
  },
  40: {
    t: 'Čarape sa rombovima',
    s: 'Klasični rombovi u tri boje.',
    d: 'Rombovi koji nikad ne izlaze iz mode. Elegantni uz odelo, veseli uz farmerke.',
    c: 'Boje: crna, teget i siva',
    f: ['Klasičan dezen rombova'],
    pack: true,
  },
  41: {
    t: 'Čarape na tanke pruge',
    s: 'Uredne tanke pruge u tri boje.',
    d: 'Tanka linija, veliki stil. Diskretne pruge za svaki radni dan.',
    c: 'Boje: crna, braon i teget',
    pack: true,
  },
  42: {
    t: 'Čarape na široke pruge',
    s: 'Široke pruge za živ, sportski izgled.',
    d: 'Pruge koje se ne kriju. Razigraj kombinaciju od članka naviše.',
    c: 'Boje: crno-siva, teget-plava i siva',
    pack: true,
  },
  43: {
    t: 'Klasične tamnosive čarape',
    s: 'Tamnosiva bez šara, za posao i svaki dan.',
    d: 'Mirna klasika koja radi sve smene.',
    c: 'Boja: tamnosiva',
    pack: true,
  },
  44: {
    t: 'Tamnoplave čarape',
    s: 'Tamnoplava uz odelo i uz farmerke.',
    d: 'Dubina tamnoplave za kombinacije od kancelarije do vikenda.',
    c: 'Boja: tamnoplava',
    pack: true,
  },
  45: {
    t: 'Klasične teget čarape',
    s: 'Teget sa malim diskretnim znakom na nogavici.',
    d: 'Jednostavna teget sa potpisom koji se vidi samo kad poželiš.',
    c: 'Boja: teget',
    f: ['Mali diskretni znak na nogavici'],
    pack: true,
  },
  46: {
    t: 'Bele sportske čarape za trening',
    s: 'Sportske čarape sa rebrastom nogavicom za rekreaciju.',
    d: 'Mekane na svakom koraku, spremne za teretanu, trčanje i opušten vikend.',
    c: 'Boja: bela',
    f: ['Mekano pletivo', 'Rebrasta nogavica'],
    pack: true,
  },
  47: {
    t: 'Ženske termo čarape sa cvetićima',
    s: 'Tople čarape sa cvetićima, tačkicama i preklopljenom manžetnom.',
    d: 'Mala bašta usred zime. Cvetići, sitne tačkice i toplina koja traje.',
    c: 'Boje: siva, teget, krem i braon',
    f: ['Toplo termo pletivo', 'Preklopljena manžetna'],
    pack: true,
  },
  48: {
    t: 'Ženske čarape sa mašnicama i ranflom',
    s: 'Sitne mašnice i naborana ivica na vrhu.',
    d: 'Mašnice za svaki dan i nežna naborana ivica koja lepo viri iz cipela.',
    c: 'Boje: teget, krem, tamno braon i bež',
    f: ['Naborana ivica na vrhu'],
    pack: true,
  },
  49: {
    t: 'Ženske čarape sa leopard bordurom',
    s: 'Leopard detalj na nogavici.',
    d: 'Taman toliko divlje. Leopard bordura koja budi i najmirniju kombinaciju.',
    c: 'Boje: crna, krem, braon i bež',
    f: ['3/4 visina'],
    pack: true,
  },
  50: {
    t: 'Ženske čarape sa srcima',
    s: 'Nežna konturna srca u četiri boje.',
    d: 'Malo ljubavi na svakom koraku. Nežna srca za sebe ili za nekog dragog.',
    c: 'Boje: siva, crna, krem i bež',
    f: ['3/4 visina'],
    pack: true,
  },
  51: {
    t: 'Ženske čarape sa tigrastom šarom',
    s: 'Tigrasta šara i pruge na vrhu.',
    d: 'Pusti unutrašnjeg tigra. Šara i pruge koje se primećuju.',
    c: 'Boje: crna, braon, krem i bež',
    f: ['3/4 visina', 'Pruge na vrhu'],
    pack: true,
  },
  52: {
    t: 'Ženske čarape sa tufnama i prugama',
    s: 'Krupne tufne i pruge u toplim tonovima.',
    d: 'Zašto birati kad možeš i tufne i pruge? Četiri dezena u braon i krem tonovima.',
    c: 'Dezeni: četiri, u braon i krem tonovima',
    f: ['3/4 visina'],
    pack: true,
  },
  53: {
    t: 'Ženske čarape sa velikim srcem',
    s: 'Veliko srce u tigrastoj šari.',
    d: 'Veliko srce, veliki karakter. Detalj koji kombinaciju pretvara u priču.',
    c: 'Boje: crna, siva, braon i bež',
    f: ['3/4 visina'],
    pack: true,
  },
  54: {
    t: 'Ženske čarape sa tigrastim dezenom',
    s: 'Tigrasti dezen preko cele nogavice.',
    d: 'Od vrha do prstiju u dezenu koji se ne stidi.',
    c: 'Boje: bež, braon, krem i crna',
    pack: true,
  },
  55: {
    t: 'Ženske čarape sa mašnicom i tačkicama',
    s: 'Mala mašnica i sitne tačkice na vrhu.',
    d: 'Slatki detalj koji ulepša i najobičniji dan.',
    c: 'Boje: teget, krem, braon i bordo',
    pack: true,
  },
  56: {
    t: 'Ženske čarape sa sitnim mašnicama',
    s: 'Sitne mašnice ravnomerno po celoj čarapi.',
    d: 'Mašnica nikad dosta. Nežan dezen koji se lako uklapa.',
    c: 'Boje: siva, crna, krem i bež',
    pack: true,
  },
  57: {
    t: 'Medicinske termo čarape za cirkulaciju',
    s: 'Termo čarape označene za olakšanu cirkulaciju.',
    d: 'Toplina i udobnost za duge zimske dane, u modelu označenom za olakšanu cirkulaciju.',
    c: 'Boja: crna',
    f: ['Toplo termo pletivo'],
    pack: true,
  },
  58: {
    t: 'Ženske čarape na sitne tačkice',
    s: 'Sitne tačkice koje idu uz svaku garderobu.',
    d: 'Tačno toliko veselo. Sitne tačkice za svaki dan u nedelji.',
    c: 'Boje: crna, krem, teget i siva',
    pack: true,
  },
  59: {
    t: 'Klasične crne termo čarape',
    s: 'Crne termo čarape sa rebrastom nogavicom.',
    d: 'Zimska klasika: topla, crna i uvek spremna.',
    c: 'Boja: crna',
    f: ['Toplo termo pletivo', 'Rebrasta nogavica'],
    pack: true,
  },
  60: {
    t: 'Ženske čarape sa velikim tufnama i prugama',
    s: 'Tufne, tačkice, pruge i naborana ivica.',
    d: 'Mali praznik za stopala: tufne i pruge sa nežnom naboranom ivicom.',
    c: 'Dezeni: četiri, u braon i krem tonovima',
    f: ['Naborana ivica na vrhu'],
    pack: true,
  },
  61: {
    t: 'Ženske čarape sa velikom mašnom',
    s: 'Velika mašna koja se ističe na nogavici.',
    d: 'Kao poklon koji nosiš na nogama. Velika mašna za dane kada želiš da te primete.',
    c: 'Boje: crna, krem, teget i bež',
    pack: true,
  },
}
