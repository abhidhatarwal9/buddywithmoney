import { useEffect, useState } from 'react';
import { Calculator as CalcIcon, X, Delete } from 'lucide-react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

const btnBase =
  'h-14 rounded-2xl text-lg font-semibold transition-all duration-150 active:scale-90 shadow-sm select-none flex items-center justify-center';

export default function FloatingCalculator() {
  const [open, setOpen] = useState(false);
  const [expr, setExpr] = useState('');
  const [result, setResult] = useState('');
  const [flash, setFlash] = useState(false);
  const [history, setHistory] = useState<string[]>([]);

  const append = (v: string) => setExpr(e => (e + v).slice(0, 40));
  const clear = () => { setExpr(''); setResult(''); };
  const back = () => setExpr(e => e.slice(0, -1));

  const evaluate = () => {
    if (!expr.trim()) return;
    try {
      const safe = expr.replace(/[^0-9+\-*/.() %]/g, '').replace(/%/g, '/100');
      // eslint-disable-next-line no-new-func
      const val = Function(`"use strict"; return (${safe})`)();
      if (typeof val === 'number' && isFinite(val)) {
        const out = String(Number(val.toFixed(6)));
        setResult(out);
        setHistory(h => [`${expr} = ${out}`, ...h].slice(0, 4));
        setFlash(true);
        setTimeout(() => setFlash(false), 250);
      } else setResult('Error');
    } catch { setResult('Error'); }
  };

  // Physical keyboard support
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (/^[0-9+\-*/.()%]$/.test(e.key)) append(e.key);
      else if (e.key === 'Enter' || e.key === '=') { e.preventDefault(); evaluate(); }
      else if (e.key === 'Backspace') back();
      else if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, expr]);

  const num = 'bg-card/80 border border-border/60 hover:bg-muted/60 backdrop-blur';
  const op = 'bg-primary/12 text-primary hover:bg-primary/20';

  const keys: { label: React.ReactNode; onClick: () => void; className?: string }[] = [
    { label: 'AC', onClick: clear, className: 'bg-rose-500/15 text-rose-500 hover:bg-rose-500/25 text-base' },
    { label: <Delete className="w-5 h-5" />, onClick: back, className: 'bg-muted/70 hover:bg-muted' },
    { label: '%', onClick: () => append('%'), className: op },
    { label: '÷', onClick: () => append('/'), className: op },
    { label: '7', onClick: () => append('7'), className: num },
    { label: '8', onClick: () => append('8'), className: num },
    { label: '9', onClick: () => append('9'), className: num },
    { label: '×', onClick: () => append('*'), className: op },
    { label: '4', onClick: () => append('4'), className: num },
    { label: '5', onClick: () => append('5'), className: num },
    { label: '6', onClick: () => append('6'), className: num },
    { label: '−', onClick: () => append('-'), className: op },
    { label: '1', onClick: () => append('1'), className: num },
    { label: '2', onClick: () => append('2'), className: num },
    { label: '3', onClick: () => append('3'), className: num },
    { label: '+', onClick: () => append('+'), className: op },
    { label: '0', onClick: () => append('0'), className: cn(num, 'col-span-2') },
    { label: '.', onClick: () => append('.'), className: num },
    {
      label: '=',
      onClick: evaluate,
      className: 'bg-gradient-to-br from-primary to-primary/80 text-primary-foreground shadow-lg shadow-primary/30',
    },
  ];

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label="Open calculator"
        className="group fixed z-40 right-4 bottom-24 w-14 h-14 rounded-full bg-gradient-to-br from-primary to-primary/70 text-primary-foreground shadow-xl shadow-primary/30 flex items-center justify-center active:scale-90 transition-all duration-300 hover:shadow-2xl hover:-translate-y-0.5"
        style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
      >
        <span className="absolute inset-0 rounded-full bg-primary/30 animate-ping opacity-0 group-hover:opacity-60" />
        <CalcIcon className="w-6 h-6 transition-transform duration-300 group-hover:rotate-12" />
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm rounded-[28px] p-4 border-border/50 bg-card/95 backdrop-blur-2xl shadow-2xl [&>button.absolute]:hidden">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-primary/12 flex items-center justify-center">
                <CalcIcon className="w-4 h-4 text-primary" />
              </div>
              <p className="text-sm font-bold">Calculator</p>
            </div>
            <button
              onClick={() => setOpen(false)}
              aria-label="Close calculator"
              className="w-10 h-10 rounded-full bg-gradient-to-br from-rose-500 to-red-600 text-white shadow-lg shadow-rose-500/30 flex items-center justify-center transition-all active:scale-90 hover:brightness-110"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="rounded-3xl bg-gradient-to-br from-muted/60 to-muted/20 border border-border/40 p-4 mb-3 min-h-[140px] flex flex-col justify-end overflow-hidden">
            {history.length > 0 && (
              <p className="text-right text-xs text-muted-foreground/70 truncate mb-1">{history[0]}</p>
            )}
            <p className="text-right text-2xl font-semibold text-muted-foreground truncate">{expr || '0'}</p>
            <p
              className={cn(
                'text-right text-5xl font-extrabold truncate transition-all duration-200 leading-tight',
                flash ? 'scale-105 text-primary' : 'scale-100',
              )}
            >
              {result || '\u00A0'}
            </p>
          </div>


          <div className="grid grid-cols-4 gap-2">
            {keys.map((k, i) => (
              <button
                key={i}
                onClick={k.onClick}
                className={cn(btnBase, k.className)}
                style={{ animation: `fade-in 0.25s ease-out ${i * 12}ms both` }}
              >
                {k.label}
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
