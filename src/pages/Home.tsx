import { useState } from 'react';
import { listTrips, loadTrip, removeTrip } from '../lib/storage';
import { encodeTrip } from '../lib/share';
import { fmtVnd } from '../lib/money';
import { useTrip } from '../store/trip';

export default function Home() {
  const [trips, setTrips] = useState(listTrips);
  const { toast } = useTrip();

  const openTrip = (id: string) => {
    const t = loadTrip(id);
    if (t) location.hash = `data=${encodeTrip(t)}`;
    else toast('Không đọc được chuyến này trên máy');
  };

  return (
    <main className="mx-auto max-w-xl px-4 pt-10 pb-16">
      <div className="text-center">
        <img src="./icon.svg" alt="" className="mx-auto size-16" />
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight">Chia tiền nhóm</h1>
        <p className="muted mt-2">Đi chơi xong, chốt sổ trong 1 phút. Không cần đăng nhập.</p>
      </div>

      <div className="mt-8 grid gap-2">
        <a href="#new" className="btn-primary min-h-14 text-lg">
          ＋ Tạo chuyến đi mới
        </a>
        <a href="#example" className="btn-ghost">
          Xem ví dụ
        </a>
      </div>

      {trips.length > 0 && (
        <section className="mt-10">
          <h2 className="muted mb-2 text-sm font-semibold uppercase tracking-wide">Chuyến đi gần đây</h2>
          <ul className="card divide-y divide-stone-200 dark:divide-stone-800">
            {trips.map((t) => (
              <li key={t.id} className="flex items-center">
                <button className="flex-1 px-4 py-3 text-left" onClick={() => openTrip(t.id)}>
                  <div className="font-semibold">{t.name || 'Chuyến đi'}</div>
                  <div className="muted text-sm">
                    {t.memberCount} người · {fmtVnd(t.total)} · sửa {new Date(t.updatedAt).toLocaleDateString('vi-VN')}
                  </div>
                </button>
                <button
                  className="mr-2 grid size-10 place-items-center rounded-full text-stone-400 hover:bg-stone-100 hover:text-red-600 dark:hover:bg-stone-800"
                  aria-label={`Xoá ${t.name} khỏi máy`}
                  onClick={() => {
                    const data = loadTrip(t.id);
                    removeTrip(t.id);
                    setTrips(listTrips());
                    toast(`Đã xoá "${t.name}" khỏi máy`, data ? { label: 'Hoàn tác', run: () => { localStorage.setItem(`ctn:trip:${t.id}`, JSON.stringify(data)); location.hash = `data=${encodeTrip(data)}`; } } : undefined);
                  }}
                >
                  🗑
                </button>
              </li>
            ))}
          </ul>
          <p className="muted mt-2 text-xs">Danh sách chỉ lưu trên trình duyệt này. Muốn mở ở máy khác, hãy gửi link của chuyến đi.</p>
        </section>
      )}

      <section className="muted mt-12 space-y-2 text-sm">
        <p>✓ Nhập nhanh: gõ <b>150</b> hoặc <b>150k</b> là 150.000 đ, <b>1tr5</b> là 1.500.000 đ.</p>
        <p>✓ Chốt sổ với số lần chuyển khoản ít nhất.</p>
        <p>✓ Copy STK hoặc quét mã VietQR để trả tiền ngay.</p>
        <p>✓ Gửi link qua Zalo, Messenger: bạn bè mở ra xem và sửa tiếp được.</p>
      </section>
    </main>
  );
}
