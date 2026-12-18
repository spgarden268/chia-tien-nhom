const ALPHA = '0123456789abcdefghijklmnopqrstuvwxyz';

export function randomId(len = 6): string {
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  let s = '';
  for (const b of bytes) s += ALPHA[b % 36];
  return s;
}

export const today = () => {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export function fmtDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  const t = today();
  if (iso === t) return 'Hôm nay';
  const yd = new Date();
  yd.setDate(yd.getDate() - 1);
  if (date.toDateString() === yd.toDateString()) return 'Hôm qua';
  const wd = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'][date.getDay()];
  return `${wd}, ${d}/${m}${y !== new Date().getFullYear() ? '/' + y : ''}`;
}
