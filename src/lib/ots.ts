import { hexToBytes, withTimeout } from './util';

// Den vendrade OpenTimestamps-bundlen injiceras som klassiskt <script> av
// inlineOtsVendor-pluginen i vite.config.ts (se kommentaren där för varför den
// inte kan importeras som modul). Den sätter window.OpenTimestamps och har
// garanterat körts innan modulskriptet startar.
export function getOts(): OpenTimestampsApi {
  if (!window.OpenTimestamps) {
    throw new Error('The OpenTimestamps library failed to load.');
  }
  return window.OpenTimestamps;
}

// Integritetsgränsen mot OpenTimestamps: den här funktionen är det enda
// stället där appen skapar ett timestamp-objekt för stamping/verifiering, och
// den tar ENBART den redan beräknade SHA-256-digesten (32 bytes som hex) –
// filinnehållet passerar aldrig hit och kan därför inte skickas någonstans.
export function detachedFromHashHex(hashHex: string): OtsDetachedTimestampFile {
  if (!/^[0-9a-f]{64}$/i.test(hashHex)) {
    throw new Error('Expected a 64-character SHA-256 hex digest');
  }
  const OTS = getOts();
  return OTS.DetachedTimestampFile.fromHash(new OTS.Ops.OpSHA256(), hexToBytes(hashHex));
}

export const STAMP_TIMEOUT_MESSAGE =
  'OpenTimestamps calendar servers did not respond. Please try again in a little while.';

export const NO_ATTESTATION_MESSAGE =
  'No OpenTimestamps calendar server accepted the timestamp request, so no proof was created. ' +
  'Check your internet connection and try again.';

// Ett bevis utan attestering har ingen kalender som kan uppgradera det och
// kan därför aldrig förankras i Bitcoin.
export function hasAttestation(detached: OtsDetachedTimestampFile): boolean {
  return detached.timestamp.allAttestations().size > 0;
}

// Stämplar och returnerar .ots-byten, men bara om minst en kalender tog emot
// värdet. Bibliotekets stamp() löser sig även när ALLA kalendrar fallerar och
// lämnar då ett bevis utan attestering (84 byte för en SHA-256-digest), som
// aldrig kan uppgraderas eller verifieras. Det får inte se ut som ett lyckat
// bevis, så det blir ett fel i stället.
export async function stampDetached(
  ots: OpenTimestampsApi,
  detached: OtsDetachedTimestampFile,
  calendars: string[],
  signal?: AbortSignal,
  timeoutMs = 30000,
): Promise<Uint8Array> {
  await withTimeout(ots.stamp(detached, { calendars }), timeoutMs, STAMP_TIMEOUT_MESSAGE, signal);
  if (!hasAttestation(detached)) {
    throw new Error(NO_ATTESTATION_MESSAGE);
  }
  return detached.serializeToBytes();
}

// Bibliotekets stamp() väntar på ALLA kalenderservrar utan timeout, så en enda
// hängande server (t.ex. nere på TCP-nivå) hänger hela stampningen för evigt.
// Sondera därför först vilka kalendrar som alls svarar och skicka bara till dem.
const OTS_CALENDARS = [
  'https://a.pool.opentimestamps.org',
  'https://b.pool.opentimestamps.org',
  'https://a.pool.eternitywall.com',
  'https://ots.btc.catallaxy.com',
];

export async function reachableCalendars(): Promise<string[]> {
  // Sondera med en slumpmässig digest mot /digest – samma operation som
  // stampningen använder. En server kan svara på GET / men hänga på POST
  // (observerat med catallaxy), så bara ett riktigt POST-svar räknas.
  const junk = crypto.getRandomValues(new Uint8Array(32));
  const probes = OTS_CALENDARS.map(async url => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 5000);
    try {
      // no-cors: vi bryr oss bara om att servern svarar, inte om innehållet.
      await fetch(url + '/digest', {
        method: 'POST',
        body: junk,
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        mode: 'no-cors',
        signal: ctrl.signal,
      });
      return url;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  });
  const up = (await Promise.all(probes)).filter((url): url is string => url !== null);
  return up.length ? up : OTS_CALENDARS;
}

// Name the saved OpenTimestamps proof from the initial proof's filename so the
// timestamp stays identical: proof_<stamp>_initial.ots -> proof_<stamp>_opentimestamps.ots
export function opentimestampsProofName(otsName: string | null): string {
  if (otsName && /_opentimestamps\.ots$/i.test(otsName)) {
    return otsName;
  }
  if (otsName && /_initial\.ots$/i.test(otsName)) {
    return otsName.replace(/_initial\.ots$/i, '_opentimestamps.ots');
  }
  if (otsName && /\.ots$/i.test(otsName)) {
    return otsName.replace(/\.ots$/i, '_opentimestamps.ots');
  }
  return 'proof_opentimestamps.ots';
}
