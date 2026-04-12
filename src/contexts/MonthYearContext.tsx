import { createContext, useContext, useState, ReactNode } from 'react';

interface MonthYearContextType {
  month: number;
  year: number;
  setMonth: (m: number) => void;
  setYear: (y: number) => void;
  label: string;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const MonthYearContext = createContext<MonthYearContextType | null>(null);

export function MonthYearProvider({ children }: { children: ReactNode }) {
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());
  const label = `${MONTHS[month - 1]} ${year}`;

  return (
    <MonthYearContext.Provider value={{ month, year, setMonth, setYear, label }}>
      {children}
    </MonthYearContext.Provider>
  );
}

export function useMonthYear() {
  const ctx = useContext(MonthYearContext);
  if (!ctx) throw new Error('useMonthYear must be used within MonthYearProvider');
  return ctx;
}
