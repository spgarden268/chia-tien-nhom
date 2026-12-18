import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { allocate, expenseShares, exactRemainder } from '../split';
import type { Expense } from '../types';

const exp = (p: Partial<Expense>): Expense => ({
  id: 'e', title: '', amount: 100_000, payerId: 'a', splitAmong: ['a', 'b', 'c'],
  splitMode: 'equal', date: '2026-12-16', ...p,
});

describe('chia', () => {
  it('chia đều 100.000 cho 3 người không lệch đồng nào', () => {
    expect(expenseShares(exp({}))).toEqual({ a: 33_334, b: 33_333, c: 33_333 });
  });
  it('chia theo suất', () => {
    const s = expenseShares(exp({ amount: 300_000, splitMode: 'shares', splitValues: { a: 2, b: 1, c: 0 } }));
    expect(s).toEqual({ a: 200_000, b: 100_000, c: 0 });
  });
  it('chia theo số tiền', () => {
    const e = exp({ splitMode: 'exact', splitValues: { a: 50_000, b: 30_000, c: 20_000 } });
    expect(expenseShares(e)).toEqual({ a: 50_000, b: 30_000, c: 20_000 });
    expect(exactRemainder(e)).toBe(0);
    expect(exactRemainder({ ...e, splitValues: { a: 50_000 } })).toBe(50_000);
  });
  it('allocate luôn cộng lại đúng bằng tổng', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 1e10 }), fc.array(fc.integer({ min: 1, max: 20 }), { minLength: 1, maxLength: 30 }), (amount, w) => {
        const parts = allocate(amount, w);
        expect(parts.reduce((a, b) => a + b, 0)).toBe(amount);
        parts.forEach((p) => expect(Number.isInteger(p) && p >= 0).toBe(true));
      }),
    );
  });
});

import { guessCategory } from '../types';
describe('đoán loại khoản chi', () => {
  it.each([
    ['Lẩu gà lá é', 'food'],
    ['Cafe Túi Mơ To', 'coffee'],
    ['Homestay 2 đêm', 'stay'],
    ['Thuê xe máy', 'move'],
    ['Vé thác Datanla', 'ticket'],
    ['Quà lưu niệm', undefined],
  ])('%s → %s', (t, c) => expect(guessCategory(t)).toBe(c));
});
