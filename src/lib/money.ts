/** Tiền luôn là số nguyên đồng. */

const nf = new Intl.NumberFormat('vi-VN');

/** 150000 → "150.000 đ"; -150000 → "−150.000 đ" (khoảng trắng không ngắt dòng trước "đ") */
export function fmtVnd(n: number): string {
  const s = nf.format(Math.abs(Math.round(n))) + '\u00a0đ';
  return n < 0 ? '−' + s : s;
}

/** Rút gọn cho chỗ nhỏ: 1250000 → "1,25tr", 150000 → "150k" */
export function fmtShort(n: number): string {
  const a = Math.abs(n);
  const sign = n < 0 ? '−' : '';
  if (a >= 1_000_000) return sign + trimDec(a / 1_000_000) + 'tr';
  if (a >= 1_000) return sign + trimDec(a / 1_000) + 'k';
  return sign + a + 'đ';
}

function trimDec(x: number): string {
  return (Math.round(x * 100) / 100).toString().replace('.', ',');
}

/** Làm tròn đến bội số gần nhất của unit (1, 1000, 5000…). */
export function roundTo(n: number, unit: number): number {
  if (unit <= 1) return Math.round(n) + 0;
  return Math.round(n / unit) * unit + 0; // + 0 để bỏ -0
}

const MAX = 9_999_999_999_999; // 13 chữ số (giới hạn của VietQR)

/**
 * Hiểu số tiền gõ kiểu Việt Nam.
 *   "150" → 150.000 (số trần < 1.000 tự nhân nghìn, trừ khi rawInput = true)
 *   "150k", "150 nghìn" → 150.000
 *   "1.5tr", "1,5tr", "1tr5", "1 triệu 5" → 1.500.000; "1tr250" → 1.250.000
 *   "2tr300k" → 2.300.000
 *   "150.000", "150,000", "150000" → 150.000
 * Trả về null nếu không hợp lệ hoặc bằng 0.
 */
export function parseVnd(input: string, rawInput = false): number | null {
  let s = input
    .toLowerCase()
    .normalize('NFC')
    .replace(/\s+/g, '')
    .replace(/(vnđ|vnd|đồng|dong|đ|d)$/, '');
  if (!s) return null;

  s = s
    .replace(/triệu|trieu|củ|cu/g, 'tr')
    .replace(/nghìn|nghin|ngàn|ngan|n/g, 'k')
    .replace(/m/g, 'tr');

  let value: number | null = null;
  let m: RegExpMatchArray | null;

  if ((m = s.match(/^(\d+)tr(\d{1,3})$/))) {
    // 1tr5, 1tr25, 1tr250: phần sau "tr" là trăm/chục nghìn
    value = +m[1] * 1_000_000 + +m[2].padEnd(3, '0') * 1_000;
  } else if ((m = s.match(/^(\d+)tr(\d{1,3})k$/))) {
    // 2tr300k: phần sau là nghìn
    value = +m[1] * 1_000_000 + +m[2] * 1_000;
  } else if ((m = s.match(/^(\d+(?:[.,]\d+)*)(tr|k)$/))) {
    const num = parseLooseNumber(m[1]);
    if (num === null) return null;
    value = num * (m[2] === 'tr' ? 1_000_000 : 1_000);
  } else if (/^\d+(?:[.,]\d+)*$/.test(s)) {
    const num = parseLooseNumber(s);
    if (num === null) return null;
    value = !rawInput && num < 1000 ? num * 1000 : num;
  } else {
    return null;
  }

  value = Math.round(value);
  if (!Number.isFinite(value) || value <= 0 || value > MAX) return null;
  return value;
}

/**
 * "150.000" / "150,000" / "1.234.567" → phân cách nghìn.
 * "1.5" / "1,5" / "12,75" → thập phân.
 */
function parseLooseNumber(s: string): number | null {
  if (/^\d+$/.test(s)) return +s;
  if (/^\d{1,3}([.,]\d{3})+$/.test(s)) {
    const sep = s.match(/[.,]/)![0];
    // dấu phân cách phải thống nhất
    if (s.split('').filter((c) => c === '.' || c === ',').some((c) => c !== sep)) return null;
    return +s.replace(/[.,]/g, '');
  }
  if (/^\d+[.,]\d{1,2}$/.test(s)) return +s.replace(',', '.');
  return null;
}
