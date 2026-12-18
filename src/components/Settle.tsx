import { useState } from 'react';
import { Sheet } from './Sheet';
import { fmtVnd } from '../lib/money';
import { findBank, transferNote, vietQrUrl } from '../lib/vietqr';
import { transferKey } from '../lib/settle';
import { copyText } from '../lib/clipboard';
import { useTrip } from '../store/trip';
import type { Member, Transfer, Trip } from '../lib/types';

export function bankLine(m: Member): string | null {
  if (!m.bank) return null;
  const b = findBank(m.bank.bin);
  return [b?.short ?? m.bank.bin, m.bank.acc, m.bank.holder].filter(Boolean).join(' · ');
}

export function transferText(trip: Trip, t: Transfer, from: Member, to: Member): string {
  const lines: string[] = [];
  if (to.bank) {
    const b = findBank(to.bank.bin);
    lines.push(b ? `${b.short} (${b.code})` : to.bank.bin, `STK: ${to.bank.acc}`);
    if (to.bank.holder) lines.push(`Chủ TK: ${to.bank.holder}`);
  } else {
    lines.push(`Người nhận: ${to.name}`);
  }
  lines.push(`Số tiền: ${fmtVnd(t.amount)}`, `Nội dung: ${transferNote(from.name, to.name, trip.name)}`);
  return lines.join('\n');
}

export function TransferCard({ trip, t, onEditMember }: { trip: Trip; t: Transfer; onEditMember: (id: string) => void }) {
  const { update, toast, isExample } = useTrip();
  const [qr, setQr] = useState(false);
  const from = trip.members.find((m) => m.id === t.from)!;
  const to = trip.members.find((m) => m.id === t.to)!;
  const key = transferKey(t);
  const done = trip.paidTransfers.includes(key);

  const copy = async (text: string, what: string) => {
    toast((await copyText(text)) ? `Đã copy ${what}` : 'Không copy được, hãy chép tay nhé');
  };

  return (
    <div className={`card p-4 transition ${done ? 'opacity-55' : ''}`}>
      <div className="flex items-center gap-2">
        <span className={`font-semibold ${done ? 'line-through' : ''}`}>{from.name}</span>
        <span className="text-emerald-600">➜</span>
        <span className={`font-semibold ${done ? 'line-through' : ''}`}>{to.name}</span>
        <span className="ml-auto text-lg font-bold tabular-nums">{fmtVnd(t.amount)}</span>
      </div>
      {to.bank ? (
        <p className="muted mt-1 text-sm">{bankLine(to)}</p>
      ) : (
        <p className="mt-1 text-sm text-amber-700 dark:text-amber-400">
          {to.name} chưa nhập STK.{' '}
          <button className="font-medium underline" onClick={() => onEditMember(to.id)}>
            Nhập giúp
          </button>
        </p>
      )}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {to.bank && (
          <button className="btn-ghost btn-sm" onClick={() => copy(to.bank!.acc, 'số tài khoản')}>
            Copy STK
          </button>
        )}
        <button className="btn-ghost btn-sm" onClick={() => copy(transferText(trip, t, from, to), 'thông tin chuyển khoản')}>
          Copy nội dung
        </button>
        {to.bank && (
          <button className="btn-ghost btn-sm" onClick={() => setQr(true)}>
            ▦ Mã QR
          </button>
        )}
        <button
          className={`btn-sm ml-auto ${done ? 'btn-primary' : 'btn-ghost'}`}
          aria-pressed={done}
          onClick={() =>
            update((tr) => ({
              ...tr,
              paidTransfers: done ? tr.paidTransfers.filter((x) => x !== key) : [...tr.paidTransfers, key],
            }))
          }
        >
          {done ? '✓ Đã chuyển' : '☐ Đã chuyển'}
        </button>
      </div>
      {qr && to.bank && <QrModal trip={trip} t={t} from={from} to={to} example={isExample} onClose={() => setQr(false)} />}
    </div>
  );
}

function QrModal({ trip, t, from, to, example, onClose }: { trip: Trip; t: Transfer; from: Member; to: Member; example: boolean; onClose: () => void }) {
  const [state, setState] = useState<'loading' | 'ok' | 'error'>('loading');
  const note = transferNote(from.name, to.name, trip.name);
  const url = vietQrUrl({ bin: to.bank!.bin, acc: to.bank!.acc, amount: t.amount, note, holder: to.bank!.holder });
  const bank = findBank(to.bank!.bin);

  return (
    <Sheet title={`${from.name} chuyển ${to.name}`} onClose={onClose}>
      <div className="text-center">
        {example && <p className="mb-2 rounded-lg bg-amber-50 p-2 text-xs text-amber-800 dark:bg-amber-950 dark:text-amber-300">Đây là ví dụ, STK toàn số 0. Đừng chuyển tiền thật.</p>}
        <div className="relative mx-auto aspect-[540/640] w-full max-w-xs overflow-hidden rounded-2xl bg-white">
          {state === 'loading' && <div className="absolute inset-0 grid place-items-center text-sm text-stone-400">Đang tạo mã QR…</div>}
          {state === 'error' ? (
            <div className="absolute inset-0 grid place-items-center p-6 text-sm text-stone-600">Không tạo được mã QR (có thể do mất mạng). Hãy dùng nút Copy STK nhé.</div>
          ) : (
            <img src={url} alt={`Mã VietQR chuyển ${fmtVnd(t.amount)} cho ${to.name}`} className="h-full w-full object-contain" onLoad={() => setState('ok')} onError={() => setState('error')} />
          )}
        </div>
        <p className="mt-3 text-2xl font-bold">{fmtVnd(t.amount)}</p>
        <p className="muted text-sm">
          {bank?.short} · {to.bank!.acc}
          {to.bank!.holder ? ` · ${to.bank!.holder}` : ''}
        </p>
        <p className="muted text-sm">Nội dung: {note}</p>
        <p className="muted mt-2 text-xs">Mở app ngân hàng → Quét QR. Số tiền và nội dung đã điền sẵn.</p>
        {state === 'ok' && (
          <a className="btn-ghost mt-3 w-full" href={url} target="_blank" rel="noreferrer" download={`vietqr-${to.name}.png`}>
            Mở / lưu ảnh QR
          </a>
        )}
      </div>
    </Sheet>
  );
}
