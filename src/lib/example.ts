import type { Trip } from './types';
import { today } from './ids';

/** Chuyến đi mẫu: sửa thoải mái, không lưu. STK toàn số 0, chỉ để minh hoạ. */
export function exampleTrip(): Trip {
  const d = today();
  return {
    v: 1,
    id: 'example',
    name: 'Đà Lạt 3N2Đ (ví dụ)',
    currency: 'VND',
    rounding: 1000,
    members: [
      { id: 'an', name: 'An', bank: { bin: '970436', acc: '0000000000', holder: 'NGUYEN VAN AN' } },
      { id: 'binh', name: 'Bình', bank: { bin: '970422', acc: '0000000001', holder: 'TRAN THI BINH' } },
      { id: 'chi', name: 'Chi' },
      { id: 'dung', name: 'Dũng' },
    ],
    expenses: [
      { id: 'e1', title: 'Homestay 2 đêm', amount: 2_400_000, payerId: 'an', splitAmong: ['an', 'binh', 'chi', 'dung'], splitMode: 'equal', date: d, category: 'stay' },
      { id: 'e2', title: 'Lẩu gà lá é', amount: 900_000, payerId: 'binh', splitAmong: ['an', 'binh', 'chi', 'dung'], splitMode: 'equal', date: d, category: 'food' },
      { id: 'e3', title: 'Cafe Túi Mơ To', amount: 180_000, payerId: 'binh', splitAmong: ['binh', 'chi'], splitMode: 'equal', date: d, category: 'coffee', note: 'An và Dũng đi ngủ sớm' },
      { id: 'e4', title: 'Thuê xe máy', amount: 600_000, payerId: 'dung', splitAmong: ['an', 'binh', 'dung'], splitMode: 'shares', splitValues: { an: 1, binh: 1, dung: 2 }, date: d, category: 'move', note: 'Chi đi nhờ; Dũng thuê 2 ngày' },
      { id: 'e5', title: 'Vé thác Datanla', amount: 400_000, payerId: 'an', splitAmong: ['an', 'binh', 'chi', 'dung'], splitMode: 'equal', date: d, category: 'ticket' },
    ],
    paidTransfers: [],
    updatedAt: Date.now(),
    rev: 0,
  };
}
