# Design review: Proof

**Utkast, inte godkänt.** Granskning mot DESIGN_PRINCIPLES v0.3 (tagg `design-principles-v0.3` i `jxrxn/design-framework`). Pilotgranskning nummer två.

| | |
|---|---|
| Granskat | 2026-12-05 |
| Granskad källa | `origin/main` @ `d64e1d8`, den publicerade commiten. Lokal `main` (`4e041f2`) är divergerad, se avsnitt 9. |
| Produktion | https://jxrxn.github.io/proof/ (GitHub Pages, byggs av Actions vid push till `main`) |
| Paritet källa–produktion | **Verifierad** för alla 18 publicerade filer (B1). |
| Granskare | Claude (agent), läsande granskning. Ingen kod, inget beroende och ingen fil i Proofs arbetskopia ändrades. |
| Resultat | **Ofullständig**: 3 Not verified, 10 No. Inte ett påstående om överensstämmelse med WCAG 2.2 AA eller med någon lag. |

## 1. Omfattning

| Nivå | Vad | Belägg |
|---|---|---|
| Applikation | En självbärande `index.html` (2,1 MB) med appkod, vendrad OpenTimestamps 0.4.9, hash-wasm, JSZip och typsnitt. Körs över HTTPS eller från `file://`. | Källa, tester, körning (B1–B6) |
| Tredje parter som appen kontaktar | Fyra OpenTimestamps-kalendrar vid stämpling, kalendrar och `blockstream.info` vid uppgradering och verifiering | Körning (B3, B4) |
| Infrastruktur | GitHub Pages, GitHub Actions, GitHub-kontot | Extern observation och GitHub API (B7, B8) |

## 2. Belägg

- **B1 Paritet:** `git archive d64e1d8`, `npm ci`, `npm run test:unit`, `npm run build` med **Node 24.22.3** (`.nvmrc` i commiten; officiellt arkiv kontrollerat mot `SHASUMS256.txt`) och npm 11.19.1. Alla 18 filer i `dist/` är byte-identiska med produktionen (SHA-256, hämtat 2026-12-05 20:30 UTC). Senaste Pages-driftsättning: `d64e1d8`, körning #22, 2026-12-04 10:59 UTC.
- **B2 Källkod:** `src/lib/ots.ts`, `src/main.ts`, centrala delar av `src/stamp.ts` och `src/verify.ts`, `vite.config.ts`, `index.html` lästa. `detachedFromHashHex()` är den enda vägen in i OpenTimestamps och tar bara en 64-teckens SHA-256-hex. Statusrader skrivs med `textContent`; `innerHTML` används bara för den statiska logotypen och för att tömma en lista. Ingen `localStorage`, inga cookies, ingen `eval`.
- **B3 Stämpling, nätverk:** Playwright 1.63.0, Chromium och WebKit, mot produktionen med en syntetisk text. Alla anrop till tredje part fångades och **avbröts innan de skickades**. Observerat: två omgångar `POST /digest` till de fyra kalendrarna, 32 byte vardera. Första omgången är en sond med slumpbyte, andra är det maskerade värdet. **Varken texten, dess SHA-256-hash eller hashens byte förekom i något anrop.** Den visade hashen stämmer med lokalt beräknad SHA-256.
- **B4 Verifiering, nätverk:** repots officiella fixtur `hello-world.txt` + `.ots`, riktiga anrop. Resultat VERIFIED, block 358 391. Anrop till tredje part: `GET blockstream.info/api/block-height/358391` och `GET blockstream.info/api/block/<hash>`. Inga kalenderanrop (beviset var redan komplett).
- **B5 Lagring:** inga cookies, ingen `localStorage`, `sessionStorage`, IndexedDB, Cache Storage eller service worker, i båda motorerna och efter verifiering.
- **B6 Tillgänglighet, automatiskt:** axe-core 4.14.1 (wcag2a/aa, 21a/aa, 22aa, best-practice) i Chromium, filflik, textflik och 320 px: **0 överträdelser**. Ofullständiga: `color-contrast`, `label-content-name-mismatch`. Ingen horisontell rullning vid 320 px. Tangentbord: flikar, filfält, verifieringsflikar och "About Proof" nås med Tab och har synlig fokus (3 px; filfälten webbläsarens standardring). Statusområden har `role="status"` och `aria-live="polite"`.
- **B7 Hosting:** GitHub Pages, HSTS (`max-age=31556952`), `cache-control: max-age=600`, ingen CSP (varken rubrik eller `<meta>`). TLS 1.3 med **X25519MLKEM768** (hybrid post-kvant-nyckelutbyte) och RSA-certifikat från Let's Encrypt. GitHubs dokumentation (About GitHub Pages, "Data collection") anger att besökarens IP-adress loggas och lagras av säkerhetsskäl.
- **B8 GitHub-repot:** publikt. Ingen grenregel eller ruleset för `main`; miljön `github-pages` har bara en grenpolicy. Push till `main` driftsätter automatiskt. Secret scanning, push protection och Dependabot security updates är på. Actions tillåter alla actions, inte SHA-låsta. Arbetsflödets rättigheter är minimala (`contents: read`, `pages: write`, `id-token: write`).
- **B9 Beroenden:** `npm audit` för körberoenden: 0. Totalt: 1 hög (`ws` via `puppeteer-core`, bara utveckling). Den vendrade OpenTimestamps-bundlen (SHA-256 `f6181ae0…54fbf2`) syns inte för `npm audit` eller Dependabot. Den innehåller enligt `OTS-BUNDLE.md` `elliptic` 6.5.3, som har 8 rådgivningar i GitHub Advisory Database, däribland GHSA-vjh7-7g9h-fjfh (kritisk, utvinning av privat nyckel vid signering).
- **B10 Tester:** 16/16 enhetstester på `d64e1d8`. E2E kördes **inte**: den stämplar mot riktiga kalendrar. Projektets egen anteckning (ocommittad, 2026-11-27) rapporterar att full E2E passerade i Chrome.

## 3. Allmän checklista

| ID | Status | Belägg, motivering eller vad som saknas |
|---|---|---|
| CHK-01 | Yes | Inga webbläsarbehörigheter. Filer väljs aktivt av användaren. |
| CHK-02 | N/A | Ingen teknisk åtkomst ges: inga konton, token eller delningslänkar. |
| CHK-03 | Not verified | Applikationen samlar inte in något (B3, B5). Ändamål för det kalendrarna får är beskrivet. Hur GitHub, kalenderoperatörerna och Blockstream använder IP-adresser och förfrågningar är inte granskat. |
| CHK-04 | Not verified | Appen lagrar inget (B5). Lagringstid för GitHubs Pages-loggar och för kalendrarnas och Blockstreams loggar är okänd. |
| CHK-05 | Yes | `.ots` utan originalet är förvalt; ZIP med originalet är ett aktivt val. Inget lagras. Sonden använder slumpbyte, inte innehållet. |
| CHK-06 | No | Kalendrarna är motiverade och valet att stämpla är användarens. Verifiering kontaktar `blockstream.info` med blockhöjd och blockhash utan att appen nämner Blockstream (B4). README säger bara "Bitcoin-header-källa". → F5 |
| CHK-07 | N/A | Produkten ber inte om samtycke. |
| CHK-08 | N/A | Inga ja/nej-val om data. |
| CHK-09 | Yes | Inget lagras. "Discard" och "New proof" med bekräftelse. Att ett maskerat värde skickats till kalendrarna kan inte ångras, men värdet är inte kopplat till innehållet. |
| CHK-10 | No | Appen förklarar stämpling, maskering och att `.ots` innehåller hashen. Den nämner inte att GitHub loggar IP-adresser, att kalendrarna och Blockstream ser besökarens IP-adress, eller vad verifiering skickar. → F5 |
| CHK-11 | Yes | `.ots` (öppet OpenTimestamps-format), `.sha256` i shasum-format, ZIP. Verifierbart med annan programvara. |
| CHK-12 | Not verified | Automatiskt 0 överträdelser och skriptat tangentbord (B6). Saknas: skärmläsare, verklig zoom, Safari, Firefox, mobil. |
| CHK-13 | No | Standardiserade algoritmer (SHA-256 via hash-wasm, OpenTimestamps, `crypto.getRandomValues`), inga egna konstruktioner. Men den vendrade bundlen innehåller `elliptic` 6.5.3 med kända rådgivningar och har inte uppdaterats; "underhållna bibliotek" är inte uppfyllt för den delen (B9). → F2 |
| CHK-14 | No | `OTS-BUNDLE.md` och `HANDOFF.md` beskriver delar av kryptoträdet (SHA-1, RIPEMD-160, SHA-256, slump). Ingen samlad förteckning och ingen strategi för byte. Se 6.1. → F7 |
| CHK-15 | No | Hostade användare får uppdateringar vid push (B8). Produkten uppmuntrar att `index.html` kopieras och körs från `file://`; sådana kopior får inga uppdateringar och visar ingen version. → F6 |

## 4. Kompletterande kontroller

| ID | Status | Belägg, motivering eller vad som saknas |
|---|---|---|
| CHK-SEC-01 | N/A | Inga skyddade resurser eller konton. |
| CHK-SEC-02 | No | Ingen autentisering, men ett beroendefel ger inte ett säkert utfall: när ingen kalender nås rapporterar appen att beviset är klart och erbjuder ett bevis utan attestering. → F1 |
| CHK-SEC-03 | No | GitHub-kontot har tvåfaktorsautentisering. Driftsättning kräver däremot bara en push till `main`, utan grenregel eller godkännande, och den lokala push-vägen är en bred OAuth-token (B8). → F3 |
| CHK-SEC-04 | Yes | Inga hemligheter i spårade filer; secret scanning och push protection på. Appen behöver inga hemligheter. |
| CHK-SEC-05 | No | Ingen CSP som begränsar vart sidan får skicka data. Om koden manipuleras eller en injektion lyckas finns inget oberoende lager som hindrar att filinnehåll skickas till en okänd värd. → F4 |
| CHK-SEC-06 | Yes | Inget delat tillstånd mellan användare; CDN-cachen innehåller bara offentliga statiska filer. |
| CHK-UX-01 | Yes | Att kasta ett bevis eller starta om kräver bekräftelse. Ångringsbara val stör inte. |
| CHK-OPEN-01 | Yes | OpenTimestamps-protokollet och `.ots`-formatet, SHA-256 i shasum-format, ZIP. |
| CHK-OPEN-02 | Yes | Vendor-bundlens risker och plan i `OTS-BUNDLE.md` och `LOAD-SIZE-PLAN.md`. Fyra kalendrar ger redundans. Utväg: `.ots` verifieras med annan programvara, appen fungerar från `file://`. Blockstream som enda header-källa är inte uttryckligen riskbedömd (noterat i F5). |
| CHK-RES-01 | No | Avbrutet nätverk vid stämpling ger ett falskt lyckat resultat (F1). Tidsgränser på 30 s finns för stämpling, uppgradering och verifiering. |
| CHK-RES-02 | N/A | Användarens arbete lagras aldrig hos tjänsten. Bevisen är öppna filer hos användaren. |
| CHK-RES-03 | No | Storleken är mätt (`PERFORMANCE.md`: 2 118 kB rå, 752 kB gzip) och det finns en plan för att minska den, men ingen dokumenterad budget. → F8 |

### Summering

| Status | Antal | Kontroller |
|---|---|---|
| Yes | 9 | CHK-01, 05, 09, 11, SEC-04, SEC-06, UX-01, OPEN-01, OPEN-02 |
| N/A | 5 | CHK-02, 07, 08, SEC-01, RES-02 |
| No | 10 | CHK-06, 10, 13, 14, 15, SEC-02, SEC-03, SEC-05, RES-01, RES-03 |
| Not verified | 3 | CHK-03, 04, 12 |

## 5. Kvalitativ bedömning

| Princip | Slutsats | Bedömning och belägg |
|---|---|---|
| PRIV-02 Privacy by design | Meets | Hashning lokalt i worker, en enda smal gräns mot OpenTimestamps som bara tar digesten, maskering med slumpbyte före kalendern, sond med slumpbyte. Verifierat: 0 läckor (B3). |
| PRIV-06 Proportionality | Meets (applikation) | Bara det maskerade värdet och nödvändiga förfrågningar lämnar webbläsaren. IP-adresser hos tredje part bedöms i CHK-03/04/10. |
| SEC-07 Economy of mechanism | Gaps | Appens egen kod är liten och tydligt avgränsad, men den vendrade bundlen är 1,5 MB och innehåller kod för vägar som inte kan nås i webbläsaren (bitcore-lib, crypto-browserify, request). Det är attackyta och underhållsbörda. Dokumenterat i `OTS-BUNDLE.md` med plan. |
| SEC-08 Psychological acceptability | Gaps | Varningar om gissningsbar hash och om att behålla exakt samma ZIP är bra. Men vid kalenderfel får användaren ett lyckat besked och kan tro att en tidsstämpel finns (F1). |
| AGY-01 User autonomy | Meets | ZIP med originalet är valfritt och förklarat. Appen hindrar inte användarens val. |
| AGY-02 User agency | Meets | Steg för steg-status under hashning, stämpling och verifiering; avbryt finns. F1 bedöms under SEC-08. |
| UX-03 Progressive disclosure | Meets | `.ots` först, ZIP och textverifiering som sekundära flikar, fördjupning i `details`. |

## 6. Bekräftade fynd

| ID | Allvar | Fynd | Belägg | Rekommenderad åtgärd |
|---|---|---|---|---|
| F1 | **Hög** | **Falskt lyckat resultat när ingen kalender nås.** Med alla tredjepartsanrop blockerade visar appen "Randomized fingerprint sent to OpenTimestamps. Your initial proof (.ots) is ready" och erbjuder en `.ots` på 84 byte med **0 väntande och 0 Bitcoin-attesteringar**. Ett sådant bevis kan aldrig uppgraderas eller verifieras. Utlöses av nätverksbortfall efter laddning, brandvägg eller att alla kalendrar ligger nere. Användaren kan kasta originalbelägg i tron att en tidsstämpel finns. Orsak (slutsats av beteendet): bibliotekets `stamp()` löser sig även när alla kalendrar fallerar, och appen kontrollerar inte resultatet. | `nocal`-sonden mot produktionen, Chromium | Kräv minst en attestering efter `stamp()`, annars fel utan nedladdning. Deterministiskt regressionstest där alla kalendrar fallerar. Överväg om användare kan ha fått sådana bevis och hur verifiering beskriver dem. |
| F2 | Medium | Vendrad OpenTimestamps-bundle med `elliptic` 6.5.3 (8 rådgivningar, en kritisk vid signering) syns inte för `npm audit` eller Dependabot. Proof signerar inte och hanterar inga privata nycklar, så den kritiska rådgivningen nås sannolikt inte, men det är inte verifierat. | B9, `OTS-BUNDLE.md` | Förteckna bundlens komponenter och versioner, gör en nåbarhetsanalys och bevaka dem manuellt. `LOAD-SIZE-PLAN.md` steg 2 minskar ytan. |
| F3 | Medium | Driftsättning kräver ett enda villkor: push till `main`. Ingen grenregel eller miljögodkännande, och lokal push sker med en bred OAuth-token (`repo`, `workflow`). Proof hanterar användarnas filer i webbläsaren, så en manipulerad driftsättning skulle kunna skicka iväg dem. | B8, portföljens V4 | Ruleset för `main` och skydd för miljön `github-pages`, smalare push-behörighet (SSH eller fingranulär token). Ägarbeslut. |
| F4 | Låg–medium | Ingen CSP. En `<meta>`-CSP med `connect-src` begränsad till de fyra kalendrarna och `blockstream.info` skulle vara ett oberoende lager mot injektion. Den skyddar inte mot en manipulerad driftsättning, eftersom angriparen då kan ändra CSP:n. | B7, README om strikt CSP | Utred CSP som fungerar med inline-worker, WebAssembly och `file://`. |
| F5 | Medium | Ofullständig information i appen: Blockstream nämns inte, och att GitHub, kalendrarna och Blockstream ser besökarens IP-adress framgår inte. | CHK-06, CHK-10, B4, B7 | Kort text i "About Proof" och vid verifiering. Utformas efter den juridiska bedömningen. |
| F6 | Låg | Kopior som körs från `file://` får inga säkerhetsuppdateringar och visar ingen version. | CHK-15, README | Visa version i appen och dokumentera att kopior inte uppdateras. |
| F7 | Låg | Ingen samlad kryptoförteckning eller bytesstrategi. Se 6.1. | CHK-14 | Kort förteckning i repot. |
| F8 | Låg | Ingen dokumenterad storleksbudget (2,1 MB rå, 752 kB gzip). | CHK-RES-03 | Sätt en budget i samband med `LOAD-SIZE-PLAN.md`. |
| F9 | Låg | `ws` (hög, GHSA-37g9-w4hg-h9qr) via `puppeteer-core`, bara i utvecklingsmiljön. En stash "Puppeteer 25 security update" finns men är inte tillämpad. | B9 | Tillämpa i samband med avstämningen i avsnitt 9. |
| F10 | Info | Actions är inte SHA-låsta och alla actions är tillåtna. | B8 | Överväg SHA-låsning för `checkout`, `setup-node` och Pages-actions. |

### 6.1 Kryptografi som produkten är beroende av

| Användning | Mekanism | Skyddar | Vem styr | Bedömning |
|---|---|---|---|---|
| Innehållets fingeravtryck | SHA-256 (hash-wasm, lokalt) | Integritet: att beviset gäller exakt detta innehåll | Proof, men SHA-256 är bundet till befintliga `.ots`-bevis | Kärnan i produkten. Ett försvagat SHA-256 kräver ny tidsstämpling ovanpå befintliga bevis, vilket OpenTimestamps-formatet medger. Kvantdatorer ger enligt nuvarande kunskap bara kvadratrotshastighet mot hashfunktioner. |
| Maskering före kalender | 16 slumpbyte (`getRandomValues` i biblioteket) + SHA-256 | Konfidentialitet: kalendern kan inte koppla värdet till innehållet | Biblioteket | Verifierat att hash och innehåll inte skickas (B3). |
| Sond | 32 slumpbyte | Ingen koppling till innehåll | Proof | Verifierat (B3). |
| Förankring | Bitcoins proof-of-work och merkleträd | Tidpunkt och integritet | Bitcoin-nätverket | Utanför ägarens kontroll. |
| Transport | TLS 1.3 hos GitHub Pages (X25519MLKEM768), kalendrarnas och Blockstreams TLS | Integritet för koden som körs, konfidentialitet för förfrågningar | GitHub, respektive operatör | GitHub Pages erbjuder redan hybrid post-kvant-nyckelutbyte. Kalendrarnas TLS är inte kontrollerad. |
| Vendrad bundle | SHA-1, RIPEMD-160, SHA-256, `elliptic` (ECDSA) | Verifiering av `.ots`-operationer | Vendrad kopia, ej uppdaterad | Se F2. |

## 7. Verifieringsluckor

| ID | Lucka | Påverkar | Hur den stängs |
|---|---|---|---|
| V1 | Skärmläsare, verklig zoom, Safari, Firefox, mobil | CHK-12 | Manuell granskning |
| V2 | E2E inte körd i granskningen (stämplar mot riktiga kalendrar) | Funktion | Ägaren kör före release, eller E2E med fasta nätverkssvar |
| V3 | Hur GitHub, kalendrarna och Blockstream lagrar och använder IP-adresser | CHK-03, CHK-04, GDPR | Läsa respektive integritetspolicy |
| V4 | Om `elliptic`-koden i bundlen kan nås | F2 | Nåbarhetsanalys |
| V5 | Kalendrarnas TLS-konfiguration | 6.1 | TLS-kontroll per kalender |
| V6 | Verifieringsbeteende för ett bevis utan attestering (följd av F1) | F1 | Test med ett sådant bevis |

## 8. Accepterade avvikelser

Inga.

## 9. Repots tillstånd (inte en principfråga, men en förutsättning för åtgärder)

- Lokal `main` `4e041f2` är 3 före och 3 efter `origin/main` `d64e1d8`. Två lokala commits motsvarar origins (samma patch). Unik lokalt: `754bb77` (även på grenen `future-folder-support`). Unik på origin: `96ebddf` (Node 24.22.3).
- Ocommittat: `pages.yml` och `.nvmrc` (samma innehåll som `96ebddf`) och 17 rader i `SECURITY-MAINTENANCE-HANDOFF.md`.
- Stash: "Puppeteer 25 security update". Worktree i `/private/tmp/proof-publish.mYlZAG` (tillfällig mapp, kan försvinna).
- Inget av detta har ändrats. Åtgärder i Proof bör vänta tills lokal och fjärr är avstämda utan att något arbete förloras.

## 10. Granskning kontra överensstämmelse

Granskningen är ofullständig, och den är inte ett påstående om överensstämmelse med WCAG 2.2 AA eller med någon lag.

## 11. Anteckningar efter granskningen (2026-12-05)

Slutsatserna ovan är oförändrade. Anteckningarna rättar eller kompletterar dem.

- **F9 rättas delvis.** Fyndet om `ws` (GHSA-37g9-w4hg-h9qr) står kvar: `npm audit` visar fortfarande `ws` 8.22.2 via `puppeteer-core` 25.16.0. Rekommendationen att tillämpa stashen är däremot fel. Stashen "Puppeteer 25 security update" höjer bara `puppeteer-core` till `^25.16.0`, och det har `main` haft sedan `fdf3813`. Att tillämpa stashen åtgärdar alltså inte `ws`. Stashen är överspelad och sparad som grenen `backup/stash-puppeteer-25`.
- **Avsnitt 9 är inaktuellt.** Lokal `main` är avstämd mot `origin/main` utan omskriven historik. `754bb77` är återspelad som `57c5845`, och de 17 raderna i `SECURITY-MAINTENANCE-HANDOFF.md` är committade som `0326267`. Den tidigare lokala `main` finns kvar som grenen `backup/main-before-sync-2026-12-05`.
- **F1 åtgärdad i `fff3786`** (inte publicerad): `stampDetached()` i `src/lib/ots.ts` kräver minst en attestering, annars visas ett fel och ingen nedladdning erbjuds. Regressionstestet `test/stampAttestation.test.ts` kör den vendrade bundlen utan nätverk.
- **V6 utredd.** Ett bevis utan attestering (84 byte) kan inte läsas av den vendrade bundlen: `DetachedTimestampFile.deserialize()` kastar `TypeError: Cannot read properties of undefined (reading 'call')`. Verifieringen visar därför felstatus med texten "Could not parse the .ots file: Cannot read properties of undefined (reading 'call')". Den visar inte "pending" och inte ett lyckat resultat, men meddelandet förklarar inte att beviset aldrig skapades. Belägg: enhetstest i bundlen och läsning av `src/verify.ts` (rad 425–431). Inte prövat i webbläsare.
