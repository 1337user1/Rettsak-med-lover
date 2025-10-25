
# Lovsøker – Paragrafer til lovnavn

En lettvekts, statisk webapp som lar deg søke og filtrere på saker og **se hvilket lovnavn** en oppgitt paragraf typisk tilhører.
Alt kjører i **nettleseren** (ingen backend).

## 🚀 Kom i gang
1. Åpne `index.html` lokalt **eller** host i GitHub Pages.
2. Last inn dine data via:
   - **Eksempeldata**-knappen
   - **Last opp fil** (`.json` eller `.csv`)
   - **Lim inn** i tekstfeltet og trykk **Last inn**

## 💾 Dataformat
Forventet felter per rad (JSON-liste eller CSV):

```json
[
  {
    "title": "Hovedforhandling – vold",
    "court": "Oslo tingrett",
    "date": "2025-10-27",
    "link": "https://...",
    "rawRefs": "strl. § 271, § 280"
  }
]
```

**CSV-headere:** `title,court,date,link,rawRefs` (alternativt `refs` for referansekolonnen).

## 🧠 Hvordan lovnavn detekteres
- Et sett med **regex-regler** (redigerbare i LocalStorage) forsøker å matche lovnavn i `rawRefs`/tittel.
- Enkel heuristikk:
  - paragrafer i området **190–329** → antar *Straffeloven (2005)*
  - paragrafer **≤ 34** → antar *Vegtrafikkloven*
- Treff i eksplisitt regelverk vinner alltid over heuristikk.

> Tips: For presise treff, ta med lovforkortelser i `rawRefs`, f.eks. `strl`, `vtrl`, `strpl`, `utl` osv.

## 🔎 Funksjoner
- Fritekstsøk + filtre for **lov**, **paragraf**, **domstol**, **dato**.
- Sortering (dato/lov/domstol).
- Klikk på rad for å kopiere `Lovnavn: § ...` til utklippstavle.
- **Eksport** av filtrert resultat som JSON.

## 🌐 Deploy til GitHub Pages
1. Opprett repo og legg inn filene.
2. Slå på **Settings → Pages**.
3. Source: `main` / `root`. Lagre.
4. Åpne den publiserte URL-en.

## 🔒 Personvern
Appen gjør **ingen nettverkskall**. Alt skjer lokalt i nettleseren. Data du laster opp blir ikke sendt noe sted.

## 📄 Lisens
MIT – se [`LICENSE`](LICENSE).

---

_Bygget for Bjørn – 2025-10-24_
