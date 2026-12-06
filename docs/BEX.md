# BEX kurirska služba (API)

Porudžbina se najavljuje u BEX direktno iz admina: **Porudžbine → porudžbina → Kupac i dostava → Podaci za kurira → BEX pošiljka**.

## Šta radi

- **Najavi pošiljku u BEX**: pravi pošiljku iz porudžbine (primalac, adresa, telefon, otkupnina, napomena kupca). Broj pošiljke se upisuje u polje "Broj pošiljke", a nova porudžbina prelazi u "Potvrđena".
- **Adresa**: mesto i ulica se uparuju sa BEX adresarom (po ID-ju), kako BEX preporučuje. Pre najave blok pokazuje šta je pronađeno i upozorava ako mesto ili ulica nisu pronađeni.
- **BEX adresnica**: PDF nalepnica A6 (ili A4, četiri po strani).
- **Status pošiljke**: istorija statusa iz BEX-a. Kad kurir preuzme paket, porudžbina prelazi u "Poslata" i kupac dobija email sa brojem pošiljke. Kad BEX javi dostavu, porudžbina prelazi u "Isporučena".
- **Automatski statusi**: Netlify zakazana funkcija `netlify/functions/bex-sync.mts` svakog sata proverava potvrđene i poslate porudžbine sa BEX brojem.
- **Storniraj pošiljku**: briše najavu u BEX-u i prazni broj pošiljke.

BEX nema test okruženje: svaka najava je prava pošiljka (može se stornirati).

## Netlify promenljive (Project configuration → Environment variables)

| Promenljiva | Vrednost |
| --- | --- |
| `BEX_API_TOKEN` | X-Auth-Token iz BEX mejla |
| `BEX_CLIENT_ID` | KlijentID iz BEX mejla |
| `BEX_COD_ACCOUNT` | tekući račun na koji BEX uplaćuje otkupninu (obavezno za pouzeće) |

Opciono, samo ako BEX za ugovor traži druge vrednosti: `BEX_SHIPMENT_CATEGORY` (podrazumevano 1), `BEX_SHIPMENT_CONTENTS` (11 = Garderoba), `BEX_SERVICE_SPEED` (1), `BEX_PAY_TYPE` (6 = plaća pošiljalac po ugovoru).

Ključ se nikad ne upisuje u kod (repozitorijum je javan).

## Provera adresa bez najave

`npm run payload -- run scripts/bex-address-test.ts` uparuje probne adrese sa BEX adresarom i ništa ne šalje.
