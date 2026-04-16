import { useAuth } from '@/contexts/AuthContext';
import { useCurrency, CURRENCIES } from '@/contexts/CurrencyContext';
import { useMonthYear } from '@/contexts/MonthYearContext';
import { useLocation, useNavigate } from 'react-router-dom';
import { Wallet, ArrowDownCircle, ArrowRightLeft, ArrowUpCircle, LogOut, User, Heart, Menu, FileSpreadsheet, Moon, Sun, PiggyBank, Globe, FileText, Award } from 'lucide-react';
import { cn } from '@/lib/utils';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSub, DropdownMenuSubTrigger, DropdownMenuSubContent } from '@/components/ui/dropdown-menu';
import { useSalaryBudget, useIncoming, useOutgoing, useTransactions, useActualByCategory } from '@/hooks/useBudgetData';
import { useSavings, useAllSavings } from '@/hooks/useSavings';
import { exportAllToExcel, exportAllToPDF } from '@/lib/exportToExcel';
import { Switch } from '@/components/ui/switch';
import { useTheme } from '@/hooks/useTheme';
import { useSwipeNavigation } from '@/hooks/useSwipeNavigation';
import { useState } from 'react';
import BadgesDialog, { type BadgeDef } from '@/components/BadgesDialog';

const tabs = [
  { path: '/budget', label: 'Budget', icon: Wallet },
  { path: '/savings', label: 'Save', icon: PiggyBank },
  { path: '/transactions', label: 'Txns', icon: ArrowRightLeft },
  { path: '/incoming', label: 'In', icon: ArrowDownCircle },
  { path: '/outgoing', label: 'Out', icon: ArrowUpCircle },
];

const BADGE_DEFINITIONS = [
  { id: 'good_budgeter', label: '🎯 Good Budgeter', desc: 'Spent within budget', detail: 'You kept your spending within your planned budget. Great discipline!', check: (ctx: any) => ctx.totalVariance >= 0 && ctx.totalPlanned > 0 },
  { id: 'great_saver', label: '💰 Great Saver', desc: 'Savings rate ≥ 20%', detail: 'Your savings rate is 20% or more of your total budget. Keep it up!', check: (ctx: any) => ctx.savingsRate >= 20 },
  { id: 'super_saver', label: '🌟 Super Saver', desc: 'Savings rate ≥ 30%', detail: 'Amazing! You save 30% or more. You\'re building serious wealth.', check: (ctx: any) => ctx.savingsRate >= 30 },
  { id: 'investor', label: '📈 Smart Investor', desc: 'Has investments', detail: 'You have active investments. Your money is working for you!', check: (ctx: any) => ctx.totalSavings > 0 },
  { id: 'diversified', label: '🎨 Diversified', desc: '3+ investment types', detail: 'You invest across 3+ different asset types. Smart diversification!', check: (ctx: any) => ctx.savingsTypeCount >= 3 },
  { id: 'emergency_ready', label: '🛡️ Emergency Ready', desc: 'Has emergency fund', detail: 'You have an emergency fund set up. You\'re prepared for the unexpected!', check: (ctx: any) => ctx.emergencyFund > 0 },
  { id: 'income_tracker', label: '📊 Income Tracker', desc: 'Tracks income sources', detail: 'You actively track your income sources. Knowledge is power!', check: (ctx: any) => ctx.totalIncoming > 0 },
  { id: 'frugal', label: '🧘 Frugal Master', desc: 'Spending < 70% of income', detail: 'You spend less than 70% of your income. Exceptional financial control!', check: (ctx: any) => ctx.totalIncoming > 0 && (ctx.totalActual / ctx.totalIncoming) < 0.7 },
];

const AppLayout = ({ children }: { children: React.ReactNode }) => {
  const { signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const { month, year } = useMonthYear();
  const budget = useSalaryBudget(month, year);
  const incoming = useIncoming(month, year);
  const outgoing = useOutgoing(month, year);
  const transactions = useTransactions(month, year);
  const savings = useSavings(month, year);
  const allSavings = useAllSavings();
  const actualMap = useActualByCategory(transactions.data);
  const { theme, toggleTheme } = useTheme();
  const { currency, setCurrencyCode } = useCurrency();
  const [badgesOpen, setBadgesOpen] = useState(false);

  useSwipeNavigation();

  const handleExport = (format: 'excel' | 'pdf') => {
    if (format === 'pdf') {
      exportAllToPDF(budget.data || [], incoming.data || [], outgoing.data || [], transactions.data || [], actualMap);
    } else {
      exportAllToExcel(budget.data || [], incoming.data || [], outgoing.data || [], transactions.data || [], actualMap);
    }
  };

  // Badge context
  const totalPlanned = budget.data?.reduce((s, r) => s + Number(r.planned), 0) || 0;
  const totalActual = Object.values(actualMap).reduce((s, v) => s + v, 0);
  const totalIncoming = incoming.data?.reduce((s, r) => s + Number(r.amount), 0) || 0;
  const totalSavingsVal = savings.data?.filter(s => s.type !== 'Emergency Fund').reduce((s, r) => s + Number(r.amount_invested), 0) || 0;
  const emergencyFund = allSavings.data?.filter(s => s.type === 'Emergency Fund').reduce((s, r) => s + Number(r.amount_invested), 0) || 0;
  const totalVariance = budget.data?.reduce((s, r) => s + (Number(r.planned) - (actualMap[r.source] || 0)), 0) || 0;
  const savingsRate = totalPlanned > 0 ? (totalSavingsVal / totalPlanned) * 100 : 0;
  const savingsTypeCount = new Set(savings.data?.filter(s => s.type !== 'Emergency Fund').map(s => s.type)).size;

  const badgeCtx = { totalVariance, totalPlanned, savingsRate, totalSavings: totalSavingsVal, savingsTypeCount, emergencyFund, totalIncoming, totalActual };
  const allBadges: BadgeDef[] = BADGE_DEFINITIONS.map(b => ({
    id: b.id, label: b.label, desc: b.desc, detail: b.detail, earned: b.check(badgeCtx),
  }));

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="bg-card/90 backdrop-blur-xl border-b border-border/50 px-4 py-3 flex items-center justify-between sticky top-0 z-30">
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
              <button className="text-muted-foreground hover:text-foreground transition-colors">
                <Menu className="w-5 h-5" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuItem className="gap-2" onClick={() => navigate('/profile')}>
                <User className="w-4 h-4" /><span className="text-sm font-medium">Profile</span>
              </DropdownMenuItem>
              <DropdownMenuItem className="gap-2" onClick={() => setBadgesOpen(true)}>
                <Award className="w-4 h-4" /><span className="text-sm font-medium">Badges</span>
              </DropdownMenuItem>
              <DropdownMenuSub>
                <DropdownMenuSubTrigger className="gap-2">
                  <Globe className="w-4 h-4" /><span>Currency ({currency.code})</span>
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent>
                  {CURRENCIES.map(c => (
                    <DropdownMenuItem key={c.code} onClick={() => setCurrencyCode(c.code)} className={cn(c.code === currency.code && 'bg-primary/10')}>
                      <span className="w-6">{c.symbol}</span><span>{c.code} — {c.name}</span>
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
                <Heart className="w-4 h-4" /><span>Founder</span>
              </DropdownMenuItem>
              <DropdownMenuItem className="gap-2 text-destructive" onClick={signOut}>
                <LogOut className="w-4 h-4" /><span>Logout</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <main className="flex-1 p-4 pb-24 max-w-4xl mx-auto w-full">
        {children}
      </main>

      {/* 5-button bubble navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-30">
        <div className="bg-card/80 backdrop-blur-xl border-t border-border/50">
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
    </div>
  );
};

export default AppLayout;
