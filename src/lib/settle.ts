import { expenseShares } from './split';
import { roundTo } from './money';
import type { Id, Transfer, Trip } from './types';

export interface MemberSummary {
  paid: number;
  share: number;
  balance: number; // > 0 còn nhận, < 0 còn trả
}

/** Đã chi, phải góp, số dư của từng thành viên (số nguyên đồng, chưa làm tròn). */
export function summarize(trip: Pick<Trip, 'members' | 'expenses'>): Record<Id, MemberSummary> {
  const out: Record<Id, MemberSummary> = {};
  for (const m of trip.members) out[m.id] = { paid: 0, share: 0, balance: 0 };
  for (const e of trip.expenses) {
    if (out[e.payerId]) out[e.payerId].paid += e.amount;
    const shares = expenseShares(e);
    for (const id in shares) if (out[id]) out[id].share += shares[id];
  }
  for (const id in out) out[id].balance = out[id].paid - out[id].share;
  return out;
}

/**
 * Làm tròn số dư đến `unit`, rồi sửa sai lệch để tổng vẫn bằng 0.
 * Người có phần làm tròn "lợi" nhiều nhất sẽ bị chỉnh trước.
 */
export function roundBalances(bal: Record<Id, number>, unit: number): Record<Id, number> {
  const ids = Object.keys(bal);
  const out: Record<Id, number> = {};
  for (const id of ids) out[id] = roundTo(bal[id], unit);
  if (unit <= 1) return out;
  let diff = ids.reduce((a, id) => a + out[id], 0); // bội số của unit
  while (diff !== 0) {
    const step = diff > 0 ? -unit : unit;
    // chọn người mà việc chỉnh làm lệch so với số thật ít nhất
    let best = ids[0];
    let bestErr = Infinity;
    for (const id of ids) {
      const err = Math.abs(out[id] + step - bal[id]);
      if (err < bestErr) {
        bestErr = err;
        best = id;
      }
    }
    out[best] += step;
    diff += step;
  }
  return out;
}

/** Số người tối đa chạy DP tối ưu tuyệt đối (O(n·2^n)). */
export const OPTIMAL_LIMIT = 18;

/**
 * Tìm danh sách chuyển khoản ít nhất để mọi số dư về 0.
 * - n ≤ OPTIMAL_LIMIT: tối ưu tuyệt đối = n − (số nhóm con tổng 0 nhiều nhất).
 * - n lớn hơn: ghép cặp bằng nhau rồi tham lam (≤ n − 1 giao dịch).
 * `order` là thứ tự thành viên để kết quả ổn định.
 */
export function settle(bal: Record<Id, number>, order: Id[] = Object.keys(bal)): Transfer[] {
  const ids = order.filter((id) => bal[id] !== undefined && bal[id] !== 0);
  const sum = ids.reduce((a, id) => a + bal[id], 0);
  if (sum !== 0) throw new Error(`Tổng số dư phải bằng 0 (đang là ${sum})`);
  if (ids.length === 0) return [];

  const groups = ids.length <= OPTIMAL_LIMIT ? zeroSumGroups(ids, bal) : pairThenRest(ids, bal);
  const out: Transfer[] = [];
  for (const g of groups) out.push(...greedy(g, bal, order));
  return out;
}

/** Chia các id thành số nhóm con tổng 0 nhiều nhất (DP trên bitmask). */
function zeroSumGroups(ids: Id[], bal: Record<Id, number>): Id[][] {
  const n = ids.length;
  const full = (1 << n) - 1;
  const sum = new Float64Array(1 << n);
  const dp = new Int8Array(1 << n);
  for (let mask = 1; mask <= full; mask++) {
    const low = mask & -mask;
    const i = 31 - Math.clz32(low);
    sum[mask] = sum[mask ^ low] + bal[ids[i]];
    let best = 0;
    for (let rest = mask; rest; rest &= rest - 1) {
      const b = rest & -rest;
      const v = dp[mask ^ b];
      if (v > best) best = v;
    }
    dp[mask] = best + (sum[mask] === 0 ? 1 : 0);
  }
  // truy vết thứ tự loại phần tử
  const seq: number[] = [];
  let mask = full;
  while (mask) {
    const bonus = sum[mask] === 0 ? 1 : 0;
    let pick = -1;
    for (let i = n - 1; i >= 0; i--) {
      const b = 1 << i;
      if (mask & b && dp[mask ^ b] + bonus === dp[mask]) {
        pick = i;
        break;
      }
    }
    seq.unshift(pick);
    mask ^= 1 << pick;
  }
  // cắt thành nhóm ở những chỗ tổng tiền tố = 0
  const groups: Id[][] = [];
  let cur: Id[] = [];
  let acc = 0;
  for (const i of seq) {
    cur.push(ids[i]);
    acc += bal[ids[i]];
    if (acc === 0) {
      groups.push(cur);
      cur = [];
    }
  }
  return groups;
}

function pairThenRest(ids: Id[], bal: Record<Id, number>): Id[][] {
  const groups: Id[][] = [];
  const used = new Set<Id>();
  for (const a of ids) {
    if (used.has(a) || bal[a] <= 0) continue;
    const b = ids.find((x) => !used.has(x) && bal[x] === -bal[a]);
    if (b) {
      used.add(a).add(b);
      groups.push([a, b]);
    }
  }
  const rest = ids.filter((x) => !used.has(x));
  if (rest.length) groups.push(rest);
  return groups;
}

/** Tham lam: người nợ nhiều nhất trả người được nhận nhiều nhất. */
function greedy(group: Id[], bal: Record<Id, number>, order: Id[]): Transfer[] {
  const rank = (id: Id) => order.indexOf(id);
  const left = new Map(group.map((id) => [id, bal[id]]));
  const out: Transfer[] = [];
  for (;;) {
    let debtor: Id | null = null;
    let creditor: Id | null = null;
    for (const [id, v] of left) {
      if (v < 0 && (debtor === null || v < left.get(debtor)! || (v === left.get(debtor)! && rank(id) < rank(debtor))))
        debtor = id;
      if (v > 0 && (creditor === null || v > left.get(creditor)! || (v === left.get(creditor)! && rank(id) < rank(creditor))))
        creditor = id;
    }
    if (debtor === null || creditor === null) break;
    const x = Math.min(-left.get(debtor)!, left.get(creditor)!);
    out.push({ from: debtor, to: creditor, amount: x });
    left.set(debtor, left.get(debtor)! + x);
    left.set(creditor, left.get(creditor)! - x);
  }
  return out;
}

/** Toàn bộ quy trình chốt sổ cho một chuyến đi. */
export function settleTrip(trip: Trip) {
  const summary = summarize(trip);
  const raw: Record<Id, number> = {};
  for (const id in summary) raw[id] = summary[id].balance;
  const rounded = roundBalances(raw, trip.rounding);
  const order = trip.members.map((m) => m.id);
  return { summary, rounded, transfers: settle(rounded, order) };
}

export const transferKey = (t: Transfer) => `${t.from}>${t.to}:${t.amount}`;
