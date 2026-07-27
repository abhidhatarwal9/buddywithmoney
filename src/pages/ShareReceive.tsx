import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import DetailPageShell from '@/components/DetailPageShell';
import { Card, CardContent } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Sparkles, Inbox } from 'lucide-react';
import { toast } from 'sonner';

export default function ShareReceive() {
  const [params] = useSearchParams();
  const nav = useNavigate();
  const { user } = useAuth();
  const initial = [params.get('title'), params.get('text'), params.get('url')].filter(Boolean).join('\n');
  const [text, setText] = useState(initial);
  const [busy, setBusy] = useState(false);
  const autoRan = useRef(false);

  const save = async () => {
    if (!user) return nav('/auth');
    if (!text.trim()) return toast.error('Nothing to save');
    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke('parse-share', { body: { text } });
      if (error) throw error;
      const p: any = data || {};
      const { error: insErr } = await supabase.from('transactions').insert({
        user_id: user.id,
        category_name: p.category || 'Other',
        amount: Number(p.amount) || 0,
        date: p.date || new Date().toISOString().slice(0, 10),
        payment_method: p.payment_method || null,
        notes: p.notes || text.slice(0, 200),
        is_unsettled: true,
        raw_share_text: text,
      });
      if (insErr) throw insErr;
      toast.success('Added to Unsettled Inbox');
      nav('/transactions/inbox', { replace: true });
    } catch (e: any) {
      toast.error(e.message || 'Failed to parse');
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (!autoRan.current && initial.trim().length > 0 && user) {
      autoRan.current = true;
      save();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  return (
    <DetailPageShell title="Share to Buddy" closeTo="/transactions">
      <Card className="border-0 shadow-md rounded-3xl">
        <CardContent className="p-4 space-y-3">
          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-violet-500" />
            AI will parse this into an unsettled transaction. Tag it later from the Inbox.
          </p>
          <Textarea value={text} onChange={e => setText(e.target.value)} rows={8} placeholder="Paste bank SMS, UPI notification, or any receipt text…" className="rounded-2xl text-sm" />
          <div className="grid grid-cols-2 gap-2">
            <Button onClick={save} disabled={busy} className="h-11 rounded-2xl gap-1.5 bg-gradient-to-br from-violet-500 to-purple-600 text-white">
              <Sparkles className="w-4 h-4" /> {busy ? 'Parsing…' : 'Save to Inbox'}
            </Button>
            <Button variant="outline" onClick={() => nav('/transactions/inbox')} className="h-11 rounded-2xl gap-1.5">
              <Inbox className="w-4 h-4" /> Open Inbox
            </Button>
          </div>
        </CardContent>
      </Card>
    </DetailPageShell>
  );
}
