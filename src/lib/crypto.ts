import { deflateSync, inflateSync } from 'fflate';
import { generateDrawAssignments, secureRandomInt } from './draw';
import type {
  DecodedDraw,
  EventConfig,
  ExclusionRule,
  OrganizerDrawSession,
  ParticipantInput,
  ParticipantInvite,
  PublicParticipant,
  ThemeId,
} from '../types';

export const CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
export const CODE_LENGTH = 6;
export const PBKDF2_ITERATIONS = 150_000;
export const DRAW_SALT_BYTES = 16;
export const ENVELOPE_IV_BYTES = 12;
export const ENVELOPE_PLAINTEXT_BYTES = 16;
export const ENVELOPE_GCM_TAG_BYTES = 16;
export const ENVELOPE_TOTAL_BYTES =
  ENVELOPE_IV_BYTES + ENVELOPE_PLAINTEXT_BYTES + ENVELOPE_GCM_TAG_BYTES; // 44 bytes

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function fromBase64Url(str: string): Uint8Array {
  const clean = str.trim().replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (clean.length % 4)) % 4;
  const padded = clean + '='.repeat(padLen);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function generateSecretCode(): string {
  let raw = '';
  for (let i = 0; i < CODE_LENGTH; i++) {
    raw += CODE_ALPHABET[secureRandomInt(CODE_ALPHABET.length)];
  }
  return `${raw.slice(0, 3)}-${raw.slice(3, 6)}`;
}

export function formatSecretCode(input: string): string {
  const clean = normalizeSecretCode(input);
  if (clean.length <= 3) return clean;
  return `${clean.slice(0, 3)}-${clean.slice(3, 6)}`;
}

export function normalizeSecretCode(input: string): string {
  return input
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, CODE_LENGTH);
}

function generateDrawId(): string {
  let id = '';
  for (let i = 0; i < 8; i++) {
    id += CODE_ALPHABET[secureRandomInt(CODE_ALPHABET.length)];
  }
  return id;
}

function buildParticipantSalt(drawSalt: Uint8Array, participantIndex: number): Uint8Array<ArrayBuffer> {
  const domain = encoder.encode('sobre-secreto-v1');
  const salt = new Uint8Array(new ArrayBuffer(drawSalt.length + 2 + domain.length));
  salt.set(drawSalt, 0);
  salt[drawSalt.length] = (participantIndex >> 8) & 0xff;
  salt[drawSalt.length + 1] = participantIndex & 0xff;
  salt.set(domain, drawSalt.length + 2);
  return salt;
}

function buildEnvelopeAAD(
  drawId: string,
  participantIndex: number,
  participantName: string
): Uint8Array<ArrayBuffer> {
  const bytes = encoder.encode(`sobre-v1|${drawId}|${participantIndex}|${participantName}`);
  const copy = new Uint8Array(new ArrayBuffer(bytes.length));
  copy.set(bytes);
  return copy;
}

async function deriveAesKey(
  secretCode: string,
  drawSalt: Uint8Array,
  participantIndex: number
): Promise<CryptoKey> {
  const normalized = normalizeSecretCode(secretCode);
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(normalized),
    'PBKDF2',
    false,
    ['deriveKey']
  );

  const salt = buildParticipantSalt(drawSalt, participantIndex);

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    {
      name: 'AES-GCM',
      length: 256,
    },
    false,
    ['encrypt', 'decrypt']
  );
}

async function encryptEnvelope(
  recipientIndex: number,
  secretCode: string,
  drawSalt: Uint8Array,
  drawId: string,
  participantIndex: number,
  participantName: string
): Promise<Uint8Array> {
  const key = await deriveAesKey(secretCode, drawSalt, participantIndex);
  const iv = new Uint8Array(new ArrayBuffer(ENVELOPE_IV_BYTES));
  crypto.getRandomValues(iv);

  // Constant 16-byte plaintext (2-byte recipient index + 14 random padding bytes)
  // prevents ciphertext length from ever leaking recipient name length.
  const plaintext = new Uint8Array(new ArrayBuffer(ENVELOPE_PLAINTEXT_BYTES));
  crypto.getRandomValues(plaintext);
  plaintext[0] = (recipientIndex >> 8) & 0xff;
  plaintext[1] = recipientIndex & 0xff;

  const aad = buildEnvelopeAAD(drawId, participantIndex, participantName);

  const cipherBuf = await crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv,
      additionalData: aad,
      tagLength: ENVELOPE_GCM_TAG_BYTES * 8,
    },
    key,
    plaintext
  );

  const cipherBytes = new Uint8Array(cipherBuf);
  const envelope = new Uint8Array(ENVELOPE_TOTAL_BYTES);
  envelope.set(iv, 0);
  envelope.set(cipherBytes, ENVELOPE_IV_BYTES);
  return envelope;
}

export async function decryptEnvelope(
  draw: DecodedDraw,
  participantIndex: number,
  secretCode: string
): Promise<PublicParticipant> {
  const participant = draw.participants[participantIndex];
  const envelope = draw.envelopes[participantIndex];
  if (!participant || !envelope || envelope.length !== ENVELOPE_TOTAL_BYTES) {
    throw new Error('Sobre inválido o corrupto.');
  }

  const normalized = normalizeSecretCode(secretCode);
  if (normalized.length !== CODE_LENGTH) {
    throw new Error('El código secreto debe tener 6 caracteres.');
  }

  const key = await deriveAesKey(normalized, draw.salt, participantIndex);
  const iv = new Uint8Array(new ArrayBuffer(ENVELOPE_IV_BYTES));
  iv.set(envelope.subarray(0, ENVELOPE_IV_BYTES));

  const ciphertext = new Uint8Array(new ArrayBuffer(envelope.length - ENVELOPE_IV_BYTES));
  ciphertext.set(envelope.subarray(ENVELOPE_IV_BYTES));

  const aad = buildEnvelopeAAD(draw.drawId, participantIndex, participant.name);

  let plainBuf: ArrayBuffer;
  try {
    plainBuf = await crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv,
        additionalData: aad,
        tagLength: ENVELOPE_GCM_TAG_BYTES * 8,
      },
      key,
      ciphertext
    );
  } catch {
    throw new Error('Código secreto incorrecto. Verifica que elegiste tu nombre y escribiste bien tu clave.');
  }

  const plain = new Uint8Array(plainBuf);
  if (plain.length !== ENVELOPE_PLAINTEXT_BYTES) {
    throw new Error('Integridad del sobre comprometida.');
  }

  const recipientIndex = (plain[0] << 8) | plain[1];
  const recipient = draw.participants[recipientIndex];
  if (!recipient || recipientIndex === participantIndex) {
    throw new Error('Asignación inválida detectada.');
  }

  return recipient;
}

interface CompactPayload {
  v: 1;
  id: string;
  ts: number;
  e: {
    t: string;
    d?: string;
    tm?: string;
    l?: string;
    b1?: string;
    b2?: string;
    c: string;
    r?: string;
    o?: string;
    th: ThemeId;
  };
  p: Array<{ n: string; w?: string }>;
  s: string;
  x: string;
}

async function computeSeal(rawJsonBytes: Uint8Array): Promise<string> {
  const copy = new Uint8Array(new ArrayBuffer(rawJsonBytes.length));
  copy.set(rawJsonBytes);
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', copy));
  const hex = Array.from(digest.subarray(0, 4))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
  return `${hex.slice(0, 4)}-${hex.slice(4, 8)}`;
}

export function buildDrawUrls(baseOriginAndPath: string, encodedDraw: string) {
  const cleanBase = baseOriginAndPath.split('#')[0].split('?')[0];
  const shareUrl = `${cleanBase}#/s/${encodedDraw}`;
  const buildPersonalUrl = (participantIndex: number, code: string) =>
    `${cleanBase}#/s/${encodedDraw}?p=${participantIndex}&k=${encodeURIComponent(
      normalizeSecretCode(code)
    )}`;
  return { shareUrl, buildPersonalUrl };
}

/**
 * Creates a cryptographically sealed Secret Santa draw.
 * Plaintext assignments exist ONLY inside this function's local scope and are never returned.
 */
export async function createEncryptedDraw(
  event: EventConfig,
  participants: readonly ParticipantInput[],
  exclusions: readonly ExclusionRule[],
  baseUrl: string
): Promise<{
  session: OrganizerDrawSession;
  relaxedMutualPairs: boolean;
}> {
  const cleanedParticipants: ParticipantInput[] = participants.map((p) => ({
    id: p.id,
    name: p.name.trim(),
    wishlist: p.wishlist?.trim() || undefined,
  }));

  const result = generateDrawAssignments(
    cleanedParticipants,
    exclusions,
    event.avoidMutualPairs
  );

  if (!result.possible || !result.assignments) {
    throw new Error(result.reason || 'No se pudo generar un sorteo válido.');
  }

  const drawId = generateDrawId();
  const createdAt = Math.floor(Date.now() / 1000);
  const drawSalt = new Uint8Array(DRAW_SALT_BYTES);
  crypto.getRandomValues(drawSalt);

  // Generate unique secret codes per participant
  const codes = cleanedParticipants.map(() => generateSecretCode());

  // Encrypt each envelope independently (in parallel for speed)
  const envelopes = await Promise.all(
    cleanedParticipants.map((giver, giverIdx) =>
      encryptEnvelope(
        result.assignments![giverIdx],
        codes[giverIdx],
        drawSalt,
        drawId,
        giverIdx,
        giver.name
      )
    )
  );

  // Immediately clear plaintext assignments array
  result.assignments.fill(-1);

  // Concatenate fixed-width 44-byte envelopes
  const packedEnvelopes = new Uint8Array(envelopes.length * ENVELOPE_TOTAL_BYTES);
  envelopes.forEach((env, idx) => {
    packedEnvelopes.set(env, idx * ENVELOPE_TOTAL_BYTES);
  });

  const payload: CompactPayload = {
    v: 1,
    id: drawId,
    ts: createdAt,
    e: {
      t: event.title.trim() || 'Intercambio de Regalos',
      ...(event.date?.trim() ? { d: event.date.trim() } : {}),
      ...(event.time?.trim() ? { tm: event.time.trim() } : {}),
      ...(event.location?.trim() ? { l: event.location.trim() } : {}),
      ...(event.budgetMin?.trim() ? { b1: event.budgetMin.trim() } : {}),
      ...(event.budgetMax?.trim() ? { b2: event.budgetMax.trim() } : {}),
      c: event.currency || '$',
      ...(event.rules?.trim() ? { r: event.rules.trim() } : {}),
      ...(event.organizerName?.trim() ? { o: event.organizerName.trim() } : {}),
      th: event.theme || 'festivo',
    },
    p: cleanedParticipants.map((p) =>
      p.wishlist ? { n: p.name, w: p.wishlist } : { n: p.name }
    ),
    s: toBase64Url(drawSalt),
    x: toBase64Url(packedEnvelopes),
  };

  const rawJson = encoder.encode(JSON.stringify(payload));
  const seal = await computeSeal(rawJson);
  const compressed = deflateSync(rawJson, { level: 9 });
  const encodedDraw = toBase64Url(compressed);

  const { shareUrl, buildPersonalUrl } = buildDrawUrls(baseUrl, encodedDraw);

  const invites: ParticipantInvite[] = cleanedParticipants.map((p, idx) => ({
    index: idx,
    name: p.name,
    code: codes[idx],
    personalUrl: buildPersonalUrl(idx, codes[idx]),
    sent: false,
  }));

  return {
    session: {
      drawId,
      seal,
      createdAt,
      event: {
        ...event,
        title: payload.e.t,
      },
      encodedDraw,
      shareUrl,
      invites,
    },
    relaxedMutualPairs: Boolean(result.relaxedMutualPairs),
  };
}

export async function decodeDrawPayload(encodedDraw: string): Promise<DecodedDraw> {
  if (!encodedDraw || encodedDraw.length < 16) {
    throw new Error('El enlace del sorteo está incompleto o dañado.');
  }

  let rawJson: Uint8Array;
  try {
    const compressed = fromBase64Url(encodedDraw);
    rawJson = inflateSync(compressed);
  } catch {
    throw new Error(
      'No se pudo leer el enlace del sorteo. Asegúrate de haber copiado el enlace completo sin cortes.'
    );
  }

  let payload: CompactPayload;
  try {
    payload = JSON.parse(decoder.decode(rawJson)) as CompactPayload;
  } catch {
    throw new Error('El formato del sorteo no es válido o fue modificado.');
  }

  if (
    payload.v !== 1 ||
    !payload.id ||
    !payload.e?.t ||
    !Array.isArray(payload.p) ||
    payload.p.length < 3 ||
    typeof payload.s !== 'string' ||
    typeof payload.x !== 'string'
  ) {
    throw new Error('Este enlace de sorteo está dañado o incompleto.');
  }

  const salt = fromBase64Url(payload.s);
  const packed = fromBase64Url(payload.x);

  if (
    salt.length !== DRAW_SALT_BYTES ||
    packed.length !== payload.p.length * ENVELOPE_TOTAL_BYTES
  ) {
    throw new Error('Integridad criptográfica inválida: el enlace fue alterado o cortado.');
  }

  const envelopes: Uint8Array[] = [];
  for (let i = 0; i < payload.p.length; i++) {
    const start = i * ENVELOPE_TOTAL_BYTES;
    envelopes.push(packed.subarray(start, start + ENVELOPE_TOTAL_BYTES));
  }

  const seal = await computeSeal(rawJson);

  const validThemes: ThemeId[] = ['festivo', 'fiesta', 'elegante', 'primavera'];
  const theme: ThemeId = validThemes.includes(payload.e.th) ? payload.e.th : 'festivo';

  return {
    version: payload.v,
    drawId: payload.id,
    createdAt: payload.ts || 0,
    seal,
    event: {
      title: payload.e.t,
      date: payload.e.d,
      time: payload.e.tm,
      location: payload.e.l,
      budgetMin: payload.e.b1,
      budgetMax: payload.e.b2,
      currency: payload.e.c || '$',
      rules: payload.e.r,
      organizerName: payload.e.o,
      theme,
      avoidMutualPairs: true,
    },
    participants: payload.p.map((item, idx) => ({
      index: idx,
      name: item.n,
      wishlist: item.w,
    })),
    salt,
    envelopes,
  };
}
