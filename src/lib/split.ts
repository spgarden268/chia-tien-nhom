import type { Expense, Id } from './types';

/**
 * Phân bổ `amount` theo trọng số, kết quả là số nguyên và tổng luôn đúng bằng amount
 * (phương pháp phần dư lớn nhất; hoà thì ưu tiên người đứng trước).
 */
export function allocate(amount: number, weights: number[]): number[] {
  const total = weights.reduce((a, b) => a + b, 0);
  if (total <= 0) return weights.map(() => 0);
  const exact = weights.map((w) => (amount * w) / total);
  const out = exact.map(Math.floor);
  let rest = amount - out.reduce((a, b) => a + b, 0);
  const order = exact
    .map((x, i) => ({ i, frac: x - Math.floor(x) }))
    .sort((a, b) => b.frac - a.frac || a.i - b.i);
  for (let k = 0; rest > 0; k = (k + 1) % order.length, rest--) out[order[k].i]++;
  return out;
}

/** Phần phải góp của từng người cho một khoản chi. */
export function expenseShares(e: Expense): Record<Id, number> {
  const ids = e.splitAmong;
  let parts: number[];
  if (e.splitMode === 'exact') {
    parts = ids.map((id) => e.splitValues?.[id] ?? 0);
  } else if (e.splitMode === 'shares') {
    parts = allocate(e.amount, ids.map((id) => e.splitValues?.[id] ?? 1));
  } else {
    parts = allocate(e.amount, ids.map(() => 1));
  }
  const out: Record<Id, number> = {};
  ids.forEach((id, i) => (out[id] = (out[id] ?? 0) + parts[i]));
  return out;
}

/** Kiểm tra khoản chi chia theo số tiền có khớp tổng không. Trả về phần còn thiếu (+) / thừa (−). */
export function exactRemainder(e: Pick<Expense, 'amount' | 'splitAmong' | 'splitValues'>): number {
  const sum = e.splitAmong.reduce((a, id) => a + (e.splitValues?.[id] ?? 0), 0);
  return e.amount - sum;
}

export function isExpenseValid(e: Expense): boolean {
  if (e.splitAmong.length === 0 || e.amount <= 0) return false;
  if (e.splitMode === 'exact') return exactRemainder(e) === 0;
  if (e.splitMode === 'shares') return e.splitAmong.some((id) => (e.splitValues?.[id] ?? 1) > 0);
  return true;
}
