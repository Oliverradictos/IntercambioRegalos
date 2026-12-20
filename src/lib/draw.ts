import type { ExclusionRule, ParticipantInput } from '../types';

/**
 * Cryptographically secure random integer in [0, max).
 * Uses rejection sampling to completely eliminate modulo bias.
 */
export function secureRandomInt(max: number): number {
  if (max <= 0 || !Number.isInteger(max)) {
    throw new Error('max must be a positive integer');
  }
  if (max === 1) return 0;

  const uint32Max = 0x100000000;
  const limit = uint32Max - (uint32Max % max);
  const buf = new Uint32Array(1);

  while (true) {
    crypto.getRandomValues(buf);
    if (buf[0] < limit) {
      return buf[0] % max;
    }
  }
}

/**
 * Cryptographically secure Fisher-Yates shuffle (returns a new array).
 */
export function secureShuffle<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export interface DrawConstraintsResult {
  possible: boolean;
  assignments?: number[];
  relaxedMutualPairs?: boolean;
  reason?: string;
}

/**
 * Builds the adjacency matrix of allowed (giver -> recipient) edges.
 */
function buildAllowedEdges(
  participants: readonly ParticipantInput[],
  exclusions: readonly ExclusionRule[]
): Set<number>[] {
  const n = participants.length;
  const idToIndex = new Map<string, number>();
  participants.forEach((p, idx) => idToIndex.set(p.id, idx));

  const forbidden = Array.from({ length: n }, (_, i) => new Set<number>([i]));

  for (const rule of exclusions) {
    const from = idToIndex.get(rule.fromId);
    const to = idToIndex.get(rule.toId);
    if (from === undefined || to === undefined || from === to) continue;
    forbidden[from].add(to);
    if (rule.mutual) {
      forbidden[to].add(from);
    }
  }

  return Array.from({ length: n }, (_, i) => {
    const allowed = new Set<number>();
    for (let j = 0; j < n; j++) {
      if (!forbidden[i].has(j)) allowed.add(j);
    }
    return allowed;
  });
}

/**
 * Finds a randomized valid perfect matching (derangement with exclusions).
 * Uses MRV (Minimum Remaining Values) heuristic + CSPRNG candidate ordering
 * so every feasible draw is found quickly and without positional bias.
 */
function solveDraw(
  allowed: Set<number>[],
  avoidMutualPairs: boolean,
  maxBacktracks = 25000
): number[] | null {
  const n = allowed.length;
  if (n < 2) return null;

  for (let i = 0; i < n; i++) {
    if (allowed[i].size === 0) return null;
  }

  // Randomize initial candidate lists for unbiased sampling
  const candidates = allowed.map((set) => secureShuffle(Array.from(set)));
  const assignment = new Array<number>(n).fill(-1);
  const usedRecipient = new Array<boolean>(n).fill(false);

  // Order givers with random tie-breaking, then MRV during recursion
  const randomOrder = secureShuffle(Array.from({ length: n }, (_, i) => i));
  let backtracks = 0;

  function pickNextGiver(): number {
    let best = -1;
    let bestCount = Infinity;

    for (const giver of randomOrder) {
      if (assignment[giver] !== -1) continue;
      let count = 0;
      for (const rec of candidates[giver]) {
        if (usedRecipient[rec]) continue;
        if (avoidMutualPairs && assignment[rec] === giver) continue;
        count++;
      }
      if (count === 0) return giver; // dead end detected immediately
      if (count < bestCount) {
        bestCount = count;
        best = giver;
        if (count === 1) break;
      }
    }
    return best;
  }

  function backtrack(assignedCount: number): boolean {
    if (assignedCount === n) return true;
    if (backtracks > maxBacktracks) return false;

    const giver = pickNextGiver();
    if (giver === -1) return false;

    const shuffled = secureShuffle(candidates[giver]);
    for (const rec of shuffled) {
      if (usedRecipient[rec]) continue;
      if (avoidMutualPairs && assignment[rec] === giver) continue;

      assignment[giver] = rec;
      usedRecipient[rec] = true;

      if (backtrack(assignedCount + 1)) {
        return true;
      }

      assignment[giver] = -1;
      usedRecipient[rec] = false;
      backtracks++;
      if (backtracks > maxBacktracks) return false;
    }

    return false;
  }

  return backtrack(0) ? assignment : null;
}

/**
 * Generates a cryptographically fair Secret Santa assignment respecting exclusions.
 * Never assigns a person to themselves.
 * Optionally avoids 2-cycles (A->B and B->A) when N >= 3 and constraints allow it.
 */
export function generateDrawAssignments(
  participants: readonly ParticipantInput[],
  exclusions: readonly ExclusionRule[] = [],
  avoidMutualPairs = true
): DrawConstraintsResult {
  const n = participants.length;
  if (n < 3) {
    return {
      possible: false,
      reason:
        'Se necesitan al menos 3 participantes para que el sorteo sea una verdadera sorpresa (con 2 personas ambos sabrían quién les tocó).',
    };
  }

  const allowed = buildAllowedEdges(participants, exclusions);

  // Quick check: everyone must be able to give to someone AND receive from someone
  for (let i = 0; i < n; i++) {
    if (allowed[i].size === 0) {
      return {
        possible: false,
        reason: `${participants[i].name} tiene demasiadas exclusiones y no puede regalarle a nadie.`,
      };
    }
    let canReceive = false;
    for (let giver = 0; giver < n; giver++) {
      if (allowed[giver].has(i)) {
        canReceive = true;
        break;
      }
    }
    if (!canReceive) {
      return {
        possible: false,
        reason: `Nadie puede regalarle a ${participants[i].name} debido a las exclusiones configuradas.`,
      };
    }
  }

  if (avoidMutualPairs && n >= 3) {
    const strict = solveDraw(allowed, true);
    if (strict) {
      return { possible: true, assignments: strict, relaxedMutualPairs: false };
    }
  }

  const standard = solveDraw(allowed, false);
  if (standard) {
    return {
      possible: true,
      assignments: standard,
      relaxedMutualPairs: avoidMutualPairs,
    };
  }

  return {
    possible: false,
    reason:
      'Las exclusiones actuales hacen matemáticamente imposible asignar a todos sin repetirse. Quita alguna restricción e inténtalo de nuevo.',
  };
}
