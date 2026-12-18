// Cập nhật src/data/banks.json từ API danh sách ngân hàng của VietQR.
// Chạy: npm run update-banks
import { writeFileSync } from 'node:fs';

const res = await fetch('https://api.vietqr.io/v2/banks');
if (!res.ok) throw new Error(`HTTP ${res.status}`);
const { data } = await res.json();
const seen = new Set();
const banks = data
  .filter((b) => b.transferSupported !== 0)
  .filter((b) => (seen.has(b.bin) ? false : seen.add(b.bin)))
  .map((b) => ({ bin: b.bin, code: b.code, short: b.shortName, name: b.name }));
writeFileSync(new URL('../src/data/banks.json', import.meta.url), JSON.stringify(banks, null, 1));
console.log(`Đã lưu ${banks.length} ngân hàng.`);
