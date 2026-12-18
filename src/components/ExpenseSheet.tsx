import { useEffect, useRef, useState } from 'react';
import { Sheet } from './Sheet';
import { MoneyInput } from './MoneyInput';
import { CATEGORIES, guessCategory, type Category, type Expense, type Member } from '../lib/types';
import { fmtVnd, parseVnd } from '../lib/money';
import { allocate } from '../lib/split';

interface Props {
  initial: Expense;
  isNew: boolean;
  members: Member[];
  rawInput?: boolean;
  onSave: (e: Expense) => void;
  onDelete: () => void;
  onDuplicate: () => void;
  onClose: () => void;
}

const MODES = [
  { id: 'equal', label: 'Chia đều' },
  { id: 'exact', label: 'Theo số tiền' },
  { id: 'shares', label: 'Theo suất' },
] as const;

export function ExpenseSheet({ initial, isNew, members, rawInput, onSave, onDelete, onDuplicate, onClose }: Props) {
  const [e, setE] = useState<Expense>(initial);
  const [amount, setAmount] = useState<number | null>(initial.amount || null);
  const [tried, setTried] = useState(false);
  const [catTouched, setCatTouched] = useState(!!initial.category);
  const amountRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isNew) amountRef.current?.focus();
  }, [isNew]);

  const set = (p: Partial<Expense>) => setE((x) => ({ ...x, ...p }));
  const among = new Set(e.splitAmong);
  const toggle = (id: string) => {
    const next = members.map((m) => m.id).filter((x) => (x === id ? !among.has(x) : among.has(x)));
    set({ splitAmong: next });
  };

  const amt = amount ?? 0;
  const values = e.splitValues ?? {};
  const exactSum = e.splitAmong.reduce((a, id) => a + (values[id] ?? 0), 0);
  const exactLeft = amt - exactSum;
  const sharesPreview =
    e.splitMode === 'shares' ? allocate(amt, e.splitAmong.map((id) => values[id] ?? 1)) : [];

  const errors: string[] = [];
  if (!amount) errors.push('Nhập số tiền');
  if (!e.payerId) errors.push('Chọn người chi');
  if (e.splitAmong.length === 0) errors.push('Chọn ít nhất một người để chia');
  if (e.splitMode === 'exact' && amount && exactLeft !== 0)
    errors.push(exactLeft > 0 ? `Còn thiếu ${fmtVnd(exactLeft)} chưa chia` : `Đang chia thừa ${fmtVnd(-exactLeft)}`);
  if (e.splitMode === 'shares' && e.splitAmong.every((id) => (values[id] ?? 1) === 0)) errors.push('Tổng số suất phải lớn hơn 0');

  const save = () => {
    setTried(true);
    if (errors.length) return;
    const clean: Expense = {
      ...e,
      title: e.title.trim() || (e.category ? CATEGORIES[e.category].label : 'Khoản chi'),
      amount: amount!,
      splitAmong: members.map((m) => m.id).filter((id) => among.has(id)),
    };
    if (clean.splitMode === 'equal') delete clean.splitValues;
    else clean.splitValues = Object.fromEntries(clean.splitAmong.map((id) => [id, values[id] ?? (clean.splitMode === 'shares' ? 1 : 0)]));
    if (!clean.note?.trim()) delete clean.note;
    onSave(clean);
  };

  return (
    <Sheet
      title={isNew ? 'Thêm khoản chi' : 'Sửa khoản chi'}
      onClose={onClose}
      footer={
        <div className="space-y-2">
          {tried && errors.length > 0 && <p className="text-sm text-red-600">{errors[0]}</p>}
          <div className="flex gap-2">
            {!isNew && (
              <>
                <button className="btn-danger" onClick={onDelete}>
                  Xoá
                </button>
                <button className="btn-ghost" onClick={onDuplicate} title="Nhân bản">
                  ⧉
                </button>
              </>
            )}
            <button className="btn-primary flex-1" onClick={save}>
              Lưu
            </button>
          </div>
        </div>
      }
    >
      <form
        className="space-y-4"
        onSubmit={(ev) => {
          ev.preventDefault();
          save();
        }}
      >
        <div>
          <label className="label" htmlFor="x-amount">
            Số tiền
          </label>
          <MoneyInput id="x-amount" ref={amountRef} big quick value={amount} onChange={setAmount} rawInput={rawInput} />
        </div>

        <div>
          <label className="label" htmlFor="x-title">
            Chi cho gì?
          </label>
          <input id="x-title" className="field" maxLength={80} placeholder="VD: Lẩu gà lá é" value={e.title} onChange={(ev) => set({ title: ev.target.value, ...(catTouched ? {} : { category: guessCategory(ev.target.value) }) })} />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {(Object.keys(CATEGORIES) as Category[]).map((c) => (
              <button key={c} type="button" className={e.category === c ? 'chip-on' : 'chip-off'} onClick={() => { setCatTouched(true); set({ category: e.category === c ? undefined : c }); }}>
                {CATEGORIES[c].emoji} {CATEGORIES[c].label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="label">Người chi</span>
          <div className="flex flex-wrap gap-1.5">
            {members.map((m) => (
              <button key={m.id} type="button" className={e.payerId === m.id ? 'chip-on' : 'chip-off'} onClick={() => set({ payerId: m.id })}>
                {m.name}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="label mb-0">Chia cho ai</span>
            <div className="flex gap-1 text-sm">
              <button type="button" className="rounded px-2 py-1 text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950" onClick={() => set({ splitAmong: members.map((m) => m.id) })}>
                Tất cả
              </button>
              <button type="button" className="rounded px-2 py-1 text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800" onClick={() => set({ splitAmong: [] })}>
                Bỏ hết
              </button>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {members.map((m) => (
              <button key={m.id} type="button" className={among.has(m.id) ? 'chip-on' : 'chip-off'} onClick={() => toggle(m.id)} aria-pressed={among.has(m.id)}>
                {among.has(m.id) ? '✓ ' : ''}
                {m.name}
              </button>
            ))}
          </div>
          {e.splitAmong.length > 0 && e.splitAmong.length < members.length && (
            <p className="mt-1.5 text-xs text-amber-700 dark:text-amber-400">Không chia cho: {members.filter((m) => !among.has(m.id)).map((m) => m.name).join(', ')}</p>
          )}
        </div>

        <div>
          <span className="label">Cách chia</span>
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-stone-100 p-1 dark:bg-stone-800">
            {MODES.map((md) => (
              <button
                key={md.id}
                type="button"
                className={`rounded-lg py-2 text-sm font-medium ${e.splitMode === md.id ? 'bg-white shadow-sm dark:bg-stone-700' : 'text-stone-500'}`}
                onClick={() => set({ splitMode: md.id })}
              >
                {md.label}
              </button>
            ))}
          </div>

          {e.splitMode === 'equal' && amt > 0 && e.splitAmong.length > 0 && (
            <p className="muted mt-2 text-sm">
              Mỗi người khoảng <b>{fmtVnd(Math.round(amt / e.splitAmong.length))}</b>
            </p>
          )}

          {e.splitMode !== 'equal' && (
            <div className="mt-2 space-y-1.5">
              {e.splitAmong.map((id, i) => {
                const m = members.find((x) => x.id === id)!;
                return (
                  <div key={id} className="flex items-center gap-2">
                    <span className="w-24 truncate text-sm">{m.name}</span>
                    {e.splitMode === 'exact' ? (
                      <ExactInput
                        value={values[id] ?? 0}
                        rawInput={rawInput}
                        onChange={(v) => set({ splitValues: { ...values, [id]: v } })}
                      />
                    ) : (
                      <>
                        <div className="flex items-center rounded-xl border border-stone-300 dark:border-stone-700">
                          <button type="button" className="size-9 text-lg" onClick={() => set({ splitValues: { ...values, [id]: Math.max(0, (values[id] ?? 1) - 1) } })}>
                            −
                          </button>
                          <span className="w-8 text-center font-medium">{values[id] ?? 1}</span>
                          <button type="button" className="size-9 text-lg" onClick={() => set({ splitValues: { ...values, [id]: (values[id] ?? 1) + 1 } })}>
                            +
                          </button>
                        </div>
                        <span className="muted ml-auto text-sm">{fmtVnd(sharesPreview[i] ?? 0)}</span>
                      </>
                    )}
                  </div>
                );
              })}
              {e.splitMode === 'exact' && amt > 0 && (
                <p className={`text-sm ${exactLeft === 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}`}>
                  {exactLeft === 0 ? '✓ Đã chia đủ' : exactLeft > 0 ? `Còn lại: ${fmtVnd(exactLeft)}` : `Thừa: ${fmtVnd(-exactLeft)}`}
                </p>
              )}
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="x-date">
              Ngày
            </label>
            <input id="x-date" type="date" className="field" value={e.date} onChange={(ev) => ev.target.value && set({ date: ev.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="x-note">
              Ghi chú
            </label>
            <input id="x-note" className="field" maxLength={200} value={e.note ?? ''} onChange={(ev) => set({ note: ev.target.value })} />
          </div>
        </div>
        <button type="submit" hidden />
      </form>
    </Sheet>
  );
}

function ExactInput({ value, onChange, rawInput }: { value: number; onChange: (v: number) => void; rawInput?: boolean }) {
  const [text, setText] = useState(value ? String(value) : '');
  const parsed = text.trim() === '' ? 0 : parseVnd(text, rawInput);
  return (
    <div className="flex-1">
      <input
        className={`field py-1.5 ${parsed === null ? 'border-red-400' : ''}`}
        inputMode="decimal"
        value={text}
        placeholder="0"
        onChange={(ev) => {
          setText(ev.target.value);
          const p = ev.target.value.trim() === '' ? 0 : parseVnd(ev.target.value, rawInput);
          if (p !== null) onChange(p);
        }}
      />
      {parsed !== null && parsed > 0 && String(parsed) !== text.trim() && <div className="text-xs text-emerald-700 dark:text-emerald-400">= {fmtVnd(parsed)}</div>}
    </div>
  );
}
