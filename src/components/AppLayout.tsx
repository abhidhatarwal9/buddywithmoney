import { useAuth } from '@/contexts/AuthContext';
import { useCurrency, CURRENCIES } from '@/contexts/CurrencyContext';
import { useMonthYear } from '@/contexts/MonthYearContext';
import { useLocation, useNavigate } from 'react-router-dom';
import { Wallet, ArrowDownCircle, ArrowRightLeft, ArrowUpCircle, LogOut, User, Heart, Menu, FileSpreadsheet, Moon, Sun, PiggyBank, Globe, FileText, Award, Trash2 } from 'lucide-react';
import ClearDataDialog from '@/components/ClearDataDialog';
import { cn } from '@/lib/utils';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSub, DropdownMenuSubTrigger, DropdownMenuSubContent } from '@/components/ui/dropdown-menu';
import { useSalaryBudget, useIncoming, useOutgoing, useTransactions, useActualByCategory } from '@/hooks/useBudgetData';
import { useSavings, useAllSavings } from '@/hooks/useSavings';
import { useBadges, SYSTEM_BADGES } from '@/hooks/useBadges';
import { exportAllToExcel, exportAllToPDF } from '@/lib/exportToExcel';
import { Switch } from '@/components/ui/switch';
import { useTheme } from '@/hooks/useTheme';
import { useSwipeNavigation } from '@/hooks/useSwipeNavigation';
import { useState, useEffect } from 'react';
import BadgesDialog, { type BadgeDef } from '@/components/BadgesDialog';

const tabs = [
  { path: '/budget', label: 'Budget', icon: Wallet },
  { path: '/savings', label: 'Save', icon: PiggyBank },
  { path: '/transactions', label: 'Txns', icon: ArrowRightLeft },
  { path: '/incoming', label: 'In', icon: ArrowDownCircle },
  { path: '/outgoing', label: 'Out', icon: ArrowUpCircle },
];

const SYSTEM_BADGE_CHECKS: Record<string, (ctx: any) => boolean> = {
  good_budgeter: ctx => ctx.totalVariance >= 0 && ctx.totalPlanned > 0,
  great_saver: ctx => ctx.savingsRate >= 20,
  super_saver: ctx => ctx.savingsRate >= 30,
  investor: ctx => ctx.totalSavings > 0,
  diversified: ctx => ctx.savingsTypeCount >= 3,
  emergency_ready: ctx => ctx.emergencyFund > 0,
  income_tracker: ctx => ctx.totalIncoming > 0,
  frugal: ctx => ctx.totalIncoming > 0 && (ctx.totalActual / ctx.totalIncoming) < 0.7,
};

const AppLayout = ({ children }: { children: React.ReactNode }) => {
  const { signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const { month, year, useCycle, salaryDate, cycleStart, cycleEnd } = useMonthYear();
  const budget = useSalaryBudget(month, year);
  const incoming = useIncoming(month, year);
  const outgoing = useOutgoing(month, year);
  const transactions = useTransactions(month, year, useCycle && salaryDate ? cycleStart : undefined, useCycle && salaryDate ? cycleEnd : undefined);
  const savings = useSavings(month, year);
  const allSavings = useAllSavings();
  const actualMap = useActualByCategory(transactions.data);
  const { theme, toggleTheme } = useTheme();
  const { currency, setCurrencyCode } = useCurrency();
  const [badgesOpen, setBadgesOpen] = useState(false);
  const [clearOpen, setClearOpen] = useState(false);
  const badgesHook = useBadges();

  useSwipeNavigation();

  const handleExport = (format: 'excel' | 'pdf') => {
    if (format === 'pdf') {
      exportAllToPDF(budget.data || [], incoming.data || [], outgoing.data || [], transactions.data || [], actualMap);
    } else {
      exportAllToExcel(budget.data || [], incoming.data || [], outgoing.data || [], transactions.data || [], actualMap);
    }
  };

  // Compute badge context
  const totalPlanned = budget.data?.reduce((s, r) => s + Number(r.planned), 0) || 0;
  const totalActual = Object.values(actualMap).reduce((s, v) => s + v, 0);
  const totalIncoming = incoming.data?.reduce((s, r) => s + Number(r.amount), 0) || 0;
  const totalSavingsVal = savings.data?.filter(s => s.type !== 'Emergency Fund').reduce((s, r) => s + Number(r.amount_invested), 0) || 0;
  const emergencyFund = allSavings.data?.filter(s => s.type === 'Emergency Fund').reduce((s, r) => s + Number(r.amount_invested), 0) || 0;
  const totalVariance = budget.data?.reduce((s, r) => s + (Number(r.planned) - (actualMap[r.source] || 0)), 0) || 0;
  const savingsRate = totalPlanned > 0 ? (totalSavingsVal / totalPlanned) * 100 : 0;
  const savingsTypeCount = new Set(savings.data?.filter(s => s.type !== 'Emergency Fund').map(s => s.type)).size;

  const badgeCtx = { totalVariance, totalPlanned, savingsRate, totalSavings: totalSavingsVal, savingsTypeCount, emergencyFund, totalIncoming, totalActual };

  // Auto-award system badges that the user qualifies for
  useEffect(() => {
    if (!badgesHook.data) return;
    const earnedCodes = new Set(badgesHook.data.map(b => b.code));
    SYSTEM_BADGES.forEach(def => {
      if (!earnedCodes.has(def.code) && SYSTEM_BADGE_CHECKS[def.code]?.(badgeCtx)) {
        badgesHook.award.mutate({ code: def.code, name: def.name, description: def.description, icon: def.icon, awarded_by: 'system' });
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [budget.data, savings.data, transactions.data, allSavings.data, badgesHook.data]);

  // Build merged badge list (system + AI-earned), with earned status and details
  const earnedRows = badgesHook.data || [];
  const earnedMap = new Map(earnedRows.map(b => [b.code, b]));
  const systemDefs: BadgeDef[] = SYSTEM_BADGES.map(def => {
    const row = earnedMap.get(def.code);
    return {
      id: def.code,
      label: `${def.icon} ${def.name}`,
      desc: def.description,
      detail: def.description,
      earned: !!row,
      icon: def.icon,
      name: def.name,
    };
  });
  const aiOnly: BadgeDef[] = earnedRows
    .filter(r => !SYSTEM_BADGES.some(s => s.code === r.code))
    .map(r => ({
      id: r.code,
      label: `${r.icon || '🏅'} ${r.name}`,
      desc: r.description || 'Awarded by Buddy AI',
      detail: r.description || 'Awarded by Buddy AI based on your financial behavior.',
      earned: true,
      icon: r.icon || '🏅',
      name: r.name,
    }));
  const allBadges = [...systemDefs, ...aiOnly];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header
        className="bg-card/90 backdrop-blur-xl border-b border-border/50 px-4 flex items-center justify-between sticky top-0 z-30"
        style={{ paddingTop: 'calc(env(safe-area-inset-top) + 0.75rem)', paddingBottom: '0.75rem' }}
      >
        <button onClick={() => navigate('/')} className="flex items-center gap-2 hover:opacity-80 transition-all duration-300 active:scale-95">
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
                <FileSpreadsheet className="w-4 h-4" /><span>Export to Excel</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleExport('pdf')} className="gap-2">
                <FileText className="w-4 h-4" /><span>Export to PDF</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="text-muted-foreground hover:text-foreground transition-all p-2 rounded-full hover:bg-muted/60 active:scale-90" aria-label="Menu">
                <Menu className="w-8 h-8" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" sideOffset={8} className="w-72 p-2 rounded-2xl shadow-2xl">
              <DropdownMenuItem className="gap-3 py-3 text-base rounded-xl cursor-pointer" onClick={() => navigate('/profile')}>
                <User className="w-5 h-5" /><span className="font-medium">Profile</span>
              </DropdownMenuItem>
              <DropdownMenuItem className="gap-3 py-3 text-base rounded-xl cursor-pointer" onClick={() => setBadgesOpen(true)}>
                <Award className="w-5 h-5" /><span className="font-medium">Badges</span>
              </DropdownMenuItem>
              <DropdownMenuSub>
                <DropdownMenuSubTrigger className="gap-3 py-3 text-base rounded-xl">
                  <Globe className="w-5 h-5" /><span className="font-medium">Currency ({currency.code})</span>
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent className="w-56 rounded-2xl">
                  {CURRENCIES.map(c => (
                    <DropdownMenuItem key={c.code} onClick={() => setCurrencyCode(c.code)} className={cn('py-2.5 text-sm rounded-lg', c.code === currency.code && 'bg-primary/10')}>
                      <span className="w-7 font-semibold">{c.symbol}</span><span>{c.code} — {c.name}</span>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuSubContent>
              </DropdownMenuSub>
              <DropdownMenuItem className="gap-3 py-3 text-base rounded-xl justify-between cursor-pointer" onSelect={e => e.preventDefault()} onClick={toggleTheme}>
                <div className="flex items-center gap-3">
                  {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                  <span className="font-medium">Dark Mode</span>
                </div>
                <Switch checked={theme === 'dark'} />
              </DropdownMenuItem>
              <DropdownMenuItem className="gap-3 py-3 text-base rounded-xl cursor-pointer" onClick={() => navigate('/founder')}>
                <Heart className="w-5 h-5" /><span className="font-medium">Founder</span>
              </DropdownMenuItem>
              <DropdownMenuItem className="gap-3 py-3 text-base rounded-xl cursor-pointer text-destructive" onClick={() => setClearOpen(true)}>
                <Trash2 className="w-5 h-5" /><span className="font-medium">Clear Data</span>
              </DropdownMenuItem>
              <DropdownMenuItem className="gap-3 py-3 text-base rounded-xl text-destructive cursor-pointer" onClick={signOut}>
                <LogOut className="w-5 h-5" /><span className="font-medium">Logout</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <main className="flex-1 p-4 pb-24 max-w-4xl mx-auto w-full">
        <div key={location.pathname} className="animate-float-up">
          {children}
        </div>
      </main>

      <nav className="fixed bottom-0 left-0 right-0 z-30">
        <div className="bg-card/80 backdrop-blur-xl border-t border-border/50" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
          <div className="flex justify-around items-center max-w-lg mx-auto py-1">
            {tabs.map(({ path, label, icon: Icon }) => {
              const active = location.pathname === path;
              return (
                <button
                  key={path}
                  onClick={() => navigate(path)}
                  className={cn(
                    'flex flex-col items-center justify-center gap-0.5 py-2 w-16 text-xs transition-all duration-300 ease-out relative',
                    active ? 'text-primary scale-110' : 'text-muted-foreground hover:text-foreground active:scale-95'
                  )}
                >
                  {active && (
                    <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-8 h-1 bg-primary rounded-full transition-all duration-300" />
                  )}
                  <Icon className="w-5 h-5 transition-all duration-300" />
                  <span className="font-medium">{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      <BadgesDialog open={badgesOpen} onOpenChange={setBadgesOpen} badges={allBadges} />
      <ClearDataDialog open={clearOpen} onOpenChange={setClearOpen} />
    </div>
  );
};

export default AppLayout;
