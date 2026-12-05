# Legal assessment: Proof

**Preliminär triage, inte juridisk rådgivning.** Utkast 2026-12-05, avser `d64e1d8` och https://jxrxn.github.io/proof/. Bygger på beteendet i DESIGN_REVIEW.md (B1–B10) och på primärkällor: GDPR, CRA, EAA och eIDAS (förordning 910/2014, originaltext i EUT från EU:s publikationsbyrå), lag (2023:254) och LEK (2022:482) från riksdagen.se, samt GitHubs dokumentation om Pages. Myndighetsvägledning, rättspraxis och tredje parters villkor har inte granskats. Alla slutsatser är provisoriska.

## Applikation, hosting och tredje parter

| Nivå | Vad som behandlas | Belägg |
|---|---|---|
| Applikation | Text och filer hashas i webbläsaren. Inget innehåll, ingen hash och inget filnamn lämnar enheten. Inget lagras i webbläsaren. | B2, B3, B5 |
| Hosting (GitHub Pages) | IP-adress och förfrågan. GitHub uppger att besökarens IP-adress loggas och lagras av säkerhetsskäl. | B7, GitHub Docs "About GitHub Pages" |
| Kalendrar vid stämpling | IP-adress och ett maskerat 32-byte-värde, utan koppling till innehållet. | B3 |
| Blockstream och kalendrar vid verifiering | IP-adress, blockhöjd och blockhash, samt vid uppgradering de commitment-värden som står i `.ots`-filen. Blockhöjden avslöjar ungefär när beviset skapades. | B4 |

## Sammanfattning

| Regelverk | Preliminär status | Kort motivering |
|---|---|---|
| GDPR | Provisoriskt: sannolikt relevant för IP-adresser hos GitHub och tredje parter; Rammhällens roll Unknown | Appen behandlar inget innehåll. IP-adresser kan vara personuppgifter (art. 4.1, skäl 30). Om Rammhällen är personuppgiftsansvarig för det webbläsaren skickar till kalendrarna och Blockstream, eller om de är självständigt ansvariga, är inte utrett. |
| LEK 9 kap. 28 § | Inte tillämplig enligt observation | Ingen lagring i eller läsning från användarens terminalutrustning (B5). Nedladdade bevis är filer användaren själv begär. |
| eIDAS (910/2014) | Sannolikt inte en betrodd tjänst; inga påståenden om rättslig verkan observerade | Se nedan. |
| EAA / lag (2023:254) | Sannolikt inte tillämplig | Inte någon av de uppräknade tjänsterna; gratis; undantag för mikroföretag (10 §). Rammhällens storlek inte bekräftad. |
| CRA (2024/2847) | Unknown, sannolikt inte tillämplig | Proof är fri programvara (GPL-3.0-or-later), med publik källkod, gratis och utan intäkter. Skäl 18: fri och öppen programvara som inte monetiseras anses inte tillhandahållen i kommersiell verksamhet. Till skillnad från Qraig kan Proof laddas ned och köras som fristående fil, så skäl 12 om webbplatser är mindre träffande. Ompröva före 11 december 2027 eller vid förändrad affärsmodell. |
| DOS-lagen | Inte tillämplig | Inte en offentlig aktör. |

## GDPR

- Art. 4.1 och skäl 30: IP-adresser är online-identifierare som kan användas för att identifiera personer.
- GitHub uppger att IP-adresser loggas för Pages-besök. Om GitHub är biträde eller självständigt ansvarig för dessa loggar framgår av GitHubs integritetsvillkor, som inte är lästa.
- Kalendrarna och Blockstream kontaktas direkt från besökarens webbläsare, men appen bestämmer vilka mottagare som kontaktas och när. Det talar för att Rammhällen bestämmer medlen för överföringen (art. 4.7). Det motsatta argumentet är att Rammhällen aldrig tar del av uppgifterna. Frågan är **Unknown** och bör bedömas innan integritetstexten (F5) skrivs.
- Det maskerade värdet är konstruerat för att inte kunna kopplas till innehållet (B3). Blockhöjden vid verifiering kan tillsammans med IP-adressen visa att en viss besökare har ett bevis från en viss tid.
- `.ots`-filen innehåller SHA-256-hashen. Appen varnar redan för att hashen kan användas för att pröva gissningar om förutsägbart innehåll.

## eIDAS

- Art. 3.33: en elektronisk tidsstämpel är data som binder annan data till en viss tidpunkt och belägger att datan fanns då. Ett OpenTimestamps-bevis kan falla in under definitionen.
- Art. 3.16: en betrodd tjänst är en elektronisk tjänst som **normalt tillhandahålls mot ersättning** och bland annat består i att skapa tidsstämplar. Proof är gratis, och tidsstämpeln skapas av OpenTimestamps-kalendrarna och Bitcoin, inte av Proof. Preliminärt är Proof inte en tillhandahållare av betrodda tjänster.
- Art. 41.1: en elektronisk tidsstämpel får inte nekas rättslig verkan enbart för att den är elektronisk eller inte är kvalificerad. Art. 41.2: bara kvalificerade tidsstämplar har presumtion om riktighet.
- Appen påstår inget om rättslig verkan, kvalificering eller bevisvärde (sökning i `index.html`, `stamp.ts`, `verify.ts`, README). Det bör förbli så.
- Begränsning: läst i originaltexten från 2014. Ändringarna genom förordning (EU) 2024/1183 är inte kontrollerade.

## Begränsningar

- Tredje parters villkor (GitHub, kalenderoperatörerna, Blockstream) är inte lästa.
- Rammhällens bolagsform och storlek är inte bekräftade.
- Ingen bedömning av tredjelandsöverföring: var kalendrarna och Blockstream finns är okänt.

## Sammanfattning för portföljen

Proof, 2026-12-05: preliminär triage klar. GDPR-frågan gäller IP-adresser hos GitHub, kalendrar och Blockstream; Rammhällens roll är oklar. Inte en betrodd tjänst enligt eIDAS. EAA, CRA, LEK 9:28 och DOS-lagen sannolikt inte tillämpliga.
