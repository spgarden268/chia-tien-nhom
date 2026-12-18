import { useEffect, useState } from 'react';
import { useTrip, flushSave } from './store/trip';
import { BadLinkError, decodeTrip, mergeTrips, sameContent } from './lib/share';
import { loadTrip } from './lib/storage';
import type { Trip } from './lib/types';
import { exampleTrip } from './lib/example';
import Home from './pages/Home';
import NewTrip from './pages/NewTrip';
import TripPage from './pages/TripPage';
import { Toasts } from './components/Toasts';
import { Dialog } from './components/Sheet';

type Route = { name: 'home' } | { name: 'new' } | { name: 'trip' } | { name: 'bad'; reason: string };

export default function App() {
  const [route, setRoute] = useState<Route>({ name: 'home' });
  const [conflict, setConflict] = useState<{ local: Trip; incoming: Trip } | null>(null);
  const { open, close, toast } = useTrip();

  useEffect(() => {
    const handle = () => {
      const h = location.hash;
      if (h.startsWith('#data=')) {
        let incoming: Trip;
        try {
          incoming = decodeTrip(h.slice(6));
        } catch (e) {
          setRoute({ name: 'bad', reason: e instanceof BadLinkError ? e.message : String(e) });
          return;
        }
        const cur = useTrip.getState().trip;
        if (cur && cur.id === incoming.id && sameContent(cur, incoming)) {
          setRoute({ name: 'trip' });
          return;
        }
        const local = loadTrip(incoming.id);
        if (!local || sameContent(local, incoming)) {
          open(local ?? incoming);
        } else if (incoming.updatedAt >= local.updatedAt) {
          open(incoming);
          toast('Đã cập nhật bản mới nhất từ link');
        } else {
          setConflict({ local, incoming });
          return;
        }
        setRoute({ name: 'trip' });
      } else if (h === '#example') {
        open(exampleTrip(), { example: true });
        setRoute({ name: 'trip' });
      } else if (h === '#new') {
        close();
        setRoute({ name: 'new' });
      } else {
        close();
        setRoute({ name: 'home' });
      }
    };
    handle();
    window.addEventListener('hashchange', handle);
    window.addEventListener('pagehide', flushSave);
    return () => {
      window.removeEventListener('hashchange', handle);
      window.removeEventListener('pagehide', flushSave);
    };
  }, [open, close, toast]);

  const resolve = (t: Trip, msg?: string) => {
    setConflict(null);
    open(t);
    if (msg) toast(msg);
    setRoute({ name: 'trip' });
  };

  return (
    <>
      {route.name === 'home' && <Home />}
      {route.name === 'new' && <NewTrip />}
      {route.name === 'trip' && <TripPage />}
      {route.name === 'bad' && (
        <div className="mx-auto max-w-md p-6 pt-24 text-center">
          <div className="text-5xl">🔗</div>
          <h1 className="mt-4 text-xl font-bold">Link bị hỏng hoặc thiếu</h1>
          <p className="muted mt-2 text-sm">
            Có thể link bị cắt khi gửi. Nhờ bạn gửi lại link đầy đủ nhé.
            <br />
            <span className="text-xs">({route.reason})</span>
          </p>
          <a href="#" className="btn-primary mt-6">
            Về trang chủ
          </a>
        </div>
      )}
      {conflict && (
        <Dialog title="Link này khác với bản trên máy bạn" onClose={() => resolve(conflict.local)}>
          <p className="muted text-sm">
            Bản trên máy bạn mới hơn link vừa mở. Bạn muốn dùng bản nào cho chuyến{' '}
            <b className="text-stone-800 dark:text-stone-200">{conflict.local.name}</b>?
          </p>
          <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-lg bg-stone-100 p-2 dark:bg-stone-800">
              <b>Trên máy:</b> {conflict.local.expenses.length} khoản, {conflict.local.members.length} người
            </div>
            <div className="rounded-lg bg-stone-100 p-2 dark:bg-stone-800">
              <b>Trong link:</b> {conflict.incoming.expenses.length} khoản, {conflict.incoming.members.length} người
            </div>
          </div>
          <div className="mt-4 grid gap-2">
            <button className="btn-primary" onClick={() => resolve(mergeTrips(conflict.local, conflict.incoming), 'Đã gộp hai bản')}>
              Gộp cả hai
            </button>
            <button className="btn-ghost" onClick={() => resolve({ ...conflict.incoming, rev: conflict.local.rev + 1, updatedAt: Date.now() }, 'Đã dùng bản trong link')}>
              Dùng bản trong link
            </button>
            <button className="btn-ghost" onClick={() => resolve(conflict.local)}>
              Giữ bản của tôi
            </button>
          </div>
        </Dialog>
      )}
      <Toasts />
    </>
  );
}
