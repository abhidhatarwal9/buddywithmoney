import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { recordAction } from '@/lib/actionHistory';

export interface NetWorthItem {
  id: string;
  user_id: string;
  kind: 'asset' | 'liability';
  source: 'app' | 'manual';
  item_key: string | null;
  label: string;
  amount: number;
  included: boolean;
  created_at: string;
}

export function useNetWorthItems() {
  const { user } = useAuth();
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ['net_worth_items', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('net_worth_items' as any)
        .select('*')
        .order('created_at', { ascending: true });
      if (error) throw error;
      return (data as unknown) as NetWorthItem[];
    },
    enabled: !!user,
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: ['net_worth_items'] });

  const upsertAppItem = useMutation({
    mutationFn: async (row: { item_key: string; label: string; kind: 'asset' | 'liability'; included: boolean }) => {
      const { data: existing } = await supabase
        .from('net_worth_items' as any)
        .select('id')
        .eq('item_key', row.item_key)
        .eq('source', 'app')
        .maybeSingle();
      if (existing) {
        await supabase.from('net_worth_items' as any).update({ included: row.included }).eq('id', (existing as any).id);
      } else {
        await supabase.from('net_worth_items' as any).insert({
          user_id: user!.id, source: 'app', item_key: row.item_key,
          label: row.label, kind: row.kind, amount: 0, included: row.included,
        } as any);
      }
    },
    onSuccess: invalidate,
  });

  const addManual = useMutation({
    mutationFn: async (row: { label: string; kind: 'asset' | 'liability'; amount: number }) => {
      const { data: ins, error } = await supabase.from('net_worth_items' as any).insert({
        user_id: user!.id, source: 'manual', item_key: null,
        label: row.label, kind: row.kind, amount: row.amount, included: true,
      } as any).select().single();
      if (error) throw error;
      recordAction(`Added net worth item · ${row.label}`,
        { kind: 'insert', table: 'net_worth_items', row: ins },
        { kind: 'delete', table: 'net_worth_items', row: { id: (ins as any).id } });
    },
    onSuccess: invalidate,
  });

  const update = useMutation({
    mutationFn: async (row: Partial<NetWorthItem> & { id: string }) => {
      const { id, ...rest } = row;
      const prev = query.data?.find(r => r.id === id);
      const { error } = await supabase.from('net_worth_items' as any).update(rest as any).eq('id', id);
      if (error) throw error;
      if (prev) recordAction(`Edited net worth item · ${prev.label}`,
        { kind: 'update', table: 'net_worth_items', id, set: rest as any, prev },
        { kind: 'update', table: 'net_worth_items', id, set: prev, prev: rest as any });
    },
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const prev = query.data?.find(r => r.id === id);
      const { error } = await supabase.from('net_worth_items' as any).delete().eq('id', id);
      if (error) throw error;
      if (prev) recordAction(`Deleted net worth item · ${prev.label}`,
        { kind: 'delete', table: 'net_worth_items', row: prev },
        { kind: 'insert', table: 'net_worth_items', row: prev });
    },
    onSuccess: invalidate,
  });

  return { ...query, upsertAppItem, addManual, update, remove };
}
