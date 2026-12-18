import { z } from 'zod';

export type Id = string;

export const CATEGORIES = {
  food: { label: 'Ăn uống', emoji: '🍲' },
  stay: { label: 'Khách sạn', emoji: '🏨' },
  move: { label: 'Di chuyển', emoji: '🚕' },
  ticket: { label: 'Vé', emoji: '🎟️' },
  coffee: { label: 'Cafe', emoji: '☕' },
  other: { label: 'Khác', emoji: '🧾' },
} as const;
export type Category = keyof typeof CATEGORIES;

const GUESS: [Category, RegExp][] = [
  ['coffee', /cafe|cà phê|ca phe|coffee|trà sữa|tra sua|highlands|phúc long|starbucks/i],
  ['stay', /khách sạn|khach san|homestay|hotel|resort|phòng|villa|nhà nghỉ|airbnb/i],
  ['move', /xe|taxi|grab|xăng|xang|máy bay|vé tàu|tàu|bus|đò|thuyền|cáp treo|gửi xe|be |xanh sm/i],
  ['ticket', /vé|ve |tham quan|vào cổng|công viên|thác|show|bảo tàng/i],
  ['food', /ăn|an |lẩu|lau|nướng|bún|phở|cơm|bánh|hải sản|bia|nhậu|quán|nhà hàng|buffet|sáng|trưa|tối|snack|trái cây/i],
];

/** Đoán loại khoản chi từ tên, VD "Lẩu gà" → food. */
export function guessCategory(title: string): Category | undefined {
  return GUESS.find(([, re]) => re.test(title))?.[0];
}

export const BankSchema = z.object({
  bin: z.string().regex(/^\d{6}$/),
  acc: z.string().regex(/^[A-Za-z0-9]{1,19}$/),
  holder: z.string().max(60).optional(),
});

export const MemberSchema = z.object({
  id: z.string().min(1).max(12),
  name: z.string().min(1).max(40),
  bank: BankSchema.optional(),
});

export const ExpenseSchema = z.object({
  id: z.string().min(1).max(12),
  title: z.string().max(80),
  amount: z.number().int().positive(),
  payerId: z.string(),
  splitAmong: z.array(z.string()).min(1),
  splitMode: z.enum(['equal', 'exact', 'shares']),
  splitValues: z.record(z.string(), z.number().int().nonnegative()).optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  category: z.enum(['food', 'stay', 'move', 'ticket', 'coffee', 'other']).optional(),
  note: z.string().max(200).optional(),
});

export const TripSchema = z
  .object({
    v: z.literal(1),
    id: z.string().min(4).max(16),
    name: z.string().max(60),
    currency: z.literal('VND'),
    rounding: z.union([z.literal(1), z.literal(1000), z.literal(5000), z.literal(10000)]),
    rawInput: z.boolean().optional(),
    members: z.array(MemberSchema),
    expenses: z.array(ExpenseSchema),
    paidTransfers: z.array(z.string()),
    updatedAt: z.number(),
    rev: z.number().int().nonnegative(),
  })
  .superRefine((t, ctx) => {
    const ids = new Set(t.members.map((m) => m.id));
    for (const e of t.expenses) {
      if (!ids.has(e.payerId) || e.splitAmong.some((x) => !ids.has(x))) {
        ctx.addIssue({ code: 'custom', message: `Khoản "${e.title}" tham chiếu thành viên không tồn tại` });
      }
    }
  });

export type Bank = z.infer<typeof BankSchema>;
export type Member = z.infer<typeof MemberSchema>;
export type Expense = z.infer<typeof ExpenseSchema>;
export type Trip = z.infer<typeof TripSchema>;
export type Rounding = Trip['rounding'];

export interface Transfer {
  from: Id;
  to: Id;
  amount: number;
}
