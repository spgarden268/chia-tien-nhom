import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string';
import { TripSchema, type Expense, type Member, type Trip } from './types';

/*
 * Dạng gọn để nhét vào URL: mảng thay cho object, bỏ trường rỗng.
 * m: [id, name, bin?, acc?, holder?]
 * e: [id, title, amount, payerId, splitAmong (nối bằng ","), mode(0/1/2), values?, date, cat?, note?]
 */
const MODES = ['equal', 'exact', 'shares'] as const;
const CATS = ['food', 'stay', 'move', 'ticket', 'coffee', 'other'] as const;

type Packed = {
  v: 1;
  i: string;
  n: string;
  r: number;
  w?: 1;
  m: (string | undefined)[][];
  e: unknown[][];
  p?: string[];
  u: number;
  rv: number;
};

function trimEnd<T>(arr: T[]): T[] {
  const a = [...arr];
  while (a.length && (a[a.length - 1] === undefined || a[a.length - 1] === '')) a.pop();
  return a;
}

export function pack(t: Trip): Packed {
  return {
    v: 1,
    i: t.id,
    n: t.name,
    r: t.rounding,
    ...(t.rawInput ? { w: 1 as const } : {}),
    m: t.members.map((m) => trimEnd([m.id, m.name, m.bank?.bin, m.bank?.acc, m.bank?.holder])),
    e: t.expenses.map((e) =>
      trimEnd<unknown>([
        e.id,
        e.title,
        e.amount,
        e.payerId,
        e.splitAmong.join(','),
        MODES.indexOf(e.splitMode),
        e.splitMode === 'equal' || !e.splitValues ? '' : e.splitValues,
        e.date,
        e.category ? CATS.indexOf(e.category) : '',
        e.note ?? '',
      ]),
    ),
    ...(t.paidTransfers.length ? { p: t.paidTransfers } : {}),
    u: t.updatedAt,
    rv: t.rev,
  };
}

export function unpack(p: Packed): Trip {
  const members: Member[] = p.m.map(([id, name, bin, acc, holder]) => ({
    id: id!,
    name: name!,
    ...(bin && acc ? { bank: { bin, acc, ...(holder ? { holder } : {}) } } : {}),
  }));
  const expenses: Expense[] = p.e.map((row) => {
    const [id, title, amount, payerId, among, mode, values, date, cat, note] = row as [
      string, string, number, string, string, number, Record<string, number> | '' | undefined, string, number | '' | undefined, string | undefined,
    ];
    return {
      id,
      title: title ?? '',
      amount,
      payerId,
      splitAmong: String(among ?? '').split(',').filter(Boolean),
      splitMode: MODES[mode ?? 0] ?? 'equal',
      ...(values && typeof values === 'object' ? { splitValues: values } : {}),
      date,
      ...(typeof cat === 'number' && CATS[cat] ? { category: CATS[cat] } : {}),
      ...(note ? { note } : {}),
    };
  });
  return TripSchema.parse({
    v: 1,
    id: p.i,
    name: p.n ?? '',
    currency: 'VND',
    rounding: p.r,
    ...(p.w ? { rawInput: true } : {}),
    members,
    expenses,
    paidTransfers: p.p ?? [],
    updatedAt: p.u,
    rev: p.rv,
  });
}

export function encodeTrip(t: Trip): string {
  return compressToEncodedURIComponent(JSON.stringify(pack(t)));
}

export class BadLinkError extends Error {}

export function decodeTrip(s: string): Trip {
  const json = decompressFromEncodedURIComponent(s);
  if (!json) throw new BadLinkError('Không giải nén được dữ liệu');
  try {
    return unpack(JSON.parse(json));
  } catch (e) {
    throw new BadLinkError(e instanceof Error ? e.message : 'Dữ liệu không hợp lệ');
  }
}

export function shareUrl(t: Trip, base = location.origin + location.pathname): string {
  return `${base}#data=${encodeTrip(t)}`;
}

/** Gộp hai bản: hợp khoản chi/thành viên theo id, trùng id thì lấy bên mới hơn. */
export function mergeTrips(a: Trip, b: Trip): Trip {
  const [older, newer] = a.updatedAt <= b.updatedAt ? [a, b] : [b, a];
  const byId = <T extends { id: string }>(x: T[], y: T[]) => {
    const map = new Map(x.map((i) => [i.id, i]));
    for (const i of y) map.set(i.id, i);
    return [...map.values()];
  };
  return {
    ...newer,
    members: byId(older.members, newer.members),
    expenses: byId(older.expenses, newer.expenses).sort((p, q) => p.date.localeCompare(q.date)),
    paidTransfers: [...new Set([...older.paidTransfers, ...newer.paidTransfers])],
    rev: Math.max(a.rev, b.rev) + 1,
    updatedAt: Date.now(),
  };
}

export function sameContent(a: Trip, b: Trip): boolean {
  const strip = (t: Trip) => JSON.stringify({ ...pack(t), u: 0, rv: 0 });
  return strip(a) === strip(b);
}
