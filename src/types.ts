export type ThemeId = 'festivo' | 'fiesta' | 'elegante' | 'primavera';

export interface ParticipantInput {
  id: string;
  name: string;
  wishlist?: string;
}

export interface ExclusionRule {
  id: string;
  fromId: string;
  toId: string;
  mutual: boolean;
}

export interface EventConfig {
  title: string;
  date?: string;
  time?: string;
  location?: string;
  budgetMin?: string;
  budgetMax?: string;
  currency: string;
  rules?: string;
  organizerName?: string;
  theme: ThemeId;
  avoidMutualPairs: boolean;
}

export interface PublicParticipant {
  index: number;
  name: string;
  wishlist?: string;
}

export interface DecodedDraw {
  version: number;
  drawId: string;
  createdAt: number;
  seal: string;
  event: EventConfig;
  participants: PublicParticipant[];
  salt: Uint8Array;
  envelopes: Uint8Array[];
}

export interface ParticipantInvite {
  index: number;
  name: string;
  code: string;
  personalUrl: string;
  sent: boolean;
}

export interface OrganizerDrawSession {
  drawId: string;
  seal: string;
  createdAt: number;
  event: EventConfig;
  encodedDraw: string;
  shareUrl: string;
  invites: ParticipantInvite[];
  codesDestroyed?: boolean;
}
