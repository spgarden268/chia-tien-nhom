// Kiểm thử nhanh luồng chính trên trình duyệt thật.
// Chạy: npm run build && npm run preview  (cửa sổ khác)
//       CHROME_PATH="C:/Program Files/Google/Chrome/Application/chrome.exe" node scripts/smoke-test.mjs
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
const B = process.env.BASE_URL ?? 'http://localhost:4173/';
mkdirSync('shots', { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, permissions: ['clipboard-read', 'clipboard-write'] });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
const shot = (n) => page.screenshot({ path: `shots/${n}.png` });
const log = (...a) => console.log('•', ...a);

await page.goto(B);
await shot('01-home');
await page.click('text=Tạo chuyến đi mới');
await page.fill('#t-name', 'Đà Lạt test');
await page.fill('#t-member', 'An, Bình, Chi,');
log('chips', await page.locator('.chip-on').allInnerTexts());
await page.click('button:has-text("Bắt đầu")');
await page.waitForSelector('text=Chưa có khoản chi nào');
await shot('02-empty');

async function addExpense({ amount, title, payer, exclude = [] }) {
  await page.locator('button:has-text("Thêm khoản chi"):visible').first().click();
  await page.fill('#x-amount', amount);
  const preview = await page.locator('#x-amount + div').innerText();
  await page.fill('#x-title', title);
  await page.locator('[role=dialog] button.chip-on, [role=dialog] button.chip-off').filter({ hasText: new RegExp(`^${payer}$`) }).first().click();
  for (const x of exclude) await page.locator('[role=dialog] button[aria-pressed]').filter({ hasText: x }).click();
  if (title === 'Khách sạn') await shot('03-sheet');
  await page.click('[role=dialog] button:has-text("Lưu")');
  return preview;
}
log('150k →', await addExpense({ amount: '150k', title: 'Khách sạn', payer: 'An' }));
log('1tr5 →', await addExpense({ amount: '1tr5', title: 'Lẩu', payer: 'Bình', exclude: ['Chi'] }));
log('200 →', await addExpense({ amount: '200', title: 'Cafe', payer: 'Chi' }));
await shot('04-expenses');
log('list', (await page.locator('main, section').first().innerText()).slice(0, 400).replace(/\n/g, ' | '));

// thành viên: thêm ngân hàng cho Bình
await page.click('nav button:has-text("Thành viên")');
await page.locator('section:visible button:has-text("Bình")').first().click();
await page.click('text=Chọn ngân hàng');
await page.fill('input[placeholder^="Gõ vcb"]', 'vcb');
await page.click('[role=dialog] li button:has-text("Vietcombank")');
await page.fill('#m-acc', '0011223344');
await page.fill('#m-holder', 'Trần Thị Bình');
await shot('05-member');
await page.click('[role=dialog] button:has-text("Lưu")');
await shot('06-members');
log('members', (await page.locator('section:visible').innerText()).replace(/\n/g, ' | '));

// chốt sổ
await page.click('nav button:has-text("Chốt sổ")');
await shot('07-settle');
log('settle', (await page.locator('section:visible').innerText()).replace(/\n/g, ' | '));
await page.locator('button:has-text("Mã QR"):visible').first().click();
const src = await page.locator('[role=dialog] img').getAttribute('src');
log('qr src', src);
await page.waitForTimeout(2500);
await shot('08-qr');
await page.keyboard.press('Escape');
await page.locator('button:has-text("Copy nội dung"):visible').first().click();
log('clipboard', JSON.stringify(await page.evaluate(() => navigator.clipboard.readText())));
await page.locator('button:has-text("☐ Đã chuyển"):visible').first().click();

// chia sẻ
await page.waitForTimeout(400);
await page.click('button:has-text("Chia sẻ link")');
const url = await page.locator('[role=dialog] textarea').inputValue();
log('url length', url.length);
await shot('09-share');
await page.keyboard.press('Escape');

// mở bằng máy khác (context mới)
const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 860 } });
const p2 = await ctx2.newPage();
p2.on('pageerror', (e) => errors.push('p2 ' + e.message));
await p2.goto(url);
await p2.waitForSelector('text=Khoản chi');
await p2.screenshot({ path: 'shots/10-desktop.png' });
log('p2 has Lẩu', await p2.locator('text=Lẩu').count(), 'paid mark', await p2.locator('button:has-text("✓ Đã chuyển")').count());
// sửa trên máy 2
await p2.locator('button:has-text("Khách sạn"):visible').first().click();
await p2.fill('#x-amount', '300k');
await p2.click('[role=dialog] button:has-text("Lưu")');
await p2.waitForTimeout(500);

// máy 1: sửa tiếp rồi mở link cũ → phải hỏi
await page.click('nav button:has-text("Khoản chi")');
await addExpense({ amount: '50', title: 'Nước', payer: 'An' });
await page.waitForTimeout(500);
await page.goto('about:blank');
await page.goto(url);
await page.waitForTimeout(500);
log('conflict dialog', await page.locator('[role=alertdialog]').count());
await shot('11-conflict');
await page.click('button:has-text("Gộp cả hai")');
await page.waitForTimeout(300);
log('after merge', (await page.locator('section:visible').innerText()).replace(/\n/g, ' | ').slice(0, 300));

// undo xoá
await page.locator('button:has-text("Nước"):visible').first().click();
await page.click('[role=dialog] button:has-text("Xoá")');
log('after delete Nước count', await page.locator('section:visible >> text=Nước').count());
await page.click('button:has-text("Hoàn tác")');
log('after undo Nước count', await page.locator('section:visible >> text=Nước').count());

// link hỏng
await page.goto(B + '#data=abc');
await page.waitForTimeout(300);
log('bad link', await page.locator('h1').innerText());
// ví dụ
await page.goto(B + '#example');
await page.click('nav button:has-text("Chốt sổ")');
log('example settle', (await page.locator('section:visible').innerText()).replace(/\n/g, ' | ').slice(0, 500));
await shot('12-example-settle');
await page.goto(B);
await shot('13-home-recent');
log('errors', errors);
await browser.close();
