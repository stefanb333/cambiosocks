# Unos proizvoda: uputstvo za Codex

Web prodavnica Cambio Socks (https://cambiosocks.com). Next.js 16 + Payload CMS 3.90, Postgres i
S3 na Supabase-u, Netlify (push na `main` sam pravi deploy). Sa vlasnikom se piše na srpskom
(latinica). Repo: `C:\Users\stefa\OneDrive\Desktop\claude\sessions\cambio-socks-web-deploy`.

## Pravila (obavezna)

1. `G:\WEB\cambio-socks-web\.env.netlify.local` je **produkciona** baza. Ne ispisivati sadržaj tog
   fajla i ne komitovati ga. (`.env` u repou pokazuje na lokalnu bazu.)
2. Svaka skripta prvo radi **pregled** (bez `APPLY`), pokaže vlasniku šta će napraviti ili
   promeniti, i tek posle njegove potvrde ide sa `APPLY=1`.
3. Ništa se ne briše. Proizvod koji se sklanja dobija `status: 'archived'`.
4. Vlasnik i klijent menjaju proizvode i u CMS-u. Uvek prvo pročitati trenutno stanje; ne gaziti
   ručne izmene i ne pokretati stare skripte iz `scripts/` (jednokratne su).
5. `scripts/replace-catalog.ts` i `npm run seed` **brišu proizvode**. Nikada ih ne pokretati.
6. Ne izmišljati cenu, veličine, boje, sastav ni osobine. Ako nije dato, pitati.
7. Pre izmene postojećih proizvoda snimiti kopiju u `.data/backups/` (primer u
   `scripts/catalog-slike-sport.ts`).
8. Podaci o proizvodima ne traže commit ni deploy. Commit i push samo kad vlasnik to traži.

## Komande (PowerShell, iz foldera repoa)

Spisak svih proizvoda (samo čitanje):

```powershell
node --env-file=G:/WEB/cambio-socks-web/.env.netlify.local node_modules/payload/bin.js run scripts/catalog-list.ts
```

Skripta za unos, pregled pa primena:

```powershell
node --env-file=G:/WEB/cambio-socks-web/.env.netlify.local node_modules/payload/bin.js run scripts/novi-proizvodi.ts
```

```powershell
$env:APPLY='1'; node --env-file=G:/WEB/cambio-socks-web/.env.netlify.local node_modules/payload/bin.js run scripts/novi-proizvodi.ts; Remove-Item Env:APPLY
```

Posle primene obavezno osvežiti keš sajta (očekuje se `200 {"revalidated":true...}`):

```powershell
$env:NEXT_PUBLIC_SERVER_URL='https://cambiosocks.com'; node --dns-result-order=ipv4first --env-file=G:/WEB/cambio-socks-web/.env.netlify.local scripts/revalidate.mjs; Remove-Item Env:NEXT_PUBLIC_SERVER_URL
```

## Kako napisati skriptu za unos

Uzor je `scripts/catalog-slike-sport.ts`, deo "5. Novi proizvodi". Iz njega preuzeti:

- `richText(...)` za polje `description`;
- `media(file, alt)`: otprema slike i **proverava da je stigla u S3** (putanju foldera u funkciji
  promeniti na `scripts/assets/novi-proizvodi`);
- `context: { disableRevalidate: true }` na svim upisima;
- proveru po `slug`-u, da ponovno pokretanje ne napravi duplikat;
- pravljenje proizvoda pa varijanti (bez bar jedne varijante proizvod se ne vidi kao dostupan).

### Polja proizvoda

| Polje | Vrednost |
| --- | --- |
| `title` | Bez "12 pari". "Ženske" samo na izraženo ženskim modelima (mašne, srca, leopard, cveće) |
| `slug` | latinica bez kvačica, paketi se završavaju na `-12-pari` |
| `status` | `active` (ili `draft` dok vlasnik ne odobri) |
| `shortDescription` | jedna rečenica, do 240 znakova |
| `description` | dva pasusa: kratak veseo uvod, pa šta je u pakovanju i boje |
| `features` | najviše 6, npr. "U pakovanju je 12 pari iste veličine", "Boje: ..." |
| `material` | muške i ženske duge i 3/4: `80% pamuk, 17% poliamid, 3% lastik`. Za nazuvice, sportske i medicinske pitati |
| `care` | ostaviti prazno (koristi se opšte uputstvo prodavnice) |
| `gallery` | `[{ image: mediaId }]`, prva slika je glavna |
| `productType` | `muske`, `zenske`, `sport`, `decije`, `donji-ves` |
| `brand` | `Cambio` |
| `tags` | npr. `['zenske', 'srca', 'paket', '12-pari']` |
| `category` | `odrasli`, `paketi`, `extra-tanke`, `deca` |
| `pattern` | `zivotinje`, `graficki`, `hrana-i-pica`, `tacke-i-pruge`, `jednobojni`, `priroda`, `sport-i-vozila` |
| `defaultPrice` | RSD, daje vlasnik |
| `options` | `{ name: 'Veličina', kind: 'size', values: [...] }`, po potrebi `{ name: 'Boja', kind: 'color', values: [{ value, swatch: '#RRGGBB' }] }` |
| `seo` | `title` = naziv; `description` = kratak opis + "Pakovanje od 12 pari. Dostava za 2 do 5 radnih dana." |

### Varijante (kolekcija `variants`)

`product`, `option1` (veličina), `option2` (boja, ako postoji), `price`, `stock: 100`,
`trackInventory: true`, `allowBackorder: false`, `position` od 0.
SKU: `CAM-NP-<broj>-<veličina bez crtice>` (sa bojom: `CAM-NP-<broj>-<BOJA>-<veličina>`).
Broj je sledeći posle poslednjeg koji ispiše `catalog-list.ts` (trenutno je poslednji 52).

### Dosadašnje veličine i cene (orijentir, cenu potvrditi)

- Ženski paketi sa dezenom: samo `37-41`, uglavnom 1799 (neki 1599).
- Muški paketi: `37-41`, `41-45`, `47-50`, 1799.
- Termo paketi: 2699.
- Sportske i nazuvice: `37-41`, `41-45`, `47-50`, 1399 do 1799.

## Gde se proizvod pojavljuje

- **Muške / Ženske čarape**: automatski po `productType`.
- **Sportske čarape**: ručna kolekcija `sport-i-aktivne` (ID 4). Postaviti `productType: 'sport'` i
  dodati ID u `products` te kolekcije.
- **Nova godina** (ID 5) i **Poklon set** (ID 6): proveriti u CMS-u kako se pune pre dodavanja.
- **Termo**: reč "termo" u nazivu ili tagovima daje oznaku "Termo" i stavlja model na početak
  muške i ženske strane. `cardTag` menja natpis, `hideCardTag` ga sakriva.
- **Medicinske**: reč "medicinske" u nazivu ili tagovima daje crveni krst i prikaz na muškoj i
  ženskoj strani.
- **Isti muški model u drugim bojama**: isti `colorGroup` (npr. `muske-jednobojne-12`) i `colorLabel`.
- Filter dužine se izvodi iz naziva i tagova: "nazuvice" = nazuvice, tag `3-4` = 3/4.

## Bez skripte

Admin panel https://cambiosocks.com/admin: Prodavnica > Proizvodi (vidi `docs/UPUTSTVO.md`), ima i
uvoz CSV-a u Shopify formatu sa proverom pre uvoza. Prijavu radi vlasnik.

## Provera posle unosa

1. `catalog-list.ts` pokazuje nove proizvode sa cenom i veličinama.
2. Stranica `https://cambiosocks.com/proizvodi/<slug>`: slika, cena, veličine, kartica "Materijal".
3. Odgovarajuća strana kolekcije prikazuje proizvod.

## Šta treba uneti

Vlasnik popunjava ili šalje uz poruku. Slike (JPG) staviti u `scripts/assets/novi-proizvodi/`.

| Slika | Naziv ili opis modela | Muške / ženske / sport | Veličine | Boje | Cena |
| --- | --- | --- | --- | --- | --- |
|  |  |  |  |  |  |
