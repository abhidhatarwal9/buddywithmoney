import { useEffect, useRef, useState } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useMonthYear } from '@/contexts/MonthYearContext';

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  value?: string; // yyyy-MM-dd
  onChange: (v: string) => void;
  fromYear?: number;
  toYear?: number;
  title?: string;
  /** When true (default), show only day wheel using month/year from dashboard context. Set false for DOB. */
  dayOnly?: boolean;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const ROW_H = 40;

function Wheel({ items, value, onChange, width = 'w-20' }: { items: (string | number)[]; value: number; onChange: (i: number) => void; width?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    if (!ref.current) return;
    ref.current.scrollTo({ top: value * ROW_H, behavior: 'smooth' });
  }, [value]);

  const handleScroll = () => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      if (!ref.current) return;
      const idx = Math.round(ref.current.scrollTop / ROW_H);
      const clamped = Math.max(0, Math.min(items.length - 1, idx));
      if (clamped !== value) onChange(clamped);
      ref.current.scrollTo({ top: clamped * ROW_H, behavior: 'smooth' });
    }, 120);
  };

  return (
    <div className={cn('relative h-[200px] overflow-hidden', width)}>
      <div className="pointer-events-none absolute left-1 right-1 top-1/2 -translate-y-1/2 h-[40px] rounded-xl bg-primary/10 border border-primary/30" />
      <div
        ref={ref}
        onScroll={handleScroll}
        className="h-full overflow-y-scroll snap-y snap-mandatory scrollbar-none"
        style={{ scrollbarWidth: 'none', paddingTop: ROW_H * 2, paddingBottom: ROW_H * 2 }}
      >
        {items.map((it, i) => (
          <div
            key={i}
            onClick={() => onChange(i)}
            className={cn(
              'h-[40px] flex items-center justify-center snap-center text-base tabular-nums select-none cursor-pointer transition-all',
              i === value ? 'text-foreground font-bold text-lg' : 'text-muted-foreground/60',
            )}
          >
            {it}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function WheelDatePicker({ open, onOpenChange, value, onChange, fromYear, toYear, title = 'Pick a date', dayOnly = true }: Props) {
  // Get dashboard month/year — context may not exist on auth routes, guard with try
  let ctxMonth: number | null = null;
  let ctxYear: number | null = null;
  try {
    const my = useMonthYear();
    ctxMonth = my.month;
    ctxYear = my.year;
  } catch { /* not inside provider */ }

  const now = new Date();
  const minY = fromYear ?? 2000;
  const maxY = toYear ?? now.getFullYear() + 5;
  const initial = value ? new Date(value) : now;

  // For day-only: month/year come from context (current dashboard view), value only contributes the day
  const baseYear = dayOnly && ctxYear != null ? ctxYear : initial.getFullYear();
  const baseMonth = dayOnly && ctxMonth != null ? ctxMonth - 1 : initial.getMonth();

  const [y, setY] = useState(baseYear);
  const [m, setM] = useState(baseMonth);
  const [d, setD] = useState(initial.getDate());

  useEffect(() => {
    if (!open) return;
    const init = value ? new Date(value) : new Date();
    if (dayOnly && ctxYear != null && ctxMonth != null) {
      setY(ctxYear); setM(ctxMonth - 1); setD(init.getDate());
    } else {
      setY(init.getFullYear()); setM(init.getMonth()); setD(init.getDate());
    }
  }, [open, value, dayOnly, ctxYear, ctxMonth]);

  const years = Array.from({ length: maxY - minY + 1 }, (_, i) => minY + i);
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  useEffect(() => { if (d > daysInMonth) setD(daysInMonth); }, [daysInMonth]); // eslint-disable-line

  const confirm = () => {
    const dd = String(Math.min(d, daysInMonth)).padStart(2, '0');
    const mm = String(m + 1).padStart(2, '0');
    onChange(`${y}-${mm}-${dd}`);
    onOpenChange(false);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="rounded-t-3xl pb-[env(safe-area-inset-bottom)] max-h-[80vh] max-w-sm mx-auto inset-x-0"
      >
        <SheetHeader>
          <SheetTitle className="text-center text-base">{title}</SheetTitle>
          {dayOnly && (
            <p className="text-center text-xs text-muted-foreground">
              {MONTHS[m]} {y} <span className="opacity-60">· from dashboard</span>
            </p>
          )}
        </SheetHeader>
        {dayOnly ? (
          <div className="flex justify-center mt-3 px-1">
            <Wheel items={days} value={d - 1} onChange={(i) => setD(i + 1)} width="w-24" />
          </div>
        ) : (
          <div className="flex gap-1 mt-3 px-1 justify-center max-w-xs mx-auto">
            <Wheel items={days} value={d - 1} onChange={(i) => setD(i + 1)} width="w-[30%]" />
            <Wheel items={MONTHS} value={m} onChange={setM} width="w-[32%]" />
            <Wheel items={years} value={y - minY} onChange={(i) => setY(minY + i)} width="w-[36%]" />
          </div>
        )}
        <div className="flex gap-2 mt-4 px-1 max-w-xs mx-auto">
          <Button variant="outline" className="flex-1 rounded-xl h-11" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button className="flex-1 rounded-xl h-11" onClick={confirm}>Done</Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
