// Läser strukturen i en .ots-fil utan den vendrade bundlen, för att känna igen
// ett bevis som saknar attestering. Sådana bevis kunde skapas före rättningen
// av F1 (DESIGN_REVIEW.md) när ingen kalender nåddes. Bundlen kan inte läsa in
// dem alls, och felet den kastar säger inget om orsaken.
//
// Formatet (OpenTimestamps, version 1):
//   header-magi (31 byte), varuint version, hash-op-tagg, digest,
//   därefter ett timestamp-träd. Varje nod består av poster; alla utom den
//   sista föregås av 0xff. En post är antingen en attestering (0x00, 8 byte
//   typtagg, varbytes) eller en operation följd av en barnnod.
//
// Ingen kryptografi kontrolleras här, bara formen. Verifieringen görs av
// biblioteket.

const HEADER_MAGIC = [
  0x00, 0x4f, 0x70, 0x65, 0x6e, 0x54, 0x69, 0x6d, 0x65, 0x73, 0x74, 0x61, 0x6d, 0x70, 0x73, 0x00,
  0x00, 0x50, 0x72, 0x6f, 0x6f, 0x66, 0x00, 0xbf, 0x89, 0xe2, 0xe8, 0x84, 0xe8, 0x92, 0x94,
];

// Hash-operationer och längden på deras digest.
const HASH_OPS = new Map<number, number>([
  [0x02, 20], // SHA-1
  [0x03, 20], // RIPEMD-160
  [0x08, 32], // SHA-256
  [0x67, 32], // Keccak-256
]);
const UNARY_OPS = new Set([...HASH_OPS.keys(), 0xf2 /* reverse */, 0xf3 /* hexlify */]);
const BINARY_OPS = new Set([0xf0 /* append */, 0xf1 /* prepend */]);

const ATTESTATION_TAG = 0x00;
const FORK_MARKER = 0xff;
const MAX_DEPTH = 256;

export type OtsAttestationState = 'has-attestations' | 'no-attestations' | 'unreadable';

class Reader {
  pos = 0;
  constructor(private readonly bytes: Uint8Array) {}

  get atEnd(): boolean {
    return this.pos >= this.bytes.length;
  }

  byte(): number {
    const value = this.bytes[this.pos];
    if (value === undefined) throw new RangeError('Unexpected end of .ots data');
    this.pos++;
    return value;
  }

  skip(n: number): void {
    if (this.pos + n > this.bytes.length) throw new RangeError('Unexpected end of .ots data');
    this.pos += n;
  }

  varuint(): number {
    let value = 0;
    for (let shift = 0; shift < 35; shift += 7) {
      const b = this.byte();
      value += (b & 0x7f) * 2 ** shift;
      if ((b & 0x80) === 0) return value;
    }
    throw new RangeError('varuint too long');
  }
}

// Returnerar antalet attesteringar i noden. En nod som saknas helt (filen tar
// slut där en tagg skulle stå) räknas som noll; det är just så ett bevis utan
// attestering ser ut.
function readTimestamp(r: Reader, depth: number): number {
  if (depth > MAX_DEPTH) throw new RangeError('.ots tree too deep');
  if (r.atEnd) return 0;
  let count = 0;
  let tag = r.byte();
  while (tag === FORK_MARKER) {
    count += readItem(r, r.byte(), depth);
    tag = r.byte();
  }
  return count + readItem(r, tag, depth);
}

function readItem(r: Reader, tag: number, depth: number): number {
  if (tag === ATTESTATION_TAG) {
    r.skip(8);
    r.skip(r.varuint());
    return 1;
  }
  if (BINARY_OPS.has(tag)) {
    r.skip(r.varuint());
  } else if (!UNARY_OPS.has(tag)) {
    throw new RangeError('Unknown .ots operation');
  }
  return readTimestamp(r, depth + 1);
}

export function otsAttestationState(bytes: Uint8Array): OtsAttestationState {
  try {
    const r = new Reader(bytes);
    for (const expected of HEADER_MAGIC) {
      if (r.byte() !== expected) return 'unreadable';
    }
    if (r.varuint() !== 1) return 'unreadable';
    const digestLength = HASH_OPS.get(r.byte());
    if (digestLength === undefined) return 'unreadable';
    r.skip(digestLength);
    const count = readTimestamp(r, 0);
    if (!r.atEnd) return 'unreadable';
    return count > 0 ? 'has-attestations' : 'no-attestations';
  } catch {
    return 'unreadable';
  }
}
