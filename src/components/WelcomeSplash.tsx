import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Wallet } from 'lucide-react';

const SESSION_KEY = 'bwm_welcome_shown';

export default function WelcomeSplash() {
  const { user } = useAuth();
  const [visible, setVisible] = useState(() => {
    try { return sessionStorage.getItem(SESSION_KEY) !== '1'; } catch { return true; }
  });
  const [name, setName] = useState<string>('');

  useEffect(() => {
    if (!visible || !user) return;
    (async () => {
      const { data } = await supabase.from('profiles').select('display_name, username').eq('user_id', user.id).maybeSingle();
      setName(data?.display_name || data?.username || (user.email?.split('@')[0] ?? ''));
    })();
    const t = setTimeout(() => {
      setVisible(false);
      try { sessionStorage.setItem(SESSION_KEY, '1'); } catch { /* ignore */ }
    }, 1800);
    return () => clearTimeout(t);
  }, [visible, user]);

  if (!visible || !user) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-gradient-to-br from-violet-600 via-indigo-600 to-blue-600 animate-fade-in">
      <div className="absolute inset-0 flex items-center justify-center opacity-10">
        <Wallet className="w-[70vw] h-[70vw] max-w-[420px] max-h-[420px] text-white" strokeWidth={1.2} />
      </div>
      <div className="relative text-center text-white px-6 animate-float-up">
        <p className="text-xs uppercase tracking-[0.3em] opacity-80 mb-2">Buddy with Money</p>
        <h1 className="text-3xl font-extrabold mb-2">Welcome Buddy</h1>
        {name && <p className="text-xl font-semibold opacity-90">{name}</p>}
      </div>
    </div>
  );
}
