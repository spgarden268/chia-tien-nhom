import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { roundBalances, settle, settleTrip, summarize } from '../settle';
import type { Transfer, Trip } from '../types';

const apply = (bal: Record<string, number>, ts: Transfer[]) => {
  const b = { ...bal };
  for (const t of ts) {
    b[t.from] += t.amount;
    b[t.to] -= t.amount;
  }
  return b;
};

const trip = (expenses: Trip['expenses'], names = ['Tom', 'Jill', 'Maria'], rounding: Trip['rounding'] = 1): Trip => ({
  v: 1, id: 'test1', name: 'T', currency: 'VND', rounding,
  members: names.map((n) => ({ id: n, name: n })),
  expenses, paidTransfers: [], updatedAt: 0, rev: 0,
});
const E = (payerId: string, amount: number, splitAmong: string[]) =>
  ({ id: Math.random().toString(36).slice(2, 8), title: '', amount, payerId, splitAmong, splitMode: 'equal' as const, date: '2026-12-16' });

describe('chốt sổ', () => {
  it('ví dụ Billzer (×100.000 đ)', () => {
    const t = trip([
      E('Tom', 2_000_000, ['Tom', 'Jill', 'Maria']),
      E('Tom', 2_200_000, ['Tom', 'Maria']),
      E('Jill', 3_040_000, ['Tom', 'Jill', 'Maria']),
      E('Maria', 3_455_000, ['Tom', 'Jill', 'Maria']),
    ]);
    const { transfers } = settleTrip(t);
    expect(transfers).toHaveLength(2);
    const byTo = Object.fromEntries(transfers.map((x) => [x.to, x]));
    expect(byTo.Tom.from).toBe('Maria');
    expect(Math.abs(byTo.Tom.amount - 268_333)).toBeLessThanOrEqual(1);
    expect(Math.abs(byTo.Jill.amount - 208_333)).toBeLessThanOrEqual(1);
  });

  it('A+6 B+4 C−4 D−3 E−3 → đúng 3 giao dịch (Billzer ra 4)', () => {
    const bal = { A: 6000, B: 4000, C: -4000, D: -3000, E: -3000 };
    const ts = settle(bal);
    expect(ts).toHaveLength(3);
    expect(Object.values(apply(bal, ts)).every((v) => v === 0)).toBe(true);
    expect(ts).toContainEqual({ from: 'C', to: 'B', amount: 4000 });
  });

  it('nhóm thử An/Bình/Chi khớp Billzer', () => {
    const t = trip(
      [E('An', 300_000, ['An', 'Binh', 'Chi']), E('An', 150_000, ['An', 'Binh', 'Chi']), E('Binh', 90_000, ['An', 'Binh'])],
      ['An', 'Binh', 'Chi'],
      1000,
    );
    const ts = settleTrip(t).transfers;
    expect(ts).toHaveLength(2);
    expect(ts).toContainEqual({ from: 'Chi', to: 'An', amount: 150_000 });
    expect(ts).toContainEqual({ from: 'Binh', to: 'An', amount: 105_000 });
  });

  it('không ai nợ ai', () => {
    expect(settle({ a: 0, b: 0 })).toEqual([]);
  });

  it('kết quả ổn định', () => {
    const bal = { A: 5, B: 5, C: -5, D: -5 };
    expect(settle(bal)).toEqual(settle({ ...bal }));
  });

  it('ngẫu nhiên: luôn tất toán đúng và ≤ n − 1 giao dịch', () => {
    fc.assert(
      fc.property(fc.array(fc.integer({ min: -50, max: 50 }), { minLength: 1, maxLength: 14 }), (xs) => {
        const vals = [...xs, -xs.reduce((a, b) => a + b, 0)].map((x) => x * 1000);
        const bal = Object.fromEntries(vals.map((v, i) => ['m' + i, v]));
        const ts = settle(bal);
        const nz = vals.filter((v) => v !== 0).length;
        expect(ts.length).toBeLessThanOrEqual(Math.max(0, nz - 1));
        expect(Object.values(apply(bal, ts)).every((v) => v === 0)).toBe(true);
        ts.forEach((t) => expect(t.amount).toBeGreaterThan(0));
      }),
      { numRuns: 1000 },
    );
  });

  it('nhóm lớn (25 người) vẫn tất toán đúng', () => {
    const vals = Array.from({ length: 24 }, (_, i) => ((i * 7919) % 97) * 1000 - 48_000);
    vals.push(-vals.reduce((a, b) => a + b, 0));
    const bal = Object.fromEntries(vals.map((v, i) => ['m' + i, v]));
    const ts = settle(bal);
    expect(Object.values(apply(bal, ts)).every((v) => v === 0)).toBe(true);
  });
});

describe('làm tròn số dư', () => {
  it('tổng vẫn bằng 0 sau khi làm tròn', () => {
    fc.assert(
      fc.property(fc.array(fc.integer({ min: -5_000_000, max: 5_000_000 }), { minLength: 1, maxLength: 12 }), fc.constantFrom(1000, 5000, 10000), (xs, unit) => {
        const vals = [...xs, -xs.reduce((a, b) => a + b, 0)];
        const bal = Object.fromEntries(vals.map((v, i) => ['m' + i, v]));
        const r = roundBalances(bal, unit);
        expect(Object.values(r).reduce((a, b) => a + b, 0)).toBe(0);
        for (const id in r) {
          expect(Math.abs(r[id] % unit)).toBe(0);
          expect(Math.abs(r[id] - bal[id])).toBeLessThanOrEqual(unit);
        }
      }),
    );
  });
});

describe('summarize', () => {
  it('đã chi / phải góp', () => {
    const s = summarize(trip([E('Tom', 300_000, ['Tom', 'Jill', 'Maria'])]));
    expect(s.Tom).toEqual({ paid: 300_000, share: 100_000, balance: 200_000 });
    expect(s.Jill.balance).toBe(-100_000);
  });
});
