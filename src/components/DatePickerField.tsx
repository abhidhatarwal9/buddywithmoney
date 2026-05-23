import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { CalendarIcon } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

interface Props {
  value: string; // yyyy-MM-dd
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
  fromYear?: number;
  toYear?: number;
}

export default function DatePickerField({ value, onChange, placeholder = 'Pick date', className, fromYear, toYear }: Props) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className={cn(
            'w-full min-w-0 justify-start text-left font-normal h-9 px-2.5 text-xs rounded-lg',
            !value && 'text-muted-foreground',
            className,
          )}
        >
          <CalendarIcon className="mr-1.5 h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{value ? format(new Date(value), 'd MMM yy') : placeholder}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="p-0 w-[calc(100vw-1rem)] max-w-[340px] rounded-2xl"
        align="start"
        sideOffset={4}
        collisionPadding={8}
      >
        <Calendar
          mode="single"
          selected={value ? new Date(value) : undefined}
          onSelect={(d) => d && onChange(format(d, 'yyyy-MM-dd'))}
          captionLayout="dropdown-buttons"
          fromYear={fromYear ?? 2000}
          toYear={toYear ?? new Date().getFullYear() + 5}
          className={cn('p-2 pointer-events-auto w-full')}
        />
      </PopoverContent>
    </Popover>
  );
}
