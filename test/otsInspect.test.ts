import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { otsAttestationState } from '../src/lib/otsInspect';
import { hexToBytes } from '../src/lib/util';

const fixture = (name: string) =>
  new Uint8Array(readFileSync(fileURLToPath(new URL('./fixtures/' + name, import.meta.url))));

// Ett bevis på 84 byte som den gamla koden lämnade ut när ingen kalender
// nåddes (F1): header, SHA-256 av en digest med bara 0x07, append av 16
// slumpbyte, SHA-256, och sedan inget mer.
const NO_ATTESTATION_PROOF =
  '004f70656e54696d657374616d7073000050726f6f6600bf89e2e884e8929401' +
  '08' + '07'.repeat(32) +
  'f010' + '42aeedda03007174027ee189e0f9074c' +
  '08';

describe('otsAttestationState', () => {
  it('recognises a proof without attestations', () => {
    const bytes = hexToBytes(NO_ATTESTATION_PROOF);
    expect(bytes.length).toBe(84);
    expect(otsAttestationState(bytes)).toBe('no-attestations');
  });

  it('reads the anchored hello-world fixture as having attestations', () => {
    expect(otsAttestationState(fixture('hello-world.txt.ots'))).toBe('has-attestations');
  });

  it('treats a truncated proof as unreadable, not as missing attestations', () => {
    const full = fixture('hello-world.txt.ots');
    expect(otsAttestationState(full.slice(0, 40))).toBe('unreadable');
    expect(otsAttestationState(full.slice(0, full.length - 3))).toBe('unreadable');
  });

  it('rejects other data', () => {
    expect(otsAttestationState(new Uint8Array())).toBe('unreadable');
    expect(otsAttestationState(new TextEncoder().encode('not an ots file'))).toBe('unreadable');
    const trailing = new Uint8Array([...fixture('hello-world.txt.ots'), 0x00]);
    expect(otsAttestationState(trailing)).toBe('unreadable');
  });
});
