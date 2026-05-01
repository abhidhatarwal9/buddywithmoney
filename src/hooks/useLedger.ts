import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface LedgerEntry {
  id: string;
  user_id: string;
  ledger_type: 'borrowed' | 'lended';
  person_name: string;
  amount: number;
  date: string;
  notes: string | null;
  is_settled: boolean;
  created_at: string;
}

export function useLedger(type: 'borrowed' | 'lended') {
  const { user } = useAuth();
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ['ledger', user?.id, type],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('ledger_entries' as any)
        .select('*')
        .eq('ledger_type', type)
        .order('date', { ascending: false });
      if (error) throw error;
      return (data as unknown) as LedgerEntry[];
    },
    enabled: !!user,
  });

  const add = useMutation({
    mutationFn: async (row: { person_name: string; amount: number; date: string; notes?: string | null }) => {
      const { error } = await supabase.from('ledger_entries' as any).insert({
        user_id: user!.id, ledger_type: type, person_name: row.person_name,
        amount: row.amount, date: row.date, notes: row.notes ?? null,
      } as any);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['ledger', user?.id, type] }),
  });

  const update = useMutation({
    mutationFn: async (row: Partial<LedgerEntry> & { id: string }) => {
      const { id, ...rest } = row;
      const { error } = await supabase.from('ledger_entries' as any).update(rest as any).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['ledger', user?.id, type] }),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('ledger_entries' as any).delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['ledger', user?.id, type] }),
  });

  const total = (query.data || []).reduce((s, e) => s + (e.is_settled ? 0 : Number(e.amount)), 0);

  return { ...query, add, update, remove, total };
}
