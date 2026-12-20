import { describe, expect, it } from 'vitest';
import {
  createEncryptedDraw,
  decodeDrawPayload,
  decryptEnvelope,
  ENVELOPE_TOTAL_BYTES,
} from './crypto';
import type { EventConfig, ParticipantInput } from '../types';

const sampleEvent: EventConfig = {
  title: 'Intercambio Familia 2026',
  date: '2026-12-24',
  time: '21:00',
  location: 'Casa de los abuelos',
  budgetMin: '100',
  budgetMax: '200',
  currency: 'Bs',
  rules: 'Regalo envuelto y sin nombre',
  organizerName: 'Carlos',
  theme: 'festivo',
  avoidMutualPairs: true,
};

const sampleParticipants: ParticipantInput[] = [
  { id: '1', name: 'Carlos', wishlist: 'Café de especialidad y libros' },
  { id: '2', name: 'María Elena', wishlist: 'Velas aromáticas' },
  { id: '3', name: 'Maximiliano Rodríguez', wishlist: 'Audífonos o termo' },
  { id: '4', name: 'Luz', wishlist: 'Plantas suculentas' },
  { id: '5', name: 'Diego' },
];

describe('AES-256-GCM anti-cheat crypto engine', () => {
  it('encrypts, compresses, decodes, and decrypts every participant envelope accurately', async () => {
    const { session } = await createEncryptedDraw(
      sampleEvent,
      sampleParticipants,
      [],
      'https://mi-intercambio.onrender.com/'
    );

    expect(session.seal).toMatch(/^[0-9A-F]{4}-[0-9A-F]{4}$/);
    expect(session.invites).toHaveLength(sampleParticipants.length);
    // URL should stay compact
    expect(session.shareUrl.length).toBeLessThan(900);

    const decoded = await decodeDrawPayload(session.encodedDraw);
    expect(decoded.seal).toBe(session.seal);
    expect(decoded.event.title).toBe(sampleEvent.title);
    expect(decoded.participants).toHaveLength(sampleParticipants.length);

    // Every envelope must have identical byte size (zero length-leakage side channel)
    for (const env of decoded.envelopes) {
      expect(env.length).toBe(ENVELOPE_TOTAL_BYTES);
    }

    const recipients = new Set<number>();
    for (const invite of session.invites) {
      const recipient = await decryptEnvelope(decoded, invite.index, invite.code);
      expect(recipient.index).not.toBe(invite.index);
      recipients.add(recipient.index);
    }
    expect(recipients.size).toBe(sampleParticipants.length);
  });

  it('blocks cheating with another participant code or wrong code', async () => {
    const { session } = await createEncryptedDraw(
      sampleEvent,
      sampleParticipants,
      [],
      'https://example.com/'
    );
    const decoded = await decodeDrawPayload(session.encodedDraw);

    // Participant 0 tries to open Participant 1's envelope using Participant 0's own code
    await expect(
      decryptEnvelope(decoded, 1, session.invites[0].code)
    ).rejects.toThrow(/Código secreto incorrecto/);

    // Random wrong code
    await expect(decryptEnvelope(decoded, 0, 'AAA-AAA')).rejects.toThrow(
      /Código secreto incorrecto/
    );
  });

  it('detects envelope swapping and ciphertext tampering via AES-GCM AAD', async () => {
    const { session } = await createEncryptedDraw(
      sampleEvent,
      sampleParticipants,
      [],
      'https://example.com/'
    );
    const decoded = await decodeDrawPayload(session.encodedDraw);

    // Tamper 1: swap envelope 0 and envelope 1
    const swapped = {
      ...decoded,
      envelopes: [...decoded.envelopes],
    };
    const tmp = swapped.envelopes[0];
    swapped.envelopes[0] = swapped.envelopes[1];
    swapped.envelopes[1] = tmp;

    await expect(
      decryptEnvelope(swapped, 0, session.invites[1].code)
    ).rejects.toThrow();

    // Tamper 2: flip a single bit in ciphertext
    const flipped = new Uint8Array(decoded.envelopes[0]);
    flipped[flipped.length - 1] ^= 0x01;
    const tampered = {
      ...decoded,
      envelopes: [flipped, ...decoded.envelopes.slice(1)],
    };
    await expect(
      decryptEnvelope(tampered, 0, session.invites[0].code)
    ).rejects.toThrow();

    // Tamper 3: rename participant (AAD mismatch)
    const renamed = {
      ...decoded,
      participants: decoded.participants.map((p, i) =>
        i === 0 ? { ...p, name: 'Impostor' } : p
      ),
    };
    await expect(
      decryptEnvelope(renamed, 0, session.invites[0].code)
    ).rejects.toThrow();
  });
});
