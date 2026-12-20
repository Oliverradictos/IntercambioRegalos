import { describe, expect, it } from 'vitest';
import { generateDrawAssignments } from './draw';
import type { ExclusionRule, ParticipantInput } from '../types';

function makeParticipants(names: string[]): ParticipantInput[] {
  return names.map((name, i) => ({ id: `p${i}`, name }));
}

describe('generateDrawAssignments', () => {
  it('rejects fewer than 3 participants', () => {
    const res = generateDrawAssignments(makeParticipants(['Ana', 'Luis']));
    expect(res.possible).toBe(false);
    expect(res.reason).toContain('3');
  });

  it('produces valid derangements with zero self-assignments across 500 runs', () => {
    const people = makeParticipants(['Ana', 'Luis', 'Sofía', 'Mateo', 'Clara', 'Diego']);
    for (let run = 0; run < 500; run++) {
      const res = generateDrawAssignments(people, [], true);
      expect(res.possible).toBe(true);
      const a = res.assignments!;
      expect(a).toHaveLength(people.length);

      // Every participant receives exactly once
      const uniqueRecipients = new Set(a);
      expect(uniqueRecipients.size).toBe(people.length);

      for (let i = 0; i < people.length; i++) {
        // Never draws self
        expect(a[i]).not.toBe(i);
        // No mutual 2-cycles when avoidMutualPairs is true and feasible
        expect(a[a[i]]).not.toBe(i);
      }
    }
  });

  it('respects mutual and directional exclusions strictly', () => {
    const people = makeParticipants(['Ana', 'Luis', 'Sofía', 'Mateo', 'Clara', 'Diego']);
    const exclusions: ExclusionRule[] = [
      { id: 'e1', fromId: 'p0', toId: 'p1', mutual: true }, // Ana <-> Luis
      { id: 'e2', fromId: 'p2', toId: 'p3', mutual: true }, // Sofía <-> Mateo
      { id: 'e3', fromId: 'p4', toId: 'p5', mutual: false }, // Clara -/-> Diego
    ];

    for (let run = 0; run < 200; run++) {
      const res = generateDrawAssignments(people, exclusions, true);
      expect(res.possible).toBe(true);
      const a = res.assignments!;
      expect(a[0]).not.toBe(1);
      expect(a[1]).not.toBe(0);
      expect(a[2]).not.toBe(3);
      expect(a[3]).not.toBe(2);
      expect(a[4]).not.toBe(5);
    }
  });

  it('relaxes mutual pair avoidance gracefully when constraints force a 2-cycle', () => {
    // 4 people where (0,1) excluded and (2,3) excluded -> wait, actually (0,2) and (0,3) excluded means 0 MUST give to 1,
    // and if (1,2) and (1,3) excluded, 1 MUST give to 0 -> forced 2-cycle (0<->1) and (2<->3)
    const people = makeParticipants(['A', 'B', 'C', 'D']);
    const exclusions: ExclusionRule[] = [
      { id: 'e1', fromId: 'p0', toId: 'p2', mutual: true },
      { id: 'e2', fromId: 'p0', toId: 'p3', mutual: true },
      { id: 'e3', fromId: 'p1', toId: 'p2', mutual: true },
      { id: 'e4', fromId: 'p1', toId: 'p3', mutual: true },
    ];
    const res = generateDrawAssignments(people, exclusions, true);
    expect(res.possible).toBe(true);
    expect(res.relaxedMutualPairs).toBe(true);
    expect(res.assignments).toEqual([1, 0, 3, 2]);
  });

  it('detects mathematically impossible exclusions cleanly', () => {
    const people = makeParticipants(['Ana', 'Luis', 'Sofía']);
    const exclusions: ExclusionRule[] = [
      { id: 'e1', fromId: 'p0', toId: 'p1', mutual: false },
      { id: 'e2', fromId: 'p0', toId: 'p2', mutual: false },
    ];
    const res = generateDrawAssignments(people, exclusions, true);
    expect(res.possible).toBe(false);
    expect(res.reason).toContain('Ana');
  });
});
