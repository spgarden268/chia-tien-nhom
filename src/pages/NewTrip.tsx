import { useState } from 'react';
import { randomId } from '../lib/ids';
import { encodeTrip } from '../lib/share';
import { saveTrip } from '../lib/storage';
import type { Trip } from '../lib/types';

export default function NewTrip() {
  const [name, setName] = useState('');
  const [names, setNames] = useState<string[]>([]);
  const [draft, setDraft] = useState('');

  const add = (raw: string) => {
    const parts = raw.split(/[,\n;]/).map((s) => s.trim()).filter(Boolean);
    if (!parts.length) return;
    setNames((cur) => {
      const next = [...cur];
      for (const p of parts) if (!next.some((x) => x.toLowerCase() === p.toLowerCase())) next.push(p.slice(0, 40));
      return next;
    });
    setDraft('');
  };

  const all = draft.trim() ? [...names, ...draft.split(/[,\n;]/).map((s) => s.trim()).filter(Boolean)] : names;
  const ok = all.length >= 2;

  const start = () => {
    if (!ok) return;
    const trip: Trip = {
      v: 1,
      id: randomId(10),
      name: name.trim() || 'Chuyến đi',
      currency: 'VND',
      rounding: 1000,
      members: [...new Set(all)].map((n) => ({ id: randomId(), name: n.slice(0, 40) })),
      expenses: [],
      paidTransfers: [],
      updatedAt: Date.now(),
      rev: 0,
    };
    saveTrip(trip);
    location.hash = `data=${encodeTrip(trip)}`;
  };

  return (
    <main className="mx-auto max-w-xl px-4 pt-6 pb-16">
      <a href="#" className="muted text-sm">
        ← Trang chủ
      </a>
      <h1 className="mt-4 text-2xl font-bold">Tạo chuyến đi mới</h1>
      <form
        className="mt-6 space-y-6"
        onSubmit={(e) => {
          e.preventDefault();
          start();
        }}
      >
        <div>
          <label className="label" htmlFor="t-name">
            Tên chuyến đi
          </label>
          <input id="t-name" className="field" maxLength={60} placeholder="VD: Đà Lạt 3N2Đ" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
        </div>
        <div>
          <label className="label" htmlFor="t-member">
            Thành viên
          </label>
          {names.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-1.5">
              {names.map((n) => (
                <span key={n} className="chip-on">
                  {n}
                  <button type="button" className="-mr-1 ml-1 opacity-80 hover:opacity-100" aria-label={`Bỏ ${n}`} onClick={() => setNames(names.filter((x) => x !== n))}>
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
          <div className="flex gap-2">
            <input
              id="t-member"
              className="field"
              placeholder="Nhập tên rồi Enter, hoặc dán: An, Bình, Chi"
              value={draft}
              onChange={(e) => (/[,\n;]/.test(e.target.value) ? add(e.target.value) : setDraft(e.target.value))}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  if (draft.trim()) add(draft);
                  else start();
                }
                if (e.key === 'Backspace' && !draft && names.length) setNames(names.slice(0, -1));
              }}
              onPaste={(e) => {
                const t = e.clipboardData.getData('text');
                if (/[,\n;]/.test(t)) {
                  e.preventDefault();
                  add(t);
                }
              }}
            />
            <button type="button" className="btn-ghost shrink-0" onClick={() => add(draft)} disabled={!draft.trim()}>
              Thêm
            </button>
          </div>
          <p className="muted mt-1.5 text-xs">Cần ít nhất 2 người. Thêm/bớt người sau cũng được.</p>
        </div>
        <button type="submit" className="btn-primary min-h-14 w-full text-lg" disabled={!ok}>
          Bắt đầu
        </button>
      </form>
    </main>
  );
}
