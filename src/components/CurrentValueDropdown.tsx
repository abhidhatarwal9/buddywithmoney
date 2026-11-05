import { Sparkles, ChevronDown } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { useCurrentValue } from '@/contexts/CurrentValueContext';

/**
 * Dropdown that holds the per-category "Current Value" toggles.
 * One switch + return-rate input per investment category — never rendered
 * as full-page toggle cards.
 */
export default function CurrentValueDropdown({ types, className = '' }: { types: string[]; className?: string }) {
  const { getCat, setCat, isAnyOn } = useCurrentValue();
  const active = isAnyOn(types);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold border transition active:scale-95 ${
            active
              ? 'bg-fuchsia-500/15 border-fuchsia-500/40 text-fuchsia-600 dark:text-fuchsia-400'
              : 'bg-card border-border/50 text-muted-foreground hover:bg-muted/50'
          } ${className}`}
          aria-label="Current value settings per category"
        >
          <Sparkles className="w-3.5 h-3.5" />
          Current Value
          <ChevronDown className="w-3 h-3" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="center"
        collisionPadding={10}
        className="w-72 max-w-[calc(100vw-1.5rem)] p-3 rounded-2xl"
      >
        <p className="text-xs font-bold text-foreground">Current Value</p>
        <p className="text-[10px] text-muted-foreground mt-0.5">Grow each category's savings to today at its own return rate</p>
        <div className="mt-2 max-h-72 overflow-y-auto divide-y divide-border/40">
          {types.map(t => {
            const cat = getCat(t);
            return (
              <div key={t} className="py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-foreground truncate">{t}</span>
                  <Switch
                    checked={cat.enabled}
                    onCheckedChange={v => setCat(t, { ...cat, enabled: v })}
                    aria-label={`Toggle current value for ${t}`}
                  />
                </div>
                {cat.enabled && (
                  <div className="mt-1.5 flex items-center gap-2">
                    <Input
                      type="number"
                      inputMode="decimal"
                      min={0}
                      value={cat.rate}
                      onChange={e => setCat(t, { ...cat, rate: Math.max(0, Number(e.target.value) || 0) })}
                      className="h-8 w-20 rounded-lg text-center text-xs"
                      aria-label={`Annual return rate percent for ${t}`}
                    />
                    <span className="text-[10px] text-muted-foreground">% per year, compounded monthly</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
