import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

interface MonthYearSelectorProps {
  month: number;
  year: number;
  onMonthChange: (m: number) => void;
  onYearChange: (y: number) => void;
}

const currentYear = new Date().getFullYear();
const years = Array.from({ length: 5 }, (_, i) => currentYear - 2 + i);

const MonthYearSelector = ({ month, year, onMonthChange, onYearChange }: MonthYearSelectorProps) => (
  <div className="flex gap-2">
    <Select value={String(month)} onValueChange={v => onMonthChange(Number(v))}>
      <SelectTrigger className="h-8 text-xs w-[120px]">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {MONTHS.map((m, i) => (
          <SelectItem key={i} value={String(i + 1)}>{m}</SelectItem>
        ))}
      </SelectContent>
    </Select>
    <Select value={String(year)} onValueChange={v => onYearChange(Number(v))}>
      <SelectTrigger className="h-8 text-xs w-[80px]">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {years.map(y => (
          <SelectItem key={y} value={String(y)}>{y}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  </div>
);

export default MonthYearSelector;
