import { forwardRef, useEffect, useState } from 'react';
import { fmtVnd, parseVnd } from '../lib/money';

interface Props {
  value: number | null;
  onChange: (v: number | null) => void;
  rawInput?: boolean;
  big?: boolean;
  placeholder?: string;
  quick?: boolean;
  id?: string;
  'aria-label'?: string;
}

/** Ô nhập tiền: gõ 150 / 150k / 1tr5, xem trước "= 150.000 đ" ngay bên dưới. */
export const MoneyInput = forwardRef<HTMLInputElement, Props>(function MoneyInput(
  { value, onChange, rawInput, big, placeholder = 'VD: 150k, 1tr5', quick, id, ...rest },
  ref,
) {
  const [text, setText] = useState(value ? String(value) : '');
  const [touched, setTouched] = useState(false);

  // đồng bộ khi giá trị bị đổi từ ngoài (nút +50k)
  useEffect(() => {
    if (value !== parseVnd(text, rawInput)) setText(value ? String(value) : '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const parsed = parseVnd(text, rawInput);
  const error = touched && text.trim() !== '' && parsed === null ? 'Số tiền không hợp lệ' : null;

  return (
    <div>
      <input
        ref={ref}
        id={id}
        aria-label={rest['aria-label']}
        className={`field ${big ? 'py-3 text-2xl font-bold' : ''} ${error ? 'border-red-400' : ''}`}
        inputMode="decimal"
        autoComplete="off"
        placeholder={placeholder}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          onChange(parseVnd(e.target.value, rawInput));
        }}
        onBlur={() => setTouched(true)}
      />
      <div className={`mt-1 min-h-5 text-sm ${error ? 'text-red-600' : 'text-emerald-700 dark:text-emerald-400'}`}>
        {error ?? (parsed !== null && String(parsed) !== text.trim() ? `= ${fmtVnd(parsed)}` : '')}
      </div>
      {quick && (
        <div className="mt-1 flex gap-2">
          {[50_000, 100_000, 500_000].map((x) => (
            <button
              key={x}
              type="button"
              className="btn-ghost btn-sm flex-1"
              onClick={() => {
                const v = (parsed ?? 0) + x;
                setText(String(v));
                onChange(v);
              }}
            >
              +{x / 1000}k
            </button>
          ))}
        </div>
      )}
    </div>
  );
});
