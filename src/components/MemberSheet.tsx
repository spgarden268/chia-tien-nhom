import { useMemo, useState } from 'react';
import { Sheet } from './Sheet';
import { findBank, holderName, searchBanks } from '../lib/vietqr';
import type { Member } from '../lib/types';
import { getPrefs, setPrefs } from '../lib/storage';

interface Props {
  member: Member;
  canDelete: boolean;
  deleteReason?: string;
  onSave: (m: Member) => void;
  onDelete: () => void;
  onClose: () => void;
}

export function MemberSheet({ member, canDelete, deleteReason, onSave, onDelete, onClose }: Props) {
  const [name, setName] = useState(member.name);
  const [bin, setBin] = useState(member.bank?.bin ?? '');
  const [acc, setAcc] = useState(member.bank?.acc ?? '');
  const [holder, setHolder] = useState(member.bank?.holder ?? '');
  const [q, setQ] = useState('');
  const [picking, setPicking] = useState(false);
  const results = useMemo(() => searchBanks(q).slice(0, 30), [q]);
  const bank = findBank(bin);
  const showHint = !getPrefs().bankHintShown && !member.bank;

  const accOk = acc === '' || /^[A-Za-z0-9]{1,19}$/.test(acc);
  const bankPartial = (bin && !acc) || (!bin && acc);
  const valid = name.trim().length > 0 && accOk && !bankPartial;

  const save = () => {
    if (!valid) return;
    if (bin && acc) setPrefs({ bankHintShown: true });
    onSave({
      id: member.id,
      name: name.trim().slice(0, 40),
      ...(bin && acc ? { bank: { bin, acc, ...(holder.trim() ? { holder: holderName(holder).slice(0, 60) } : {}) } } : {}),
    });
  };

  return (
    <Sheet
      title="Thành viên"
      onClose={onClose}
      footer={
        <div className="flex gap-2">
          {canDelete ? (
            <button className="btn-danger" onClick={onDelete}>
              Xoá
            </button>
          ) : null}
          <button className="btn-primary flex-1" disabled={!valid} onClick={save}>
            Lưu
          </button>
        </div>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
        className="space-y-4"
      >
        <div>
          <label className="label" htmlFor="m-name">
            Tên
          </label>
          <input id="m-name" className="field" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} autoFocus={!member.name} />
        </div>

        <fieldset className="rounded-2xl bg-stone-50 p-4 dark:bg-stone-800/50">
          <legend className="px-1 text-sm font-semibold">Thông tin nhận tiền (tuỳ chọn)</legend>
          <p className="muted mb-3 text-xs">Có thông tin này, lúc chốt sổ bạn bè copy STK hoặc quét mã VietQR là chuyển được ngay.</p>
          {showHint && (
            <p className="mb-3 rounded-lg bg-amber-50 p-2 text-xs text-amber-800 dark:bg-amber-950 dark:text-amber-300">
              Lưu ý: STK sẽ nằm trong link chia sẻ. Ai có link đều xem được.
            </p>
          )}

          <label className="label">Ngân hàng</label>
          {!picking ? (
            <button type="button" className="field flex items-center justify-between text-left" onClick={() => setPicking(true)}>
              <span className={bank ? '' : 'text-stone-400'}>{bank ? `${bank.short} · ${bank.code}` : 'Chọn ngân hàng'}</span>
              <span className="text-stone-400">▾</span>
            </button>
          ) : (
            <div className="rounded-xl border border-stone-300 bg-white dark:border-stone-700 dark:bg-stone-900">
              <input className="w-full rounded-t-xl bg-transparent px-3 py-2.5" placeholder="Gõ vcb, vietcom, mb, 970436…" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
              <ul className="max-h-56 overflow-y-auto border-t border-stone-200 dark:border-stone-800">
                {bin && (
                  <li>
                    <button
                      type="button"
                      className="w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-stone-50 dark:hover:bg-stone-800"
                      onClick={() => {
                        setBin('');
                        setAcc('');
                        setHolder('');
                        setPicking(false);
                      }}
                    >
                      Bỏ thông tin ngân hàng
                    </button>
                  </li>
                )}
                {results.map((b) => (
                  <li key={b.bin + b.code}>
                    <button
                      type="button"
                      className={`w-full px-3 py-2 text-left hover:bg-stone-50 dark:hover:bg-stone-800 ${b.bin === bin ? 'bg-emerald-50 dark:bg-emerald-950' : ''}`}
                      onClick={() => {
                        setBin(b.bin);
                        setPicking(false);
                        setQ('');
                      }}
                    >
                      <div className="text-sm font-medium">
                        {b.short} <span className="muted font-normal">· {b.code}</span>
                      </div>
                      <div className="muted truncate text-xs">{b.name}</div>
                    </button>
                  </li>
                ))}
                {results.length === 0 && <li className="muted px-3 py-3 text-sm">Không tìm thấy ngân hàng</li>}
              </ul>
            </div>
          )}

          <label className="label mt-3" htmlFor="m-acc">
            Số tài khoản
          </label>
          <input
            id="m-acc"
            className={`field font-mono ${accOk ? '' : 'border-red-400'}`}
            inputMode="numeric"
            maxLength={19}
            value={acc}
            onChange={(e) => setAcc(e.target.value.replace(/[^A-Za-z0-9]/g, ''))}
            placeholder="Chỉ chữ và số, tối đa 19 ký tự"
          />
          {bankPartial && <p className="mt-1 text-xs text-red-600">Cần cả ngân hàng và số tài khoản.</p>}

          <label className="label mt-3" htmlFor="m-holder">
            Tên chủ tài khoản
          </label>
          <input id="m-holder" className="field uppercase" value={holder} maxLength={60} onChange={(e) => setHolder(e.target.value)} placeholder="NGUYEN VAN AN" />
          {holder && holderName(holder) !== holder && <p className="muted mt-1 text-xs">Sẽ lưu là: {holderName(holder)}</p>}
        </fieldset>

        {!canDelete && deleteReason && <p className="muted text-xs">{deleteReason}</p>}
        <button type="submit" hidden />
      </form>
    </Sheet>
  );
}
