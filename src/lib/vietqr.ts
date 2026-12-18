import banks from '../data/banks.json';

export interface BankInfo {
  bin: string;
  code: string;
  short: string;
  name: string;
}

export const BANKS = banks as BankInfo[];

export const findBank = (bin?: string) => BANKS.find((b) => b.bin === bin);

/** Bỏ dấu tiếng Việt, chỉ giữ chữ, số, khoảng trắng. */
export function toAscii(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^A-Za-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Tìm ngân hàng theo tên ngắn, mã NAPAS, BIN hoặc tên đầy đủ (không dấu). */
export function searchBanks(q: string): BankInfo[] {
  const k = toAscii(q).toLowerCase().replace(/\s/g, '');
  if (!k) return BANKS;
  const score = (b: BankInfo) => {
    const short = b.short.toLowerCase().replace(/\s/g, '');
    const code = b.code.toLowerCase();
    if (code === k || short === k || b.bin === k) return 0;
    if (short.startsWith(k) || code.startsWith(k) || b.bin.startsWith(k)) return 1;
    if (short.includes(k)) return 2;
    if (toAscii(b.name).toLowerCase().replace(/\s/g, '').includes(k)) return 3;
    return 9;
  };
  return BANKS.map((b) => ({ b, s: score(b) }))
    .filter((x) => x.s < 9)
    .sort((x, y) => x.s - y.s)
    .map((x) => x.b);
}

/** Nội dung chuyển khoản: "<Người trả> tra <Người nhận> <Chuyến>", tối đa 50 ký tự không dấu. */
export function transferNote(from: string, to: string, trip: string): string {
  return toAscii(`${from} tra ${to} ${trip}`).slice(0, 50).trim();
}

export function holderName(s: string): string {
  return toAscii(s).toUpperCase();
}

export function vietQrUrl(opts: {
  bin: string;
  acc: string;
  amount: number;
  note: string;
  holder?: string;
  template?: 'compact2' | 'compact' | 'qr_only' | 'print';
}): string {
  const params = new URLSearchParams({ amount: String(Math.round(opts.amount)), addInfo: toAscii(opts.note).slice(0, 50) });
  if (opts.holder) params.set('accountName', holderName(opts.holder));
  return `https://img.vietqr.io/image/${opts.bin}-${encodeURIComponent(opts.acc)}-${opts.template ?? 'compact2'}.png?${params}`;
}
