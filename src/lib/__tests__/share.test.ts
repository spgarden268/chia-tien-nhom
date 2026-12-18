import { describe, expect, it } from 'vitest';
import { decodeTrip, encodeTrip, mergeTrips, BadLinkError } from '../share';
import { transferNote, vietQrUrl, toAscii, searchBanks } from '../vietqr';
import type { Trip } from '../types';

const base: Trip = {
  v: 1, id: 'abc12345', name: 'Đà Lạt 3N2Đ', currency: 'VND', rounding: 1000,
  members: [
    { id: 'a', name: 'An', bank: { bin: '970436', acc: '0123456789', holder: 'NGUYEN VAN AN' } },
    { id: 'b', name: 'Bình' },
  ],
  expenses: [
    { id: 'e1', title: 'Lẩu gà lá é', amount: 900_000, payerId: 'a', splitAmong: ['a', 'b'], splitMode: 'equal', date: '2026-12-16', category: 'food' },
    { id: 'e2', title: 'Cafe', amount: 100_000, payerId: 'b', splitAmong: ['a', 'b'], splitMode: 'exact', splitValues: { a: 60_000, b: 40_000 }, date: '2026-12-17', note: 'Túi Mơ To' },
  ],
  paidTransfers: ['b>a:400000'],
  updatedAt: 1_797_000_000_000,
  rev: 3,
};

describe('link #data', () => {
  it('mã hoá rồi giải mã ra đúng như cũ', () => {
    expect(decodeTrip(encodeTrip(base))).toEqual(base);
  });
  it('chỉ dùng ký tự an toàn cho URL', () => {
    expect(encodeTrip(base)).toMatch(/^[A-Za-z0-9+\-$]+$/);
  });
  it('link hỏng báo lỗi rõ ràng', () => {
    expect(() => decodeTrip('xxxx')).toThrow(BadLinkError);
  });
  it('30 khoản chi, 6 người vẫn gọn', () => {
    const t: Trip = {
      ...base,
      members: Array.from({ length: 6 }, (_, i) => ({ id: 'm' + i, name: 'Bạn ' + i })),
      expenses: Array.from({ length: 30 }, (_, i) => ({
        id: 'e' + i, title: 'Khoản chi số ' + i, amount: 100_000 + i * 1000, payerId: 'm' + (i % 6),
        splitAmong: ['m0', 'm1', 'm2', 'm3', 'm4', 'm5'], splitMode: 'equal' as const, date: '2026-12-16',
      })),
      paidTransfers: [],
    };
    expect(encodeTrip(t).length).toBeLessThan(2500);
  });
  it('gộp hai bản', () => {
    const other: Trip = { ...base, updatedAt: base.updatedAt + 1, expenses: [{ ...base.expenses[0], amount: 1_000_000 }] };
    const m = mergeTrips(base, other);
    expect(m.expenses).toHaveLength(2);
    expect(m.expenses.find((e) => e.id === 'e1')!.amount).toBe(1_000_000);
  });
});

describe('VietQR', () => {
  it('bỏ dấu', () => {
    expect(toAscii('Đà Lạt 3N2Đ!')).toBe('Da Lat 3N2D');
  });
  it('nội dung ≤ 50 ký tự', () => {
    expect(transferNote('Nguyễn Thị Bình', 'Trần Văn Anh', 'Chuyến đi Phú Quốc mùa hè năm hai không hai sáu').length).toBeLessThanOrEqual(50);
  });
  it('tạo URL đúng cú pháp Quick Link', () => {
    const u = vietQrUrl({ bin: '970436', acc: '0123456789', amount: 150_000, note: 'Bình trả An', holder: 'Nguyễn Văn An' });
    expect(u).toBe('https://img.vietqr.io/image/970436-0123456789-compact2.png?amount=150000&addInfo=Binh+tra+An&accountName=NGUYEN+VAN+AN');
  });
  it('tìm ngân hàng', () => {
    expect(searchBanks('vcb')[0].short).toBe('Vietcombank');
    expect(searchBanks('vietcom')[0].short).toBe('Vietcombank');
    expect(searchBanks('970422')[0].short).toBe('MBBank');
  });
});
