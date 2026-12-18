import { TripSchema, type Trip } from './types';

const LIST = 'ctn:trips';
const TRIP = (id: string) => `ctn:trip:${id}`;
const PREFS = 'ctn:prefs';

export interface TripSummary {
  id: string;
  name: string;
  memberCount: number;
  total: number;
  updatedAt: number;
}

function read<T>(key: string, fallback: T): T {
  try {
    const s = localStorage.getItem(key);
    return s ? (JSON.parse(s) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function listTrips(): TripSummary[] {
  return read<TripSummary[]>(LIST, []).sort((a, b) => b.updatedAt - a.updatedAt);
}

export function loadTrip(id: string): Trip | null {
  const raw = read<unknown>(TRIP(id), null);
  const r = TripSchema.safeParse(raw);
  return r.success ? r.data : null;
}

export function saveTrip(t: Trip) {
  localStorage.setItem(TRIP(t.id), JSON.stringify(t));
  const total = t.expenses.reduce((a, e) => a + e.amount, 0);
  const entry: TripSummary = { id: t.id, name: t.name, memberCount: t.members.length, total, updatedAt: t.updatedAt };
  const list = listTrips().filter((x) => x.id !== t.id);
  localStorage.setItem(LIST, JSON.stringify([entry, ...list]));
}

export function removeTrip(id: string) {
  localStorage.removeItem(TRIP(id));
  localStorage.setItem(LIST, JSON.stringify(listTrips().filter((x) => x.id !== id)));
}

export interface Prefs {
  lastPayer?: Record<string, string>; // tripId → memberId
  bankHintShown?: boolean;
}
export const getPrefs = () => read<Prefs>(PREFS, {});
export const setPrefs = (p: Prefs) => localStorage.setItem(PREFS, JSON.stringify({ ...getPrefs(), ...p }));

