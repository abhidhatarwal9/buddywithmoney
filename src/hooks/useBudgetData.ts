import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface SalaryBudget {
  id: string;
  source: string;
  planned: number;
  sort_order: number;
  month: number;
  year: number;
}

export interface IncomingRow {
  id: string;
  source: string;
  amount: number;
  sort_order: number;
  month: number;
  year: number;
}

export interface OutgoingRow {
  id: string;
  category: string;
  amount: number;
  sort_order: number;
  month: number;
  year: number;
}

export interface Transaction {
  id: string;
  category_id: string | null;
  category_name: string;
  date: string;
  amount: number;
  payment_method: string;
  notes: string | null;
}

const DEFAULT_BUDGET_ROWS = ['PF', 'SIP', 'Rent', 'Light Bill'];
const DEFAULT_INCOMING_ROWS = ['Account Balance', 'Account Balance', 'Account Balance', 'From Parents'];

export function useSalaryBudget(month?: number, year?: number) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const m = month ?? new Date().getMonth() + 1;
  const y = year ?? new Date().getFullYear();

  const query = useQuery({
    queryKey: ['salary_budget', user?.id, m, y],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('salary_budget')
        .select('*')
        .eq('month', m)
        .eq('year', y)
        .order('sort_order');
      if (error) throw error;
      if (data.length === 0 && user) {
        const rows = DEFAULT_BUDGET_ROWS.map((source, i) => ({
          user_id: user.id, source, planned: 0, sort_order: i, month: m, year: y,
        }));
        const { data: inserted, error: insertError } = await supabase.from('salary_budget').insert(rows).select();
        if (insertError) throw insertError;
        return inserted as SalaryBudget[];
      }
      return data as SalaryBudget[];
    },
    enabled: !!user,
  });

  const upsert = useMutation({
    mutationFn: async (row: Partial<SalaryBudget> & { id?: string }) => {
      if (row.id) {
        const { error } = await supabase.from('salary_budget').update({ source: row.source, planned: row.planned }).eq('id', row.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('salary_budget').insert({ user_id: user!.id, source: row.source || 'New Category', planned: row.planned || 0, sort_order: (query.data?.length || 0), month: m, year: y });
        if (error) throw error;
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['salary_budget'] }),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('salary_budget').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['salary_budget'] }),
  });

  return { ...query, upsert, remove };
}

export function useIncoming(month?: number, year?: number) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const m = month ?? new Date().getMonth() + 1;
  const y = year ?? new Date().getFullYear();

  const query = useQuery({
    queryKey: ['incoming', user?.id, m, y],
    queryFn: async () => {
      const { data, error } = await supabase.from('incoming').select('*').eq('month', m).eq('year', y).order('sort_order');
      if (error) throw error;
      if (data.length === 0 && user) {
        const rows = DEFAULT_INCOMING_ROWS.map((source, i) => ({
          user_id: user.id, source, amount: 0, sort_order: i, month: m, year: y,
        }));
        const { data: inserted, error: insertError } = await supabase.from('incoming').insert(rows).select();
        if (insertError) throw insertError;
        return inserted as IncomingRow[];
      }
      return data as IncomingRow[];
    },
    enabled: !!user,
  });

  const upsert = useMutation({
    mutationFn: async (row: Partial<IncomingRow> & { id?: string }) => {
      if (row.id) {
        const { error } = await supabase.from('incoming').update({ source: row.source, amount: row.amount }).eq('id', row.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('incoming').insert({ user_id: user!.id, source: row.source || 'New Source', amount: row.amount || 0, sort_order: (query.data?.length || 0), month: m, year: y });
        if (error) throw error;
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['incoming'] }),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('incoming').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['incoming'] }),
  });

  return { ...query, upsert, remove };
}

export function useOutgoing(month?: number, year?: number) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const m = month ?? new Date().getMonth() + 1;
  const y = year ?? new Date().getFullYear();

  const query = useQuery({
    queryKey: ['outgoing', user?.id, m, y],
    queryFn: async () => {
      const { data, error } = await supabase.from('outgoing').select('*').eq('month', m).eq('year', y).order('sort_order');
      if (error) throw error;
      return data as OutgoingRow[];
    },
    enabled: !!user,
  });

  const upsert = useMutation({
    mutationFn: async (row: Partial<OutgoingRow> & { id?: string }) => {
      if (row.id) {
        const { error } = await supabase.from('outgoing').update({ category: row.category, amount: row.amount }).eq('id', row.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('outgoing').insert({ user_id: user!.id, category: row.category || 'New Category', amount: row.amount || 0, sort_order: (query.data?.length || 0), month: m, year: y });
        if (error) throw error;
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['outgoing'] }),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('outgoing').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['outgoing'] }),
  });

  return { ...query, upsert, remove };
}

export function useTransactions(month?: number, year?: number) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const m = month ?? new Date().getMonth() + 1;
  const y = year ?? new Date().getFullYear();

  const query = useQuery({
    queryKey: ['transactions', user?.id, m, y],
    queryFn: async () => {
      const startDate = `${y}-${String(m).padStart(2, '0')}-01`;
      const endDate = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`;
      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .gte('date', startDate)
        .lt('date', endDate)
        .order('date', { ascending: false });
      if (error) throw error;
      return data as Transaction[];
    },
    enabled: !!user,
  });

  const add = useMutation({
    mutationFn: async (row: Omit<Transaction, 'id'>) => {
      const { error } = await supabase.from('transactions').insert({ ...row, user_id: user!.id });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['transactions'] }),
  });

  const update = useMutation({
    mutationFn: async (row: Transaction) => {
      const { id, ...rest } = row;
      const { error } = await supabase.from('transactions').update(rest).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['transactions'] }),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('transactions').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['transactions'] }),
  });

  return { ...query, add, update, remove };
}

export function useActualByCategory(transactions: Transaction[] | undefined) {
  const map: Record<string, number> = {};
  if (transactions) {
    for (const t of transactions) {
      const key = t.category_name;
      map[key] = (map[key] || 0) + Number(t.amount);
    }
  }
  return map;
}

export function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
}
