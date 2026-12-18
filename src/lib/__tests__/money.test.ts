import { describe, expect, it } from 'vitest';
import { fmtVnd, parseVnd, roundTo } from '../money';

describe('parseVnd', () => {
  const cases: [string, number | null][] = [
    ['150', 150_000],
    ['150k', 150_000],
    ['150K', 150_000],
    ['150 nghìn', 150_000],
    ['150 ngàn', 150_000],
    ['150n', 150_000],
    ['1.5tr', 1_500_000],
    ['1,5tr', 1_500_000],
    ['1tr5', 1_500_000],
    ['1tr25', 1_250_000],
    ['1tr250', 1_250_000],
    ['1 triệu 5', 1_500_000],
    ['1.5m', 1_500_000],
    ['2tr300k', 2_300_000],
    ['2tr', 2_000_000],
    ['150.000', 150_000],
    ['150,000', 150_000],
    ['150000', 150_000],
    ['1.234.567', 1_234_567],
    ['1500', 1_500],
    ['150.000 đ', 150_000],
    ['150000đ', 150_000],
    ['150k vnd', 150_000],
    ['1.5', 1_500],
    ['12,5', 12_500],
    ['0', null],
    ['', null],
    ['abc', null],
    ['-5', null],
    ['1.2.3', null],
    ['1.500,000', null],
  ];
  it.each(cases)('%s → %s', (input, expected) => {
    expect(parseVnd(input)).toBe(expected);
  });

  it('rawInput: gõ 150 = 150 đồng', () => {
    expect(parseVnd('150', true)).toBe(150);
    expect(parseVnd('150k', true)).toBe(150_000);
  });
});

describe('fmtVnd', () => {
  const fmt = (n: number) => fmtVnd(n).replace(/\u00a0/g, ' ');
  it('định dạng kiểu Việt Nam', () => {
    expect(fmt(150_000)).toBe('150.000 đ');
    expect(fmt(1_250_000)).toBe('1.250.000 đ');
    expect(fmt(0)).toBe('0 đ');
    expect(fmt(-150_000)).toBe('−150.000 đ');
  });
});

describe('roundTo', () => {
  it('làm tròn đến bội số', () => {
    expect(roundTo(268_333, 1000)).toBe(268_000);
    expect(roundTo(268_500, 1000)).toBe(269_000);
    expect(roundTo(12_499, 5000)).toBe(10_000);
    expect(roundTo(12.6, 1)).toBe(13);
  });
});
