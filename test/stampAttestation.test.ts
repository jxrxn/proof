import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { NO_ATTESTATION_MESSAGE, hasAttestation, stampDetached } from '../src/lib/ots';
import { otsAttestationState } from '../src/lib/otsInspect';

// Regressionstest för F1 i DESIGN_REVIEW.md: när ingen kalender nås får appen
// inte lämna ut ett bevis.
//
// Den riktiga vendrade bundlen körs i en vm-sandlåda. Den är byggd för
// webbläsaren och når nätet bara via window.fetch eller XMLHttpRequest.
// Sandlådan har ingen XMLHttpRequest och en fetch som svarar med fasta svar,
// så inget anrop lämnar maskinen. Kalendrarna ligger dessutom under .invalid,
// som aldrig kan slås upp (RFC 2606).

const BUNDLE = readFileSync(
  fileURLToPath(new URL('../src/vendor/opentimestamps.min.js', import.meta.url)),
  'utf8',
);

const CAL_A = 'https://a.calendar.invalid';
const CAL_B = 'https://b.calendar.invalid';

type FakeFetch = (url: string, init?: { method?: string }) => Promise<Response>;

function loadOts(fetchImpl: FakeFetch): OpenTimestampsApi {
  const sandbox: Record<string, unknown> = {
    fetch: fetchImpl,
    crypto: globalThis.crypto,
    setTimeout, clearTimeout, setInterval, clearInterval, queueMicrotask,
    Uint8Array, ArrayBuffer, Promise, TextEncoder, TextDecoder,
    AbortController, Headers, Response, ReadableStream, URL, URLSearchParams,
    navigator: { userAgent: 'vitest' },
    location: { protocol: 'https:', href: 'https://proof.invalid/' },
    // Bundlen loggar varje kalenderanrop; tyst i testutskriften.
    console: { log() {}, info() {}, warn() {}, error() {}, debug() {} },
  };
  sandbox.window = sandbox;
  sandbox.self = sandbox;
  sandbox.globalThis = sandbox;
  vm.runInContext(BUNDLE, vm.createContext(sandbox));
  const ots = sandbox.OpenTimestamps as OpenTimestampsApi | undefined;
  if (!ots) throw new Error('The vendored OpenTimestamps bundle did not load');
  return ots;
}

function digest(ots: OpenTimestampsApi): OtsDetachedTimestampFile {
  return ots.DetachedTimestampFile.fromHash(new ots.Ops.OpSHA256(), new Uint8Array(32).fill(7));
}

// Ett kalendersvar med en väntande attestering, som en riktig kalender ger
// på POST /digest: tagg 0x00, PendingAttestation-magin och kalenderns URI.
function pendingAttestationResponse(uri: string): Uint8Array {
  const uriBytes = new TextEncoder().encode(uri);
  const payload = [uriBytes.length, ...uriBytes];
  return Uint8Array.from([
    0x00, 0x83, 0xdf, 0xe3, 0x0d, 0x2e, 0xf9, 0x0c, 0x8e, payload.length, ...payload,
  ]);
}

describe('stampDetached when calendars fail', () => {
  let calls: Array<[string, string | undefined]>;

  beforeEach(() => {
    calls = [];
    // Skydd: testprocessens egen fetch får aldrig användas.
    vi.stubGlobal('fetch', () => {
      throw new Error('Real network access attempted in a unit test');
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('rejects instead of returning a proof when no calendar is reachable', async () => {
    const ots = loadOts(async (url, init) => {
      calls.push([url, init?.method]);
      throw new TypeError('Failed to fetch');
    });
    const detached = digest(ots);

    await expect(stampDetached(ots, detached, [CAL_A, CAL_B])).rejects.toThrow(NO_ATTESTATION_MESSAGE);

    expect(hasAttestation(detached)).toBe(false);
    expect(calls).toEqual([[CAL_A + '/digest', 'POST'], [CAL_B + '/digest', 'POST']]);
  });

  it('rejects when every calendar answers with an HTTP error', async () => {
    const ots = loadOts(async (url, init) => {
      calls.push([url, init?.method]);
      return new Response('unavailable', { status: 503 });
    });

    await expect(stampDetached(ots, digest(ots), [CAL_A, CAL_B])).rejects.toThrow(NO_ATTESTATION_MESSAGE);
    expect(calls).toHaveLength(2);
  });

  it('returns the proof when at least one calendar accepts the digest', async () => {
    const ots = loadOts(async (url, init) => {
      calls.push([url, init?.method]);
      if (url.startsWith(CAL_A)) {
        return new Response(pendingAttestationResponse(CAL_A), { status: 200 });
      }
      throw new TypeError('Failed to fetch');
    });
    const detached = digest(ots);

    const bytes = await stampDetached(ots, detached, [CAL_A, CAL_B]);

    expect(hasAttestation(detached)).toBe(true);
    expect(bytes.length).toBeGreaterThan(84);
    expect(ots.DetachedTimestampFile.deserialize(bytes).timestamp.allAttestations().size).toBe(1);
    expect(otsAttestationState(bytes)).toBe('has-attestations');
  });
});

// V6 i DESIGN_REVIEW.md: hur ett bevis utan attestering, som den gamla koden
// kunde lämna ut, beter sig vid verifiering. Testet beskriver bibliotekets
// beteende och ska fångas upp om bundlen byts ut.
describe('a proof without attestations (V6)', () => {
  it('is 84 bytes, cannot be parsed by the bundled library, and is recognised by otsAttestationState', async () => {
    const ots = loadOts(async () => {
      throw new TypeError('Failed to fetch');
    });
    const detached = digest(ots);
    await ots.stamp(detached, { calendars: [CAL_A] });

    const bytes = detached.serializeToBytes();
    expect(bytes.length).toBe(84);
    expect(() => ots.DetachedTimestampFile.deserialize(bytes)).toThrow();
    // Därför känner verifieringen igen dem innan biblioteket får dem.
    expect(otsAttestationState(bytes)).toBe('no-attestations');
  });
});
