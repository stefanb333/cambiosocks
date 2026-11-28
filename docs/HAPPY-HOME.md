# Početna u Happy Socks rasporedu

Sadržaj početne između headera i footera prati raspored sa www.happysocks.com/gl/ (izmereno
Playwright-om na 390, 768 i 1440px, 21. 11. 2026). Preuzeti su struktura i dizajn; tekstovi,
slike i proizvodi su Cambio i dolaze iz CMS-a. Header, navigacija i footer nisu menjani.

## Fajlovi

| Fajl | Uloga |
|---|---|
| `src/app/(frontend)/page.tsx` | Isti header (`variant="overlay"`), u `<main>` sada ide `<HappyHome />` |
| `src/components/home-happy/HappyHome.tsx` | Sve sekcije, redosled kao na originalu |
| `src/components/home-happy/data.ts` | Čitanje podataka (postojeći keširani upiti, isti revalidacioni tagovi) |
| `src/components/home-happy/HappyButton.tsx` | Varijanta dugmeta (postojeća `ui/Buttons.tsx` nisu menjana) |
| `src/components/home-happy/HappyProductCard.tsx` | Varijanta kartice proizvoda (`ListingCard` nije menjan) |
| `src/components/home-happy/HappyNewsletterForm.tsx` | Varijanta forme, ista server akcija `subscribe` |
| `src/components/home-happy/happy-home.css` | Stilovi, svi pod `.hh`; učitava se samo na početnoj |

Stare komponente početne (`components/home/*`) su ostale u projektu; `CtaBanner` i dalje koristi stranica kolekcije.

## Sekcije i izvor podataka

| # | Original | Cambio podaci |
|---|---|---|
| 1 | Hero baner (1440×384, mobilni 3:4) | Početna > Hero (slika, naslov, podnaslov, 2 dugmeta) |
| 2 | 4 kartice sa žutim natpisom (3:2, razmak 2px) | Početna > Kategorije > Kartice (3 kartice) |
| 3 | Žuta traka sa talasastom ivicom, ocena | Prosek ocena iz Početna > Recenzije + podnaslov recenzija |
| 4 | Red kvadratnih kategorija (8 kolona) | Kolekcije iz menija (slika + naziv) |
| 5 | Crna traka sa linkom | Promo traka (ako je uključena), inače "Tekst ispod" izdvojenih proizvoda |
| 6 | 2 velike kartice (3:2 + tekst) | Poslednja 2 objavljena blog članka |
| 7 | Mreža 4 proizvoda + dugme | Početna > Izdvojeni proizvodi; dugme iz CTA banera |
| 8 | Baner 3:1 + narandžasta traka | Početna > CTA baner |
| 9 | Mreža proizvoda + dugme | 1. kolekcija iz menija (Muške čarape) |
| 10 | Slika levo + crveni blok | 2. kolekcija iz menija (slika i tekst zaglavlja kolekcije) |
| 11 | 3 kartice | Početna > Uskoro (blog) |
| 12 | Mreža proizvoda + dugme | 3. kolekcija iz menija (Sport & aktivne) |
| 13 | Žuta traka sa zupcima + dugme | Početna > Recenzije (naslov, donje dugme) |
| 14 | Plavi newsletter | Početna > Newsletter |

## Izmena 21. 11. 2026: Cambio boje i nove fotografije

- Boje su vraćene na postojeće Cambio tokene (`--color-primary`, `--color-primary-dark`, `--color-yellow`,
  `--color-black`, `--color-success`, `--color-danger`, `--color-neutral-*`). `--hh-*` promenljive su samo
  nazivi uloga koji pokazuju na te tokene; tabela ispod pokazuje vrednosti sa originala radi poređenja.
- Fontovi su postojeći: Inter (naslovi) i Plus Jakarta Sans (tekst).
- `scripts/happy-home-images.ts` je u Media biblioteku kopije postavio 15 fotografija:
  6 proizvoda dobilo je novu glavnu sliku (stare slike su ostale u galeriji iza nje), a početna je
  povezana sa novim slikama za hero (računar i telefon), kartice kategorija, CTA baner i kartice "Uskoro".
- Posledice van početne: nove glavne slike proizvoda vide se i na stranicama proizvoda, kolekcija i u korpi;
  slike kartica "Uskoro" vide se i na /blog (umesto sivog uzorka). Kolekcija koristi svoju sliku CTA banera, pa se ne menja.

## Izmena 2: raspored iz Figme (fajl Cambio, stranica "v2", 227:1265)

Redosled sekcija je sada po Figma skeletu; izgled blokova je i dalje u Happy Socks stilu, sa Cambio bojama.

| Figma okvir | Sekcija | Podaci |
|---|---|---|
| Desktop 1 | hero 1440×461 | Početna > Hero |
| | 3 kartice 480×326, oznake ZA NJU / ZA NJEGA / SPORT | Početna > Kategorije ("Oznaka 2"), redosled Ženske, Muške, Sport |
| | traka sa ocenom, 237px | prosek ocena iz Recenzija |
| Desktop 2 | 4 proizvoda + CTA | Izdvojeni proizvodi |
| | slika 1440×385 | CTA baner (slika, naslov, tekst) |
| Desktop 3 | plava "CTA kolekcija" traka, 173px | 1. kolekcija iz menija (link na kolekciju) |
| | 4 proizvoda | proizvodi te kolekcije |
| | slika 1440×385 + CTA | 2. kolekcija iz menija |
| Desktop 4 | 4 proizvoda | proizvodi 2. kolekcije |
| | CTA za blog, 243px | najnoviji blog članak |
| | newsletter, 350px | Početna > Newsletter |

- Oznaka kartice (227:1276): Inter Black 46/50.23px, razmak slova -3.14px, padding 12/16.5px, `--color-yellow`, crni obod 1px, 35px od leve ivice; na užim karticama se srazmerno smanjuje (cqw).
- Dugme korpe na kartici proizvoda je žuto (`--color-yellow`), naziv proizvoda je 600, cena 700.
- `scripts/happy-home-labels.ts` je u CMS-u kopije promenio redosled kartica kategorija i "Oznaku 2" sport kartice u "Sport" (ova polja koristi samo početna).
- Iz prethodne verzije su uklonjeni: red kvadratnih kategorija, crna traka, 2 kartice bloga, slika levo/blok desno, kartice "Uskoro" i žuta traka recenzija.

## Izmena 3: navigacija, footer, 4 proizvoda

- **Navigacija na celom sajtu** (`components/layout/HeaderClient.tsx`, `Header.tsx`) u Happy Socks rasporedu:
  crna traka 40px (tekst iz Podešavanja prodavnice: prag besplatne dostave; dok nije unet, rok dostave i
  plaćanje pouzećem), ispod plutajuća traka zalepljena za vrh, 15px od ivica (20px na desktopu): logo, stavke
  sa talasastim podvlačenjem na hover, panel podmenija ispod trake, polje za pretragu 48px i kutija korpe 48×48
  (žuta na hover, žuti brojač). Mobilni: traka 48px sa logom, menijem, 3 brze veze i korpom; pretraga je u meniju.
  Boje su Cambio tokeni (`--color-neutral-100` umesto njihove #D9D9D9). `--header-h` je sada 78px / 68px.
- **Footer** ima nazubljenu gornju ivicu (`.edge-teeth` u globals.css, ista maska kao trake na početnoj).
- **Mreže proizvoda** na početnoj uvek imaju 4 proizvoda; kolekcija sa manje proizvoda dopunjuje se ostalim proizvodima iz kataloga.
- `ProductView.tsx`: sličice galerije se pomeraju samo unutar svog niza (ranije je `scrollIntoView` pri učitavanju pomerao celu stranu kad je niz bio ispod ivice ekrana).

## Izmena 4: slike kategorija, proizvodi po kategoriji

- Kartice kategorija koriste nove slike sa natpisom na samoj slici (ZA NJU / ZA NJEGA / SPORT),
  postavljene skriptom `scripts/happy-category-images.ts`; HTML oznaka preko slike je uklonjena.
  Alt tekst slike ponavlja natpis za čitače ekrana.
- Dopuna mreže do 4 proizvoda više ne meša polove: muška mreža dobija samo muške i unisex proizvode,
  ženska samo ženske i unisex. Ženska kolekcija ima 2 ženska proizvoda + 1 unisex ("Sport čarape"),
  pa ta mreža ima 3 proizvoda dok se u katalog ne doda još ženskih modela.
- `scripts/happy-women-products.ts` je u katalog kopije dodao 15 ženskih modela iz foldera fotografija
  (tip "zenske", veličina 37-41, cena 549 RSD, zaliha 25 po varijanti, boje prema fotografiji; sve se menja u adminu).
  Ženska mreža na početnoj sada ima 4 ženska proizvoda, a kolekcija Ženske čarape 17.
  "Ženske sport frotir čarape" imaju tag "sport", pa se vide i u kolekciji Sport & aktivne.

## Izmena 5: stranice kolekcija i proizvoda u Happy Socks rasporedu

Izmereno sa /gl/adults, /gl/adults/socks i /gl/product/P006397 (1440, 768, 390px).

**Kolekcije** (`app/(frontend)/kolekcije/[slug]/page.tsx`, `components/shop-happy/`):
- Hero: plavi blok (`--color-primary`) sa putanjom, naslovom (ime kolekcije, Inter 900 48/32px) i opisom;
  od 960px slika kolekcije zauzima desnu polovinu (kao /gl/adults). Navigacija lebdi preko bloka.
- Traka: Filter | Sortiraj | Prikaz (ikonice, na telefonu bez teksta za sort i prikaz) + linkovi ka kolekcijama desno
  (aktivna sa talasastim podvlačenjem); broj proizvoda ispod.
- Sortiranje: padajući meni, aktivna opcija žuta sa crnim obodom. Prikaz: "Podrazumevano" / "Samo slike" (6 kolona, bez detalja).
- Filter: levi panel 550px, siva podloga, talasasta desna ivica; Cena (klizač), Veličina, Kategorije, Dezen, Boja;
  "Očisti sve filtere" i "Prikaži N proizvoda". Logika i parametri u adresi su isti kao ranije (`listing-shared.ts`).
- Mreža: iste kartice kao na početnoj; promo kartica preko 2 kolone posle prvog reda (CTA baner sa početne);
  "Prikazano X od Y" + "Učitaj još proizvoda" (`?strana=n` sada prikazuje prvih n×16).
- Česta pitanja: prva 4 pitanja sa CMS stranice "Česta pitanja"; ispod newsletter kao na početnoj.

**Proizvod** (`app/(frontend)/proizvodi/[slug]/page.tsx`, `components/shop-happy/HappyProductView.tsx`):
- Desktop: galerija 60% (slike jedna ispod druge, vertikalne tačkice levo), siva kolona 40% (padding-top 100px):
  putanja (Svi proizvodi / kolekcija po tipu), naziv 20/28, cena (popust crveno + precrtano + oznaka), "Na stanju",
  boje (krugovi 32px), izbor veličine (padajući meni 40px), "Dodaj u korpu" (žuto, 40px), harmonika
  (Opis proizvoda otvoren, Materijal, Nega, Dostava i povrat) i talasasta donja ivica.
- Telefon: galerija sa prevlačenjem (390×516) i tačkicama ispod, pa siva kolona.
- Logika varijanti, `?varijanta=` u adresi i korpe je ista kao u ProductView; veličina se bira izričito
  (poruka "Izaberite veličinu." ako nije izabrana), osim kad proizvod ima samo jednu veličinu.
- Ispod: "Možda će ti se svideti" (4 slična proizvoda, isti tip) i newsletter.

Postojeće komponente (`CollectionCatalog`, `CatalogToolbar`, `CollectionHero`, `ProductView`, `ListingCard`) nisu menjane;
stranice sada koriste nove varijante. Nije preuzeto: "Size guide" (nema sadržaja u CMS-u) i oznake kampanja.

Ispravljeno: na /o-nama je paralaksa hero slike pri učitavanju širila stranu na 1440px (horizontalni skrol,
postojalo i pre). Hero sekcija bloka "pageHero" (`RenderBlocks.tsx`) sada ima `overflow-hidden`.

Stranica proizvoda je poravnata merenjem sa originalom (1440 i 390px): galerija 864×860 (slike 864×900) i
na telefonu 390×429 od y=127; siva kolona: naziv y=208, cena 236, oznake 264, red boja 316 (44px, na originalu
"Size guide"), izbor veličine 360, dugme 409, harmonika 485, talasasta ivica 885.

## Izmena 6: ostale stranice u Happy Socks rasporedu

Uzori: /gl/about-us, /gl/faq, /gl/faq/company-contacts, /gl/faq/legal-privacy, /gl/happynews,
/gl/happynews/always-walk-with-pride, /gl/search, /gl/checkout/cart i 404 (1440 i 390px).

- **CMS stranice** (`app/(frontend)/[slug]/page.tsx`, `components/pages-happy/HappyBlocks.tsx`):
  - O nama: hero sa velikim naslovom verzalom (810/532px), priče kao redovi slika–tekst naizmenično
    (tekst 280px od vrha, kao na originalu), dodatne slike priče u traci sa razmakom 2px, statistika kao
    žuta traka sa zupcima (brojke, tekst, dugme).
  - Pomoć (Česta pitanja, Dostava, Kontakt, Uslovi korišćenja, Politika privatnosti): žuta traka
    "Kako možemo da pomognemo?" (64/48px), levo meni stranica pomoći (na telefonu traka-pilula), desno
    harmonika (Česta pitanja), kontakt podaci kao redovi + postojeća kontakt forma, ili pravni tekst.
- **Blog**: žuta traka, članci u redovima slika–tekst sa dugmetom "Pročitaj članak", kartice "Uskoro u prodaji"
  (`HappySoonCard`, ista prijava "Obavesti me" kao ranije); **članak**: slika preko cele širine, naslov verzalom,
  centriran tekst, "Još sa bloga".
- **Pretraga**: polje za pretragu i isti katalog kao kolekcije (`HappyCatalog` sa `basePath="/pretraga"`).
- **404**: naslov levo, tekst, podvučen link, izdvojeni proizvodi.
- **Korpa, poručivanje, potvrda**: koraci "Korpa / Podaci / Potvrda" (`CheckoutSteps`) iznad postojećeg sadržaja;
  korpa i forma za poručivanje su nepromenjene.
- Svuda ispod sadržaja je newsletter kao na početnoj (osim korpe, poručivanja i 404).

Stari `RenderBlocks`, `SoonCard`, `ArticleCard`, `CatalogToolbar` su ostali u projektu, ali ih stranice više ne koriste.

## Izmena 7: HS dugmad svuda

- `HappyButton` sada može biti link ili `<button>` (submit, disabled), sa tonovima `yellow`, `blue`, opcijom `block` (pun red) i klasom `hh-btn--outline` (belo sa crnim okvirom). Stilovi dugmeta su globalni (`layout.tsx` uvozi `happy-home.css`).
- Stara pill dugmad zamenjena: korpa (Poruči odmah, Nastavi kupovinu, prazna korpa, kupon "Primeni"), poručivanje (Poruči · iznos, prazno stanje), kontakt forma (Pošalji poruku), potvrda porudžbine (Nastavi kupovinu, telefon), footer newsletter (polje i dugme Prijavi se). Brojač količine u korpi je pravougaoni.
- Ponašanje je isto: zatvaranje korpe na klik, `aria-disabled`, `disabled` dok se šalje i tekstovi za slanje.

- Polja formi u HS stilu (uzor: polje na happysocks.com/gl/login): 44px, 2px crni okvir, bez zaobljenja, padding 12px, 14px (16px na telefonu zbog iOS zumiranja), placeholder #757575. Primenjeno u kontakt formi i poručivanju; checkbox/radio su crni i kvadratni, opcija plaćanja i greška imaju 2px okvir, pregled porudžbine je ravan sivi panel. Linkovi u poručivanju i naslovi u korpi su crni. Kartice na potvrdi porudžbine i panel "Obavesti me" su bez zaobljenja.

## Izmena 8: korpa, poručivanje i pretraga kao na originalu

Uzori (snimljeni sa proizvodom u korpi, 1440 i 390px): /gl/checkout/cart, /gl/checkout/address i predlozi pretrage u navbaru.

- **Nema bočne korpe** (kao na originalu): ikona korpe vodi na `/korpa`, a "Dodaj u korpu" samo uvećava broj u navbaru.
  `CartDrawer` i `CartContents` su ostali u projektu, ali se više ne otvaraju.
- **Korpa** (`components/shop-happy/HappyCart.tsx`, `happy-checkout.css`): kolona 690px, X gore desno, koraci,
  stavke (slika 80x88, naziv i varijanta 14px, jedinična cena 12px siva, količina 120x28 sa okvirom 1px #919191, kanta),
  siva napomena (rok dostave, pouzeće), kupon (polje 48px + žuto "Primeni" 120x48) i zbir desno, traka do besplatne
  dostave (prikazuje se kad je u Podešavanjima unet prag), "Dopuni porudžbinu" sa izdvojenim proizvodima, i siva traka
  pri dnu ekrana sa zupcima, ukupnim iznosom i zelenim dugmetom "Nastavi na poručivanje".
- **Poručivanje** (`components/shop-happy/HappyCheckoutForm.tsx`): zaglavlje samo sa logom, X nazad u korpu, koraci,
  napomena, polja 44px sa okvirom 1px #919191 i natpisima 12px u mreži od 4 kolone (država, ime | prezime, adresa,
  drugi red adrese, poštanski broj | grad), kontakt (telefon, email, napomena), saglasnost, "Način dostave" i "Način
  plaćanja" sa linijama i radio krugom 25px, i siva traka pri dnu sa ukupnim iznosom i dugmetom "Poruči".
  Logika slanja je ista kao u `CheckoutForm` (isti server action, iste provere); ime i prezime se šalju zajedno kao `name`.
- **Pretraga u navbaru**: dok se kuca, ispod polja se otvara lista predloga (zelena traka "Prikaži sve rezultate" 40px,
  redovi 45px sa sličicom 40px). Radi i u mobilnom meniju; strelice, Enter i Escape rade. Podaci su iz postojećeg
  kataloga (`getAllListingProducts`), bez novih API ruta.
- Hover kartice proizvoda: original na hover ne menja sliku (samo se pojavljuje dugme korpe, što već postoji), pa nije menjano.
- Naslov kontakt forme je u HS stilu (`hh-h5`).

## Izmena 9: hover efekti, plutajući brzi linkovi, strelice i korpa kao sloj

Uzori: :hover pravila izvučena iz stilova originala, plutajuće pilule (1440 i 390px), korpa otvorena klikom.

- **Hover kao na originalu** (`happy-home.css`, `globals.css`): krugovi boja dobijaju prsten (2px belo + 1px sivo),
  u filteru se krug blago uveća (1.2) i okvir dugmeta postane crn, polje veličine na stranici proizvoda dobija crn
  okvir, dugmad količine u korpi sivu pozadinu, linkovi u padajućem meniju samo posive (ranije plava pozadina).
  Slike kategorija na početnoj više se ne uvećavaju na hover (original nema taj efekat).
- **Plutajući brzi linkovi** (`components/layout/QuickLinks.tsx`, podaci `getQuickLinks` u `home-happy/data.ts`):
  dole desno, 16px od ivica; okruglo sivo dugme 48px otvara/zatvara bele pilule (48px, radijus 48, sličica 36px,
  tekst 14.4px/500) sa X 28px iznad. Pojavljuju se posle 2.5s; X ih skriva do kraja posete. Na telefonu su u jednom
  vodoravnom redu. Linkovi: kolekcije iz menija (sličica prvog proizvoda iz kolekcije) + "Sve čarape".
  Ne prikazuju se na korpi i poručivanju.
- **"Dopuni porudžbinu"**: kartice 197px (telefon 160px), do 8 proizvoda, ispod dva crna kruga 40px sa strelicama
  (razmak 64px); strelica na kraju liste je onemogućena.
- **Korpa kao sloj** (`app/(frontend)/@modal/(.)korpa`, `CartLayer.tsx`, `CartView.tsx`): klik na korpu otvara je preko
  trenutne stranice (adresa /korpa, navigacija ostaje iznad, stranica iza se ne skroluje, bez animacije kao na
  originalu). X ili Escape vraćaju na prethodnu stranicu na isto mesto. Direktno otvaranje ili osvežavanje /korpa
  prikazuje običnu stranicu. `@modal/[...catchAll]` zatvara sloj pri prelasku na drugu stranicu (npr. poručivanje).

## Izmena 10: destinacija dostave, mreže i newsletter (meni i desktop)

Uzor: dno mobilnog menija originala (siva ploča "Shipping destination" + "Follow Happy Socks", pa newsletter sa talasastom ivicom).

- `components/layout/SiteExtras.tsx`: siva ploča (#d9d9d9) sa "Destinacija dostave" (zastava Srbije, samo Srbija, bez
  dugmeta za promenu) i "Pratite Cambio" (Facebook, Instagram, TikTok, ikone 24px, polje 48px), pa newsletter u Cambio
  plavoj sa talasastom gornjom ivicom (ista server akcija `subscribe`). Od 600px dve kolone.
- Mobilni meni: ovaj deo je na dnu menija (umesto ranijeg reda sa mrežama); donja talasasta ivica menija je plava.
- Samo u mobilnom meniju (na stranicama i desktopu ga nema, jer stranice već imaju newsletter; newsletter u podnožju je vraćen).
- **Placeholder**: `components/layout/social-links.ts`. Facebook nema polje u CMS-u; Instagram i TikTok polja postoje u
  Podešavanjima prodavnice ali su prazna. Dok se ne unesu, linkovi vode na početne stranice mreža.

## Izmena 11: sitne korekcije

- O nama: žuta traka sa statistikom šira (tekst do 760px, brojke do 1240px, brojke 56px na desktopu) i sa više razmaka
  (naslov–tekst 24px, tekst–brojke 48px, brojke–poziv 32px); u redovima priče 28px između naslova i teksta.
- Kolekcije i pretraga: "N proizvoda" poravnat sa ikonicom "Filter" (16px telefon / 24px desktop).

## Izmena 12: filter "Dužina"

- U panelu filtera (posle cene) grupa "Dužina" sa pločicama kao "Length" na originalu: ikona noge sa crnom čarapom
  do određene visine i natpis; opcije 3/4, Nazuvice, Regularne, Sport (4 kolone). Izbor ide u adresu kao `duzina=`,
  broj rezultata se računa uživo; dužine bez proizvoda su prikazane ali onemogućene.
- **Podaci**: CMS nema polje za dužinu (nova polja se ne dodaju), pa `sockLength()` u `lib/catalog/listing-shared.ts`
  izvodi dužinu iz naziva/tagova/tipa: nazuvice/stopalice -> Nazuvice, 3/4 ili dokolenice -> 3/4, sport -> Sport,
  ostalo -> Regularne. Sada: 4 proizvoda Sport, 17 Regularne, 0 za 3/4 i Nazuvice.

## Izmena 13: podebljan meni i recka ivica

- Stavke navigacije (desktop traka i padajući meni kategorija) i mobilnog menija (stavke i podstavke) su semi bold (600).
- U mobilnom meniju ispod poslednje stavke (Kontakt) je recka ivica ka sivoj ploči, ista kao iznad newslettera.

## Izmena 14: statični pregled za Netlify (out folder)

- `out/` je statična kopija sajta za Netlify Drop (https://app.netlify.com/drop): prevuci ceo folder.
- Pravi se iz build-a sa `NEXT_PUBLIC_STATIC_PREVIEW=1` (samo tada važi sledeće; normalan sajt je isti):
  slike bez Next optimizacije (`next.config.ts`), korpa računa cene iz `/preview-cart.json`
  (`components/cart/static-pricing.ts`), forme za slanje su isključene uz poruku (`components/layout/PreviewGuard.tsx`),
  pretraga radi u pregledaču (`components/shop-happy/StaticSearch.tsx`).
- Ponovni izvoz: `NEXT_PUBLIC_STATIC_PREVIEW=1 npm run build`, `npm run start -- -p 3100`, pa skripta za izvoz
  (obilazi sitemap + korpa/poručivanje/pretraga/404, čuva HTML bez izmena, slike koje se koriste, `_next/static`,
  `public`, cene varijanti i `robots.txt` sa zabranom indeksiranja). Posle toga ponovo običan `npm run build`.
- Ograničenja: nema /admin, porudžbine/newsletter/kontakt se ne šalju, kuponi ne rade, klik na link radi pun
  prelaz stranice (nema servera za RSC), meta adrese (canonical/og) pokazuju na localhost.

## Izmena 15: desktop meni i automatsko popunjavanje emaila

- Padajući meni kategorija na desktopu je širok 640px (kao na originalu) i ispod linkova ima isti donji deo kao
  mobilni meni: siva ploča (Destinacija dostave: Srbija, Pratite Cambio) i plavi newsletter. Dok se kuca email,
  panel ostaje otvoren i kada miš izađe.
- Email polja: kada pregledač sam popuni adresu, nema više svetloplave pozadine; polje ostaje kao pre unosa
  (globalno pravilo za `:-webkit-autofill` u `globals.css`).

## Izmena 16: stranica proizvoda (opis, ocena, zaključana desna kolona)

- Desktop: slike su jedna ispod druge u toku stranice, a desna (siva) kolona stoji (sticky) dok se slike skroluju;
  kada se galerija završi, ceo deo nastavlja dalje. Tačkice levo prate sredinu ekrana i aktivnu sliku.
- Opis proizvoda je uvek otvoren (tekst, oznake sa ikonom, šifra); Nega i Dostava i povrat se otvaraju klikom.
  Oznake su samo iz postojećih tagova proizvoda (termo, frotir, sport), bez izmišljenih osobina.
- Ispod harmonike je ocena kupaca (broj, zvezdice, "Na osnovu N ocena") iz polja rating/ratingCount u CMS-u.
  Raspodela po zvezdicama i pojedinačne recenzije ne postoje u podacima, pa se ne prikazuju.

## Izmena 17: recenzije, semi bold i desna kolona proizvoda po meri originala

- Semi bold (600): naziv, cena i dostupnost na karticama proizvoda i na stranici proizvoda.
- Desna kolona proizvoda (izmereno na originalu, /gl/product/P006827): putanja, naziv, cena, oznake, red sa
  ocenom (zvezdice 85x17, ocena 13px bold, broj), red od 44px, blok za kupovinu (109px), boje kao kartice sa slikom
  varijante (64px, ime 14px, aktivna sa talasastom linijom), opis (tekst, oznake sa ikonom 22px, šifra).
  Skrolovanje kao na originalu: proizvod zauzima visinu ekrana ispod crne trake; galerija levo i siva kolona desno
  su odvojene oblasti sa sopstvenim skrolovanjem (točkić iznad slika menja slike, iznad desne kolone spušta samo nju),
  a kada oblast stigne do kraja, točkić nastavlja da pomera stranicu (`data-lenis-prevent` + prosleđivanje točkića).
- **Recenzije (nova kolekcija u CMS-u kopije, uz odobrenje vlasnika)**: `src/collections/Reviews.ts`
  (proizvod, ime, ocena 1-5, tekst, odobreno), migracija `src/migrations/20261125_182016_reviews.ts`.
  Kupac šalje recenziju sa stranice proizvoda ("Napiši recenziju": ocena zvezdicama, ime, tekst; honeypot protiv botova),
  ona se čuva kao neodobrena i prikazuje se tek kada se u adminu (Prodaja > Recenzije) uključi "Odobreno".
  Prikaz kao na originalu: prosek, zvezdice, "Na osnovu N ocena", raspodela 5..1, "Recenzije (N)" i lista (inicijali,
  ime, vreme, zvezdice, tekst). Dok proizvod nema odobrenih recenzija, prikazuje se postojeća ocena iz CMS-a
  (polja rating/ratingCount), bez raspodele. Odobravanje/brisanje osvežava stranicu proizvoda.
- Na produkciji pre build-a treba pokrenuti `npm run migrate` (ili `npm run ci`), da se napravi tabela `reviews`.

## Izmena 18: Nova godina (kolekcija, navigacija, početna)

- **Kolekcija "Nova godina"** (`/kolekcije/nova-godina`, napravljena skriptom `scripts/happy-nova-godina.ts`, samo sadržaj):
  automatska, pravilo "tag nova-godina ILI tag termo" (sada 4 termo čarape). Proizvod se dodaje tagom `nova-godina` u adminu.
- **Navigacija** (sadržaj u CMS-u): Početna | Nova godina | Odrasli (ranije "Kategorije", isti padajući meni) | O Nama | Kontakt.
- **Mobilni bar kao na originalu**: logo, ikonica menija sa lupom (otvara isti meni sa pretragom), linkovi kolekcija
  ("Nova godina", "Odrasli", iz stavki menija koje vode na /kolekcije), korpa.
- **Početna** (`components/home-happy/NovaGodina.tsx`, `NyRotator.tsx`, slike u `public/nova-godina`):
  hero sa dve slike i natpisom ispod (desna se menja na 4 sekunde, staje na hover/fokus, dugme za pauzu, bez smene
  uz "smanji pokrete"); posle trake sa ocenom: slika + obojeni panel sa naslovom, tekstom i dugmetom
  "Pogledaj kolekciju" (talasasta donja ivica) i "Pokloni za Novu godinu" sa tri kartice (slika + naslov + tekst).
  (Zamenjeno u Izmeni 19: sve se sada uređuje u CMS-u.)

## Izmena 19: CMS prilagođen novom dizajnu i nove slike

Klijent sve stavke novog dizajna menja sam u adminu (`/admin`). Migracija `20261128_075803_cms_happy_design` samo dodaje
kolone i tabele. Slike iz `G:\WEB\cambio\ng` su smanjene u webp i otpremljene u Media (`ng-*.webp`), polja su popunjena
skriptom `scripts/happy-cms-content.ts` (jednokratno, ponovno pokretanje koristi već otpremljene slike).

| Šta na sajtu | Gde u adminu |
| --- | --- |
| Velika slika na vrhu (desktop / telefon), link, tekst preko slike | Početna stranica > Hero: `Slika (računar)`, `Slika (telefon, uspravna)`, `Link cele slike`, `Prikaži naslov i podnaslov preko slike` (isključeno: natpis je deo slike, slika se prikazuje cela) |
| 4 kategorije (Za nju, Za njega, Sport, Poklon set) | Početna > Kategorije > Kartice |
| Dve slike (leva + desne koje se smenjuju) | Početna > "Dve slike": leva slika/naslov/tekst/link; desno slajdovi, `Smena na svakih (sekundi)` (sada 5), naslov/tekst/link |
| "Pokloni za Novu godinu" (3 kartice) | Početna > "Kartice poklona": naslov, kartice (slika, naslov, tekst, link) |
| Slika + obojeni panel + dugme | Početna > "Traka sa panelom": slika, naslov, tekst, dugme, `Link dugmeta`, `Boja panela` (heks, sada #004f26, zelena sa zida kamina) |
| Velika slika posle izdvojenih | Početna > "Velika slika (posle izdvojenih)" |
| Velika slika pred ženskom kolekcijom | Kolekcije > Ženske čarape > Slika |
| Crna traka na vrhu, tekst newslettera u meniju | Zaglavlje (meni): `Tekst crne trake (vrh stranice)` (prazno = automatski), `Newsletter u meniju: tekst` i `: napomena` |
| Facebook / Instagram / TikTok | Podešavanja prodavnice (prazno = početna strana mreže) |
| Oznake u opisu proizvoda | Proizvod > `Oznake u opisu (sa ikonom)` (prazno = iz tagova termo / frotir / sport) |

Svaka nova sekcija ima prekidač `Prikaži sekciju` i ne prikazuje se bez slike. "nova godina kolekcija.png" iz foldera nije upotrebljena.

## Izmena 20: tekst ispod slika, mere kao na originalu, plutajući meni

Izmereno na www.happysocks.com/gl/ (28.11.2026, 1440 i 390 px). Tekst više nikad ne ide preko slike:
- **Hero**: slika 1440x384 (telefon 390x520), ispod traka u boji (CMS `Boja trake ispod slike`, sada crna) sa
  podnaslovom centriranim, padding 32/24/40 (telefon 32/16/40), visina 124 px kao na originalu. Naslov je h1 samo za
  čitače ekrana. `Prikaži traku sa tekstom ispod slike` isključuje traku.
- **Velika slika** (posle izdvojenih i pred ženskom kolekcijom, i baner na stranicama): 1440x480 (telefon 390x520),
  ispod traka u boji (CMS `Boja trake ispod slike`, sada Cambio plava; kod kolekcije uvek plava) sa naslovom, tekstom
  levo i belim dugmetom, kao Hello Kitty blok na originalu.
- **Traka sa panelom**: slika 720x591 + panel 720x591, sadržaj pri dnu, naslov 32/36, talasasta ivica gore i dole
  (telefon: slika 390x293, panel 28/16/40), kao Advent blok na originalu.
- **Plutajući meni** dole desno je zatvoren dok kupac ne klikne na dugme (ranije se sam otvarao posle 2,5 s).
- Migracija `20261128_084234_band_colors` dodaje dve kolone boje; skripta `scripts/happy-bands.ts` je uključila traku.

### Dimenzije slika za pripremu (2x za oštar prikaz)

| Mesto | Desktop slika | Telefon | Prikaz na sajtu |
| --- | --- | --- | --- |
| Hero, Slika (računar) | 2880 x 768 (15:4) | | 1440 x 384 |
| Hero, Slika (telefon) | | 1170 x 1560 (3:4) | 390 x 520 |
| Kategorije (4 kartice) | 1080 x 720 (3:2) | ista slika | 355 x 236 / 193 x 128 |
| Dve slike (leva i svaki desni slajd) | 1440 x 960 (3:2) | ista slika | 718 x 479 / 390 x 260 |
| Kartice poklona (3) | 960 x 640 (3:2) | ista slika | 477 x 318 / 390 x 260 |
| Traka sa panelom, slika | 1440 x 1180 (~6:5) | ista slika, seče se na 4:3 | 720 x 591 / 390 x 293 |
| Velika slika (posle izdvojenih), slika kolekcije | 2880 x 960 (3:1) | ista slika, seče se na 3:4 | 1440 x 480 / 390 x 520 |

Gde je "ista slika", važan sadržaj treba da bude u sredini (ili se fokus podesi u Media), jer se na telefonu seče.

## Izmena 21: tekstovi, SEO, lektura i slike kolekcija

- **Naslov sajta**: "Cambio | Muške, ženske i sportske čarape" (ranije "Čarape iz Novog Pazara od 1995."), opis sa
  dostavom i plaćanjem pouzećem (`app/(frontend)/layout.tsx`). h1 početne je "Muške, ženske i sportske čarape".
- **Slike zaglavlja kolekcija**: Muške čarape (karo dezen), Nova godina (čarape pod jelkom), Sport i aktivne (tenis),
  sa opisnim imenima fajlova i alt tekstom.
- **SEO**: svaka kolekcija, stranica i proizvod ima ručno napisan SEO naslov i opis (do ~160 znakova) u CMS-u
  (`scripts/happy-copy-seo.ts`). Blog: "Blog: saveti za nošenje i negu čarapa".
- **Ton**: marketinški tekstovi se obraćaju sa "ti" (kao original), a uslužne i pravne stranice sa "vi". Velika slova
  samo na početku rečenice i u imenima.
- **Rok dostave je 2 do 5 radnih dana** svuda (Podešavanja prodavnice, Dostava, Česta pitanja, SEO opisi, e-mail
  potvrde porudžbine). Skripta `scripts/happy-delivery-days.ts` pronalazi stari rok ako se negde vrati.
- **Lektura** (`scripts/happy-proofread.ts`, 63 izmene): "parova" umesto "pari", "elastan" umesto "elastin",
  "prediva", "praznicima", "e-mail" umesto "email", "40 °C", crta umesto crtice, nazivi "Sportske čarape" i
  "Sport i aktivne" umesto "Sport čarape" i "Sport & aktivne", tačke na kraju rečenica. Natpisi u kodu
  ("Pretraži čarape", "Proizvodi", "Dostava", "E-mail adresa") su usklađeni.
- `scripts/happy-text-dump.ts` ispisuje sve tekstove iz CMS-a radi buduće lekture.

## Specifikacija i tokeni

| Svojstvo | Happy Socks | Naš token | Razlika |
|---|---|---|---|
| Font naslova | HappyFont 900 (licenciran) | `--font-display` (Inter 900) | širina reda 345.3px naspram 344.3px na 32px |
| Font teksta | HappyFont 400/700 | `--font-body` (Plus Jakarta Sans) | ~7% uži; `letter-spacing: 0.033em` izjednačava širinu |
| Naslov sekcije | 900 24/30 (mobilni), 32/36.16 (≥960px) | `--hh-h5` | isto |
| Tekst | 400 16/26.08 | `--hh-body1` | isto |
| Opis kartice | 400 14/normal | `--hh-body2` (14/17) | isto |
| Dugme | 400 14/23.94, 48px, padding 12/16, gap 7, radijus 2px | `--hh-btn`, `--hh-radius` (novi) | radijus 2px ne postoji u `--radius-*` |
| Tekst boja | rgba(0,0,0,.95) | `--hh-ink` (≈ `--color-black` #0f0f0f) | ≤ 2/255 |
| Crna traka | #000000 | `--color-neutral-1000` | 0 |
| Bela | #ffffff | `--color-white` | 0 |
| Žuta (scallop) | #FDDB35 | `--hh-yellow` (novi) | `--color-yellow` je #FFDE00 |
| Žuta (teeth) | #FAE800 | `--hh-yellow-2` (novi) | |
| Narandžasta | #FF410D | `--hh-orange` (novi) | |
| Crvena | #F1350F | `--hh-red` (novi) | |
| Tamnocrvena | #B52623 | `--hh-red-dark` (novi) | `--color-danger` je #C62828 |
| Plava | #0066EE | `--hh-blue` (novi) | `--color-primary` je #0462CD |
| Zelena | #00B852 | `--hh-green` (novi) | `--color-success` je #12805C |
| Linije mreže | #E4E4E4 | `--hh-line` (novi) | `--color-neutral-200` je #F3F3F3 |
| Hover dugmeta | #C1C1C1, 0.2s ease-in-out | `--hh-hover` (novi) | |
| Prelom | 960px | `@media (min-width: 960px)` | postojeći je 1024px (`lg`) |
| Razmaci | promo mreža 2px, mreža proizvoda 1px, tekst traka 32/24/40 (mobilni 32/16/40), kartica 28/48/28/24 (mobilni 20/16/16) | lokalno u `.hh-*` | isto |
| Ivice | scallop: radial-gradient 11.89px / 32px; teeth: 5.12px / 16px; margin-top -12px | `--hh-scallop`, `--hh-teeth` | isto |
| Kartica proizvoda | slika 4:5 sa 2px, krugovi 24px (obod #949494), chip popusta 10/12 padding 6/8, dugme korpe 40px (na desktopu vidljivo na hover) | `.hh-pcard` | isto |

## Podaci koji nedostaju (placeholderi, bez novih CMS polja)

- **Početna > Uskoro > Kartice > Slika**: popunjeno novim fotografijama; placeholder se prikazuje samo ako slika nedostaje.
- **Kolekcije u meniju**: original ima 8 kvadratnih kategorija, mi imamo 3 kolekcije sa `showInMenu`; red ima mesta za 8 (ostatak je prazan dok se ne dodaju kolekcije).
- **Kategorije**: original ima 4 kartice, CMS ih ima 3 (desktop 3 kolone; na telefonu treća ide preko cele širine).
- **Promo traka** je isključena u adminu, pa crna traka prikazuje tekst ispod izdvojenih proizvoda.
- Na originalu kartice proizvoda imaju oznake kampanje ("Black Friday", "Special Edition") i dodatne oznake; ti podaci ne postoje u našem katalogu i nisu prikazani.
- Recenzije više nisu prikazane kao kartice (original ih nema); koriste se za prosečnu ocenu i žutu traku.
