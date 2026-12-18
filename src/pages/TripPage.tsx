import { useEffect, useMemo, useState } from 'react';
import { useTrip, cancelPendingSave } from '../store/trip';
import { ExpenseSheet } from '../components/ExpenseSheet';
import { MemberSheet } from '../components/MemberSheet';
import { TransferCard } from '../components/Settle';
import { Sheet } from '../components/Sheet';
import { fmtVnd } from '../lib/money';
import { settleTrip } from '../lib/settle';
import { CATEGORIES, type Expense, type Member, type Rounding, type Trip } from '../lib/types';
import { fmtDate, randomId, today } from '../lib/ids';
import { getPrefs, removeTrip, setPrefs } from '../lib/storage';
import { encodeTrip, shareUrl } from '../lib/share';
import { copyText } from '../lib/clipboard';
import { findBank } from '../lib/vietqr';

type Tab = 'expenses' | 'members' | 'settle';

export default function TripPage() {
  const { trip, update, toast, isExample } = useTrip();
  const [tab, setTab] = useState<Tab>('expenses');
  const [editing, setEditing] = useState<{ e: Expense; isNew: boolean } | null>(null);
  const [editMember, setEditMember] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);
  const [settings, setSettings] = useState(false);

  const result = useMemo(() => (trip ? settleTrip(trip) : null), [trip]);

  const newExpense = (): Expense => {
    const t = trip!;
    const last = getPrefs().lastPayer?.[t.id];
    return {
      id: randomId(),
      title: '',
      amount: 0,
      payerId: t.members.some((m) => m.id === last) ? last! : (t.members[0]?.id ?? ''),
      splitAmong: t.members.map((m) => m.id),
      splitMode: 'equal',
      date: today(),
    };
  };

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if (editing || editMember || sharing || settings || ['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) return;
      if ((e.key === 'n' || e.key === 'N') && !e.ctrlKey && !e.metaKey && trip && trip.members.length) {
        e.preventDefault();
        setEditing({ e: newExpense(), isNew: true });
      }
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  });

  if (!trip || !result) return null;

  const total = trip.expenses.reduce((a, e) => a + e.amount, 0);
  const memberName = (id: string) => trip.members.find((m) => m.id === id)?.name ?? '?';

  const saveExpense = (e: Expense) => {
    update((t) => {
      const i = t.expenses.findIndex((x) => x.id === e.id);
      const expenses = [...t.expenses];
      if (i >= 0) expenses[i] = e;
      else expenses.push(e);
      return { ...t, expenses };
    });
    setPrefs({ lastPayer: { ...getPrefs().lastPayer, [trip.id]: e.payerId } });
    setEditing(null);
  };

  const deleteExpense = (e: Expense) => {
    const idx = trip.expenses.findIndex((x) => x.id === e.id);
    update((t) => ({ ...t, expenses: t.expenses.filter((x) => x.id !== e.id) }));
    setEditing(null);
    toast(`Đã xoá "${e.title}"`, {
      label: 'Hoàn tác',
      run: () =>
        update((t) => {
          const expenses = [...t.expenses];
          expenses.splice(idx, 0, e);
          return { ...t, expenses };
        }),
    });
  };

  const addMember = (name: string) => {
    const n = name.trim().slice(0, 40);
    if (!n) return;
    update((t) => ({ ...t, members: [...t.members, { id: randomId(), name: n }] }));
  };

  const usedBy = (id: string) => trip.expenses.filter((e) => e.payerId === id || e.splitAmong.includes(id)).length;

  const saveMember = (m: Member) => {
    update((t) => ({ ...t, members: t.members.map((x) => (x.id === m.id ? m : x)) }));
    setEditMember(null);
  };

  const deleteMember = (id: string) => {
    const idx = trip.members.findIndex((m) => m.id === id);
    const m = trip.members[idx];
    update((t) => ({ ...t, members: t.members.filter((x) => x.id !== id) }));
    setEditMember(null);
    toast(`Đã xoá ${m.name}`, {
      label: 'Hoàn tác',
      run: () =>
        update((t) => {
          const members = [...t.members];
          members.splice(idx, 0, m);
          return { ...t, members };
        }),
    });
  };

  const expensesPanel = (
    <ExpensesPanel
      trip={trip}
      memberName={memberName}
      onAdd={() => setEditing({ e: newExpense(), isNew: true })}
      onEdit={(e) => setEditing({ e, isNew: false })}
    />
  );
  const membersPanel = <MembersPanel trip={trip} result={result} onEdit={setEditMember} onAdd={addMember} />;
  const settlePanel = <SettlePanel trip={trip} result={result} onEditMember={setEditMember} />;

  return (
    <div className="min-h-dvh pb-24 lg:pb-8">
      {isExample && (
        <div className="bg-amber-100 px-4 py-2 text-center text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200">
          Đây là ví dụ, sửa thoải mái nhưng sẽ không được lưu.{' '}
          <a href="#new" className="font-semibold underline">
            Tạo chuyến của bạn
          </a>
        </div>
      )}
      <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/90 backdrop-blur dark:border-stone-800 dark:bg-stone-900/90">
        <div className="mx-auto flex max-w-6xl items-center gap-2 px-3 py-2">
          <a href="#" className="grid size-10 shrink-0 place-items-center rounded-full text-xl hover:bg-stone-100 dark:hover:bg-stone-800" aria-label="Trang chủ">
            ←
          </a>
          <div className="min-w-0 flex-1">
            <input
              className="w-full truncate bg-transparent text-lg font-bold"
              value={trip.name}
              maxLength={60}
              aria-label="Tên chuyến đi"
              onChange={(e) => update((t) => ({ ...t, name: e.target.value }))}
            />
            <div className="muted text-xs">
              Tổng: <b className="text-stone-700 dark:text-stone-300">{fmtVnd(total)}</b> · {trip.members.length} người
            </div>
          </div>
          <button className="btn-ghost btn-sm" onClick={() => setSettings(true)} aria-label="Cài đặt">
            ⚙
          </button>
          <button className="btn-primary btn-sm" onClick={() => setSharing(true)}>
            Chia sẻ link
          </button>
        </div>
      </header>

      {/* Điện thoại: 1 tab; máy tính: 3 cột */}
      <div className="mx-auto max-w-6xl px-3 pt-4 lg:grid lg:grid-cols-[1.2fr_1fr_1.1fr] lg:gap-4">
        <section className={tab === 'expenses' ? '' : 'hidden lg:block'}>{expensesPanel}</section>
        <section className={tab === 'members' ? '' : 'hidden lg:block'}>{membersPanel}</section>
        <section className={tab === 'settle' ? '' : 'hidden lg:block'}>{settlePanel}</section>
      </div>

      {tab === 'expenses' && trip.members.length > 0 && (
        <button
          className="btn-primary fixed right-4 bottom-20 z-20 min-h-14 rounded-2xl px-5 shadow-lg lg:hidden"
          onClick={() => setEditing({ e: newExpense(), isNew: true })}
        >
          ＋ Thêm khoản chi
        </button>
      )}

      <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-stone-200 bg-white lg:hidden dark:border-stone-800 dark:bg-stone-900">
        <div className="grid grid-cols-3">
          {(
            [
              ['expenses', '🧾', 'Khoản chi'],
              ['members', '👥', 'Thành viên'],
              ['settle', '💸', 'Chốt sổ'],
            ] as const
          ).map(([id, icon, label]) => (
            <button key={id} className={`flex flex-col items-center py-2 text-xs font-medium ${tab === id ? 'text-emerald-600' : 'muted'}`} onClick={() => setTab(id)}>
              <span className="text-xl">{icon}</span>
              {label}
            </button>
          ))}
        </div>
      </nav>

      {editing && (
        <ExpenseSheet
          key={editing.e.id}
          initial={editing.e}
          isNew={editing.isNew}
          members={trip.members}
          rawInput={trip.rawInput}
          onSave={saveExpense}
          onDelete={() => deleteExpense(editing.e)}
          onDuplicate={() => setEditing({ e: { ...editing.e, id: randomId(), date: today() }, isNew: true })}
          onClose={() => setEditing(null)}
        />
      )}
      {editMember && trip.members.some((m) => m.id === editMember) && (
        <MemberSheet
          member={trip.members.find((m) => m.id === editMember)!}
          canDelete={usedBy(editMember) === 0}
          deleteReason={`Không xoá được vì ${memberName(editMember)} còn ${usedBy(editMember)} khoản chi liên quan. Hãy sửa các khoản đó trước.`}
          onSave={saveMember}
          onDelete={() => deleteMember(editMember)}
          onClose={() => setEditMember(null)}
        />
      )}
      {sharing && <ShareSheet trip={trip} isExample={isExample} onClose={() => setSharing(false)} />}
      {settings && <SettingsSheet trip={trip} isExample={isExample} onClose={() => setSettings(false)} />}
    </div>
  );
}

function PanelTitle({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="mb-2 flex items-center justify-between">
      <h2 className="text-sm font-semibold tracking-wide text-stone-500 uppercase dark:text-stone-400">{children}</h2>
      {right}
    </div>
  );
}

function ExpensesPanel({ trip, memberName, onAdd, onEdit }: { trip: Trip; memberName: (id: string) => string; onAdd: () => void; onEdit: (e: Expense) => void }) {
  const groups = useMemo(() => {
    const byDate = new Map<string, Expense[]>();
    trip.expenses.forEach((e) => byDate.set(e.date, [e, ...(byDate.get(e.date) ?? [])]));
    return [...byDate.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  }, [trip.expenses]);

  return (
    <div>
      <PanelTitle
        right={
          <button className="btn-primary btn-sm hidden lg:inline-flex" onClick={onAdd} title="Phím tắt: N" disabled={!trip.members.length}>
            ＋ Thêm khoản chi
          </button>
        }
      >
        Khoản chi
      </PanelTitle>
      {trip.expenses.length === 0 ? (
        <div className="card p-8 text-center">
          <div className="text-4xl">🧾</div>
          <p className="mt-2 font-medium">Chưa có khoản chi nào</p>
          <p className="muted text-sm">Ai trả tiền gì thì thêm vào đây nhé.</p>
          <button className="btn-primary mt-4" onClick={onAdd} disabled={!trip.members.length}>
            ＋ Thêm khoản chi đầu tiên
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {groups.map(([date, list]) => (
            <div key={date}>
              <div className="muted mb-1 px-1 text-xs font-medium">
                {fmtDate(date)} · {fmtVnd(list.reduce((a, e) => a + e.amount, 0))}
              </div>
              <ul className="card divide-y divide-stone-100 dark:divide-stone-800">
                {list.map((e) => {
                  const partial = e.splitAmong.length < trip.members.length;
                  return (
                    <li key={e.id}>
                      <button className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-stone-50 dark:hover:bg-stone-800/50" onClick={() => onEdit(e)}>
                        <span className="mt-0.5 text-xl">{e.category ? CATEGORIES[e.category].emoji : '🧾'}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">{e.title}</span>
                          <span className="muted block text-sm">
                            {memberName(e.payerId)} chi ·{' '}
                            {partial ? (
                              <span className="rounded bg-amber-100 px-1 text-amber-800 dark:bg-amber-950 dark:text-amber-300">chia cho {e.splitAmong.map(memberName).join(', ')}</span>
                            ) : (
                              `chia ${e.splitAmong.length} người`
                            )}
                            {e.splitMode !== 'equal' && ` · ${e.splitMode === 'exact' ? 'theo số tiền' : 'theo suất'}`}
                          </span>
                          {e.note && <span className="muted block truncate text-xs italic">{e.note}</span>}
                        </span>
                        <span className="font-semibold tabular-nums">{fmtVnd(e.amount)}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function MembersPanel({ trip, result, onEdit, onAdd }: { trip: Trip; result: ReturnType<typeof settleTrip>; onEdit: (id: string) => void; onAdd: (n: string) => void }) {
  const [draft, setDraft] = useState('');
  return (
    <div className="mt-6 lg:mt-0">
      <PanelTitle>Thành viên</PanelTitle>
      <ul className="space-y-2">
        {trip.members.map((m) => {
          const s = result.summary[m.id];
          const bal = result.rounded[m.id] ?? 0;
          const bank = m.bank ? findBank(m.bank.bin) : undefined;
          return (
            <li key={m.id}>
              <button className="card flex w-full items-center gap-3 p-3 text-left hover:ring-emerald-400" onClick={() => onEdit(m.id)}>
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-emerald-100 font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                  {m.name.slice(0, 1).toUpperCase()}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{m.name}</span>
                  <span className="muted block text-xs">
                    Đã chi {fmtVnd(s.paid)} · Phải góp {fmtVnd(s.share)}
                  </span>
                  <span className="block truncate text-xs">{bank ? `🏦 ${bank.short} · ${m.bank!.acc}` : <span className="text-stone-400">Chưa có STK</span>}</span>
                </span>
                <span className={`text-right text-sm font-semibold tabular-nums ${bal > 0 ? 'text-emerald-600' : bal < 0 ? 'text-red-600' : 'muted'}`}>
                  {bal > 0 ? 'Còn nhận' : bal < 0 ? 'Còn trả' : 'Hoà'}
                  <br />
                  {bal !== 0 && fmtVnd(Math.abs(bal))}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          onAdd(draft);
          setDraft('');
        }}
      >
        <input className="field" placeholder="Tên thành viên mới" value={draft} maxLength={40} onChange={(e) => setDraft(e.target.value)} />
        <button className="btn-ghost shrink-0" disabled={!draft.trim()}>
          ＋ Thêm
        </button>
      </form>
    </div>
  );
}

function SettlePanel({ trip, result, onEditMember }: { trip: Trip; result: ReturnType<typeof settleTrip>; onEditMember: (id: string) => void }) {
  const { toast, isExample } = useTrip();
  const total = trip.expenses.reduce((a, e) => a + e.amount, 0);
  const n = trip.members.length;
  const name = (id: string) => trip.members.find((m) => m.id === id)!.name;
  const doneCount = result.transfers.filter((t) => trip.paidTransfers.includes(`${t.from}>${t.to}:${t.amount}`)).length;

  const summaryText = () => {
    const lines = [`💰 Chốt sổ "${trip.name}" — tổng ${fmtVnd(total)}`];
    for (const t of result.transfers) {
      const to = trip.members.find((m) => m.id === t.to)!;
      const b = to.bank ? findBank(to.bank.bin) : undefined;
      lines.push(`• ${name(t.from)} chuyển ${to.name}: ${fmtVnd(t.amount)}${to.bank ? ` (${b?.code ?? ''} ${to.bank.acc})` : ''}`);
    }
    if (!isExample) lines.push(`Xem chi tiết: ${shareUrl(trip)}`);
    return lines.join('\n');
  };

  return (
    <div className="mt-6 lg:mt-0">
      <PanelTitle>Chốt sổ &amp; Chuyển khoản</PanelTitle>
      <div className="card mb-3 grid grid-cols-3 divide-x divide-stone-200 text-center dark:divide-stone-800">
        <div className="p-3">
          <div className="muted text-xs">Tổng chi</div>
          <div className="font-bold tabular-nums">{fmtVnd(total)}</div>
        </div>
        <div className="p-3">
          <div className="muted text-xs">Bình quân</div>
          <div className="font-bold tabular-nums">{fmtVnd(n ? Math.round(total / n) : 0)}</div>
        </div>
        <div className="p-3">
          <div className="muted text-xs">Số lần chuyển</div>
          <div className="font-bold">
            {result.transfers.length}
            {doneCount > 0 && <span className="text-xs font-normal text-emerald-600"> ({doneCount} xong)</span>}
          </div>
        </div>
      </div>

      {trip.expenses.length === 0 ? (
        <div className="card muted p-6 text-center text-sm">Thêm khoản chi để xem ai chuyển cho ai.</div>
      ) : result.transfers.length === 0 ? (
        <div className="card p-6 text-center">
          <div className="text-4xl">🎉</div>
          <p className="mt-2 font-semibold">Không ai nợ ai</p>
        </div>
      ) : (
        <>
          <div className="space-y-2">
            {result.transfers.map((t) => (
              <TransferCard key={`${t.from}-${t.to}`} trip={trip} t={t} onEditMember={onEditMember} />
            ))}
          </div>
          <button className="btn-ghost mt-3 w-full" onClick={async () => toast((await copyText(summaryText())) ? 'Đã copy tổng kết, dán vào nhóm Zalo nhé' : 'Không copy được')}>
            📋 Copy tổng kết gửi nhóm
          </button>
          {trip.rounding > 1 && (
            <p className="muted mt-2 text-xs">
              Đã làm tròn đến {fmtVnd(trip.rounding)}, chênh lệch tối đa ±{fmtVnd(trip.rounding / 2)} mỗi người. Đổi trong ⚙ Cài đặt.
            </p>
          )}
        </>
      )}
    </div>
  );
}

function ShareSheet({ trip, isExample, onClose }: { trip: Trip; isExample: boolean; onClose: () => void }) {
  const { toast } = useTrip();
  const url = shareUrl(trip);
  const long = url.length > 4000;
  return (
    <Sheet title="Chia sẻ link" onClose={onClose}>
      {isExample ? (
        <p className="muted text-sm">Đây là chuyến ví dụ nên không chia sẻ được. Hãy tạo chuyến của bạn nhé.</p>
      ) : (
        <div className="space-y-3">
          <textarea className="field h-24 resize-none font-mono text-xs break-all" readOnly value={url} onFocus={(e) => e.target.select()} />
          <div className="grid grid-cols-2 gap-2">
            <button className="btn-primary" onClick={async () => toast((await copyText(url)) ? 'Đã copy link' : 'Không copy được')}>
              Copy link
            </button>
            <button
              className="btn-ghost"
              onClick={async () => {
                if (navigator.share) {
                  try {
                    await navigator.share({ title: trip.name, text: `Chia tiền "${trip.name}"`, url });
                  } catch {
                    /* người dùng huỷ */
                  }
                } else toast((await copyText(url)) ? 'Máy không hỗ trợ chia sẻ trực tiếp, đã copy link' : 'Không copy được');
              }}
            >
              Gửi qua Zalo…
            </button>
          </div>
          <p className="rounded-lg bg-amber-50 p-2.5 text-xs text-amber-800 dark:bg-amber-950 dark:text-amber-300">
            Ai có link đều xem và sửa được, kể cả STK. Dữ liệu nằm ngay trong link, không lưu trên máy chủ nào. Sửa xong nhớ gửi lại link mới cho cả nhóm.
          </p>
          <p className={`text-xs ${long ? 'text-amber-700' : 'muted'}`}>
            Độ dài link: {url.length.toLocaleString('vi-VN')} ký tự.
            {long && ' Link khá dài, Zalo vẫn gửi được nhưng nên xoá bớt ghi chú.'}
          </p>
        </div>
      )}
    </Sheet>
  );
}

function SettingsSheet({ trip, isExample, onClose }: { trip: Trip; isExample: boolean; onClose: () => void }) {
  const { update } = useTrip();
  const [confirm, setConfirm] = useState(false);
  const opts: [Rounding, string][] = [
    [1, '1 đ'],
    [1000, '1.000 đ'],
    [5000, '5.000 đ'],
    [10000, '10.000 đ'],
  ];
  return (
    <Sheet title="Cài đặt chuyến đi" onClose={onClose}>
      <div className="space-y-5">
        <div>
          <span className="label">Làm tròn số tiền chuyển khoản</span>
          <div className="grid grid-cols-4 gap-1 rounded-xl bg-stone-100 p-1 dark:bg-stone-800">
            {opts.map(([v, l]) => (
              <button key={v} className={`rounded-lg py-2 text-sm font-medium ${trip.rounding === v ? 'bg-white shadow-sm dark:bg-stone-700' : 'text-stone-500'}`} onClick={() => update((t) => ({ ...t, rounding: v }))}>
                {l}
              </button>
            ))}
          </div>
        </div>
        <label className="flex items-start gap-3">
          <input type="checkbox" className="mt-1 size-5 accent-emerald-600" checked={!!trip.rawInput} onChange={(e) => update((t) => ({ ...t, rawInput: e.target.checked || undefined }))} />
          <span>
            <span className="font-medium">Gõ 150 nghĩa là 150 đồng</span>
            <span className="muted block text-sm">Mặc định tắt: gõ số nhỏ hơn 1.000 sẽ tự hiểu là nghìn (150 → 150.000 đ).</span>
          </span>
        </label>
        {!isExample && (
          <div className="border-t border-stone-200 pt-4 dark:border-stone-800">
            {!confirm ? (
              <button className="btn-danger w-full" onClick={() => setConfirm(true)}>
                Xoá chuyến này khỏi máy
              </button>
            ) : (
              <div className="space-y-2">
                <p className="text-sm">Chuyến đi sẽ bị xoá khỏi trình duyệt này. Ai đã có link vẫn mở được bản của họ.</p>
                <div className="grid grid-cols-2 gap-2">
                  <button className="btn-ghost" onClick={() => setConfirm(false)}>
                    Huỷ
                  </button>
                  <button
                    className="btn-danger"
                    onClick={() => {
                      cancelPendingSave();
                      removeTrip(trip.id);
                      useTrip.setState({ trip: null });
                      location.hash = '';
                    }}
                  >
                    Xoá
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
        <p className="muted text-xs">Mã chuyến: {trip.id} · bản {trip.rev} · dữ liệu {encodeTrip(trip).length.toLocaleString('vi-VN')} ký tự</p>
      </div>
    </Sheet>
  );
}
