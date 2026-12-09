# Staging i test opterećenja

Lokalna kopija prodavnice (produkcioni build) i simulator saobraćaja. Radi samo na ovom računaru,
ne dotiče produkciju: sopstvena baza (port 54331), BEX je isključen (`BEX_AUTO=off`, bez tokena),
nema email ključa (poruke se samo ispisuju u log).

## Podešavanje (jednom)

1. Kopija lokalne baze: zaustaviti sve baze, pa `cp -r .data/postgres .data/postgres-staging`.
2. `.env.staging.local` (git ga ignoriše): kopija `.env` bez `BEX_*`, `RESEND*`, `EMAIL*`, sa
   `NEXT_PUBLIC_SERVER_URL=http://localhost:3400`,
   `DATABASE_URL=postgres://postgres:postgres@127.0.0.1:54331/cambio`, `LOCAL_DB_PORT=54331`,
   `LOCAL_DB_DIR=.data/postgres-staging`, `BEX_AUTO=off`, `BEX_API_TOKEN=`.
3. Posle svake izmene šeme baze uskladiti kopiju (kopija je u "dev" režimu, `payload migrate` ne
   radi na njoj): `node node_modules/payload/bin.js run scripts/loadtest/stock-race.ts` ili bilo
   koja `payload run` skripta sama uskladi šemu.

## Pokretanje (bash, iz foldera repoa)

```bash
# 1) baza (poseban prozor, drži proces)
node --env-file=.env.staging.local scripts/local-db.mjs
# 2) build i server. NE koristiti --env-file za next (radni procesi ga ne prihvataju)
set -a; . ./.env.staging.local; set +a
NODE_OPTIONS="--no-deprecation --max-old-space-size=8000" node node_modules/next/dist/bin/next build
NODE_OPTIONS=--no-deprecation node node_modules/next/dist/bin/next start -p 3400
```

## Simulator

```bash
node scripts/loadtest/run.mjs --visitors=100 --orders=20 --duration=120 --pid=<PID servera>
```

`--visitors` i `--orders` su dolasci u minuti. Porudžbine idu kroz pravu server akciju
`placeOrder` (pouzeće). Izveštaji su u `.data/loadtest/`. Simulator odbija sve što nije localhost.

Trka za zalihu (istovremena potvrda 12 porudžbina za artikal sa zalihom 5):

```bash
set -a; . ./.env.staging.local; set +a
node node_modules/payload/bin.js run scripts/loadtest/stock-race.ts
```

## Rezultati (9.12.2026, lokalni računar, jedan Node proces, posle popravki)

| Opterećenje u minuti | Porudžbine uspešne | Porudžbine p95 | Stranice p95 | CPU servera |
| --- | --- | --- | --- | --- |
| 100 posetilaca + 20 porudžbina (cilj) | 25 od 25 | 0,24 s | do 0,16 s | prosek 11% |
| 300 + 60 | 81 od 82 | 0,45 s | do 0,2 s | prosek 32% |
| 600 + 120 | 175 od 175 | 0,9 s | do 0,4 s | prosek 56% |
| 1000 + 200 | 182 od 183 | 14 s | do 3,8 s | jedno jezgro puno (vrh 112%) |

- Jedina neuspela porudžbina na višim nivoima je ispravno odbijanje: artikal nije imao dovoljno
  zalihe ("Neki artikli u korpi su u međuvremenu promenjeni"). Nema grešaka servera.
- Baza posle svih testova: porudžbine imaju jedinstvene brojeve i sve imaju stavke, nema negativne zalihe.
- Granica ovog računara je oko 600 + 120 u minuti bez primetnog usporenja; na 1000 + 200 sajt radi,
  ali sporije, jer jedan Node proces troši celo jezgro. Netlify pokreće više instanci odjednom.

### Nalazi testa (popravljeni)

1. **Trka za zalihu:** 12 istovremenih potvrda prošlo je za zalihu 5. Popravljeno atomskim SQL
   upitom u `src/lib/orders/stock.ts` (sada prolazi tačno 5).
2. **Zastoj veza ka bazi:** pri 10 i više istovremenih porudžbina 9 od 10 veza ostalo je
   "idle in transaction" preko 3 minuta, a porudžbine i provera korpe su stale (stranice iz keša
   su radile). Uzrok: `nextOrderNumber` je uzimao drugu vezu iz pool-a dok transakcija porudžbine
   već drži jednu. Popravljeno u `src/lib/db-session.ts` (sirovi SQL u hook-u koristi istu vezu).

## Ograničenja testa

Meri aplikaciju i bazu na jednom računaru. Ne meri Netlify funkcije, CDN, Supabase pooler ni
spoljne servise (BEX, email). Statički fajlovi i slike nisu uključeni (na produkciji ih služi
CDN, odnosno Supabase). Na produkciji se uže grlo očekuje kod veze sa bazom, ne u aplikaciji.
