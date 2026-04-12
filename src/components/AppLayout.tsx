import { useAuth } from '@/contexts/AuthContext';
import { useCurrency, CURRENCIES } from '@/contexts/CurrencyContext';
import { useMonthYear } from '@/contexts/MonthYearContext';
import { useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Wallet, ArrowDownCircle, ArrowRightLeft, ArrowUpCircle, LogOut, User, Heart, Menu, FileSpreadsheet, Moon, Sun, PiggyBank, Globe, FileText } from 'lucide-react';
import { cn } from '@/lib/utils';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSub, DropdownMenuSubTrigger, DropdownMenuSubContent } from '@/components/ui/dropdown-menu';
import { useSalaryBudget, useIncoming, useOutgoing, useTransactions, useActualByCategory } from '@/hooks/useBudgetData';
import { exportAllToExcel, exportAllToPDF } from '@/lib/exportToExcel';
import { Switch } from '@/components/ui/switch';
import { useTheme } from '@/hooks/useTheme';

const tabs = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/budget', label: 'Budget', icon: Wallet },
  { path: '/transactions', label: 'Txns', icon: ArrowRightLeft, bigger: true },
  { path: '/incoming', label: 'In', icon: ArrowDownCircle },
  { path: '/outgoing', label: 'Out', icon: ArrowUpCircle },
  { path: '/savings', label: 'Save', icon: PiggyBank },
];

const AppLayout = ({ children }: { children: React.ReactNode }) => {
  const { signOut, user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const { month, year } = useMonthYear();
  const budget = useSalaryBudget(month, year);
  const incoming = useIncoming(month, year);
  const outgoing = useOutgoing(month, year);
  const transactions = useTransactions(month, year);
  const actualMap = useActualByCategory(transactions.data);
  const { theme, toggleTheme } = useTheme();
  const { currency, setCurrencyCode } = useCurrency();

  const handleExport = (format: 'excel' | 'pdf') => {
    if (format === 'pdf') {
      exportAllToPDF(budget.data || [], incoming.data || [], outgoing.data || [], transactions.data || [], actualMap);
    } else {
      exportAllToExcel(budget.data || [], incoming.data || [], outgoing.data || [], transactions.data || [], actualMap);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="bg-card border-b border-border px-4 py-3 flex items-center justify-between sticky top-0 z-30">
        <button onClick={() => navigate('/')} className="flex items-center gap-2 hover:opacity-80 transition-opacity">
          <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center">
            <Wallet className="w-4 h-4 text-primary" />
          </div>
          <span className="font-bold text-foreground text-lg hidden sm:inline">Buddy with Money</span>
          <span className="font-bold text-foreground text-base sm:hidden">BWM</span>
        </button>
        <div className="flex items-center gap-3">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="text-muted-foreground hover:text-foreground transition-colors" title="Export">
                <FileSpreadsheet className="w-5 h-5" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => handleExport('excel')} className="gap-2">
                <FileSpreadsheet className="w-4 h-4" />
                <span>Export to Excel</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleExport('pdf')} className="gap-2">
                <FileText className="w-4 h-4" />
                <span>Export to PDF</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="text-muted-foreground hover:text-foreground transition-colors">
                <Menu className="w-5 h-5" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuItem className="gap-2" onClick={() => navigate('/profile')}>
                <User className="w-4 h-4" />
                <div className="flex flex-col">
                  <span className="text-sm font-medium">Profile</span>
                  <span className="text-xs text-muted-foreground truncate max-w-[140px]">{user?.email}</span>
                </div>
              </DropdownMenuItem>
              <DropdownMenuSub>
                <DropdownMenuSubTrigger className="gap-2">
                  <Globe className="w-4 h-4" />
                  <span>Currency ({currency.code})</span>
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent>
                  {CURRENCIES.map(c => (
                    <DropdownMenuItem key={c.code} onClick={() => setCurrencyCode(c.code)} className={cn(c.code === currency.code && 'bg-primary/10')}>
                      <span className="w-6">{c.symbol}</span>
                      <span>{c.code} — {c.name}</span>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuSubContent>
              </DropdownMenuSub>
              <DropdownMenuItem className="gap-2 justify-between" onSelect={e => e.preventDefault()} onClick={toggleTheme}>
                <div className="flex items-center gap-2">
                  {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                  <span>Dark Mode</span>
                </div>
                <Switch checked={theme === 'dark'} />
              </DropdownMenuItem>
              <DropdownMenuItem className="gap-2" onClick={() => navigate('/founder')}>
                <Heart className="w-4 h-4" />
                <span>Founder</span>
              </DropdownMenuItem>
              <DropdownMenuItem className="gap-2 text-destructive" onClick={signOut}>
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <main className="flex-1 p-4 pb-24 max-w-4xl mx-auto w-full">
        {children}
      </main>

      {/* iPhone-style bubble navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-30">
        <div className="bg-card/80 backdrop-blur-xl border-t border-border/50">
          <div className="flex justify-around max-w-lg mx-auto py-1">
            {tabs.map(({ path, label, icon: Icon, bigger }) => {
              const active = location.pathname === path;
              return (
                <button
                  key={path}
                  onClick={() => navigate(path)}
                  className={cn(
                    'flex flex-col items-center gap-0.5 py-2 px-3 text-xs transition-all duration-300 ease-out relative',
                    active ? 'text-primary scale-110' : 'text-muted-foreground hover:text-foreground active:scale-95'
                  )}
                >
                  {active && (
                    <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-8 h-1 bg-primary rounded-full" />
                  )}
                  <Icon className={cn('transition-all duration-300', bigger ? 'w-6 h-6' : 'w-5 h-5')} />
                  <span className="font-medium">{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>
    </div>
  );
};

export default AppLayout;
