# Proof – Framtida stöd för mappar

**Status:** Parkerad idé, inte implementerad.

**Mål:** Användaren ska kunna välja eller dra in en hel mapp och få ett enda, lättbegripligt bevispaket.

**Problemet:** Att tidsstämpla en ZIP-fil kräver att exakt samma ZIP-fil sparas för framtida verifiering. Att lägga ZIP-filen och dess `.ots`-bevis i ytterligare en ZIP fungerar, men är onödigt krångligt.

## Föreslagen lösning: Manifestbaserad tidsstämpling

1. Läs mappens filer och relativa sökvägar lokalt.
2. Beräkna SHA-256 för varje fil.
3. Skapa ett deterministiskt manifest med sökvägar och hashvärden.
4. Tidsstämpla manifestets hash med OpenTimestamps.
5. Paketera originalfiler, manifest och `.ots` i en enda ZIP.
6. Låt Proof verifiera paketets innehåll mot manifestet och tidsstämpeln.

**Fördelar:** Ingen ZIP-i-ZIP, ett enda paket att spara och verifiering oberoende av ZIP-arkivets metadata.

**Att utreda:** Säker sökvägshantering, tomma mappar, deterministiskt manifestformat, stora mappar, minnesanvändning och bakåtkompatibilitet.

**Separat buggfix:** File-läget ska inte kunna misstolka en indragen mapp som en tom fil på 0 byte. Avsiktligt tomma filer ska fortsatt tillåtas.

**Beslut:** Avvakta med mappstöd tills vi kan implementera och testa hela flödet, inklusive verifiering. Behåll nuvarande stöd för enskilda filer och manuellt skapade ZIP-arkiv.
