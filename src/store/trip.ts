import { create } from 'zustand';
import type { Trip } from '../lib/types';
import { saveTrip } from '../lib/storage';
import { encodeTrip } from '../lib/share';

export interface Toast {
  id: number;
  text: string;
  action?: { label: string; run: () => void };
}

interface State {
  trip: Trip | null;
  isExample: boolean;
  toasts: Toast[];
  open: (t: Trip, opts?: { example?: boolean }) => void;
  close: () => void;
  /** Sửa chuyến đi hiện tại; tự tăng rev, lưu máy và cập nhật link. */
  update: (recipe: (t: Trip) => Trip) => void;
  toast: (text: string, action?: Toast['action'], ms?: number) => void;
  dismiss: (id: number) => void;
}

let toastSeq = 0;
let saveTimer: ReturnType<typeof setTimeout> | undefined;

function persist(t: Trip) {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveTrip(t);
    history.replaceState(null, '', `#data=${encodeTrip(t)}`);
  }, 300);
}

export const useTrip = create<State>((set, get) => ({
  trip: null,
  isExample: false,
  toasts: [],
  open: (t, opts) => {
    set({ trip: t, isExample: !!opts?.example });
    if (!opts?.example) {
      saveTrip(t);
      history.replaceState(null, '', `#data=${encodeTrip(t)}`);
    }
  },
  close: () => {
    clearTimeout(saveTimer);
    const { trip, isExample } = get();
    if (trip && !isExample) saveTrip(trip);
    set({ trip: null, isExample: false });
  },
  update: (recipe) => {
    const cur = get().trip;
    if (!cur) return;
    const next = { ...recipe(cur), rev: cur.rev + 1, updatedAt: Date.now() };
    set({ trip: next });
    if (!get().isExample) persist(next);
  },
  toast: (text, action, ms = 5000) => {
    const id = ++toastSeq;
    set((s) => ({ toasts: [...s.toasts, { id, text, action }] }));
    setTimeout(() => get().dismiss(id), ms);
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

/** Lưu ngay (khi rời trang). */
export function flushSave() {
  const { trip, isExample } = useTrip.getState();
  if (trip && !isExample) {
    clearTimeout(saveTimer);
    saveTrip(trip);
    history.replaceState(null, '', `#data=${encodeTrip(trip)}`);
  }
}

/** Huỷ lần lưu đang chờ (khi xoá chuyến). */
export function cancelPendingSave() {
  clearTimeout(saveTimer);
}
