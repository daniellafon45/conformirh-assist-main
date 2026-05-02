import { useMemo, useRef } from 'react';
import { Input } from '@/components/ui/input';

type Props = {
  value: string;
  onChange: (v: string) => void;
  length?: number;
};

export function OtpInput({ value, onChange, length = 6 }: Props) {
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  const chars = useMemo(() => {
    const arr = Array.from({ length }, (_, i) => value[i] || '');
    return arr;
  }, [value, length]);

  return (
    <div className="flex gap-2 justify-center">
      {chars.map((c, idx) => (
        <Input
          key={idx}
          ref={(el) => (refs.current[idx] = el)}
          className="w-11 h-12 text-center text-lg"
          value={c}
          inputMode="numeric"
          maxLength={1}
          onChange={(e) => {
            const digit = e.target.value.replace(/\D/g, '').slice(-1);
            const next = chars.slice();
            next[idx] = digit;
            const joined = next.join('');
            onChange(joined);
            if (digit && idx < length - 1) refs.current[idx + 1]?.focus();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Backspace' && !chars[idx] && idx > 0) {
              refs.current[idx - 1]?.focus();
            }
          }}
          onPaste={(e) => {
            const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
            if (!pasted) return;
            e.preventDefault();
            onChange(pasted);
            refs.current[Math.min(length - 1, pasted.length - 1)]?.focus();
          }}
        />
      ))}
    </div>
  );
}

