import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { User, Save, Camera } from 'lucide-react';
import { toast } from 'sonner';

const ProfilePage = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    username: '',
    display_name: '',
    date_of_birth: '',
    phone: '',
    monthly_salary: '',
    avatar_url: '',
    salary_date: '',
  });

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const { data } = await supabase.from('profiles').select('*').eq('user_id', user.id).maybeSingle();
      if (data) {
        setForm({
          username: data.username || '',
          display_name: data.display_name || '',
          date_of_birth: data.date_of_birth || '',
          phone: data.phone || '',
          monthly_salary: String(data.monthly_salary || ''),
          avatar_url: data.avatar_url || '',
          salary_date: String((data as any).salary_date || ''),
        });
      }
      setLoading(false);
    };
    load();
  }, [user]);

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);

    if (form.username) {
      const { data: existing } = await supabase
        .from('profiles')
        .select('id')
        .eq('username', form.username)
        .neq('user_id', user.id)
        .maybeSingle();
      if (existing) {
        toast.error('Username already taken. Please choose another.');
        setSaving(false);
        return;
      }
    }

    const payload: any = {
      user_id: user.id,
      username: form.username || null,
      display_name: form.display_name || null,
      date_of_birth: form.date_of_birth || null,
      phone: form.phone || null,
      monthly_salary: Number(form.monthly_salary) || 0,
      avatar_url: form.avatar_url || null,
      salary_date: form.salary_date ? Number(form.salary_date) : null,
    };

    const { data: existingProfile } = await supabase.from('profiles').select('id').eq('user_id', user.id).maybeSingle();
    if (existingProfile) {
      await supabase.from('profiles').update(payload).eq('user_id', user.id);
    } else {
      await supabase.from('profiles').insert(payload);
    }
    setSaving(false);
    toast.success('Profile saved!');
  };

  const handleAvatarUpload = async (file: File) => {
    if (!user) return;
    const path = `${user.id}/avatar_${Date.now()}.${file.name.split('.').pop()}`;
    const { error } = await supabase.storage.from('receipts').upload(path, file);
    if (!error) {
      const { data } = supabase.storage.from('receipts').getPublicUrl(path);
      setForm(f => ({ ...f, avatar_url: data.publicUrl }));
    }
  };

  const age = form.date_of_birth ? Math.floor((Date.now() - new Date(form.date_of_birth).getTime()) / (365.25 * 24 * 60 * 60 * 1000)) : null;

  if (loading) return <div className="flex justify-center p-8"><div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" /></div>;

  return (
    <div className="space-y-4 max-w-md mx-auto">
      <h1 className="text-2xl font-bold bg-gradient-to-r from-primary to-blue-400 bg-clip-text text-transparent">Profile</h1>

      <Card className="border-0 shadow-sm bg-gradient-to-br from-card to-blue-50/30 dark:to-blue-950/10">
        <CardContent className="p-4 space-y-4">
          <div className="flex flex-col items-center gap-2">
            <div className="relative">
              {form.avatar_url ? (
                <img src={form.avatar_url} alt="Avatar" className="w-20 h-20 rounded-full object-cover border-2 border-primary/20" />
              ) : (
                <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center">
                  <User className="w-8 h-8 text-primary" />
                </div>
              )}
              <label className="absolute bottom-0 right-0 bg-primary text-primary-foreground rounded-full p-1.5 cursor-pointer hover:bg-primary/90 transition-colors">
                <Camera className="w-3 h-3" />
                <input type="file" accept="image/*" className="hidden" onChange={e => e.target.files?.[0] && handleAvatarUpload(e.target.files[0])} />
              </label>
            </div>
            <p className="text-xs text-muted-foreground">{user?.email}</p>
          </div>

          <div>
            <label className="text-sm font-medium text-foreground">Username</label>
            <Input value={form.username} onChange={e => setForm(f => ({ ...f, username: e.target.value.toLowerCase().replace(/[^a-z0-9._]/g, '') }))} placeholder="unique_username" />
            <p className="text-[10px] text-muted-foreground mt-0.5">Only lowercase letters, numbers, dots & underscores</p>
          </div>

          <div>
            <label className="text-sm font-medium text-foreground">Full Name</label>
            <Input value={form.display_name} onChange={e => setForm(f => ({ ...f, display_name: e.target.value }))} placeholder="Your name" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm font-medium text-foreground">Date of Birth</label>
              <Input type="date" value={form.date_of_birth} onChange={e => setForm(f => ({ ...f, date_of_birth: e.target.value }))} />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">Age</label>
              <Input value={age !== null ? `${age} years` : ''} readOnly className="bg-muted/50" />
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-foreground">Phone Number</label>
            <Input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="+91 98765 43210" />
          </div>

          <div>
            <label className="text-sm font-medium text-foreground">Monthly Salary</label>
            <Input type="number" value={form.monthly_salary} onChange={e => setForm(f => ({ ...f, monthly_salary: e.target.value }))} placeholder="0" />
          </div>

          <div>
            <label className="text-sm font-medium text-foreground">Salary Date (Day of Month)</label>
            <Input type="number" min="1" max="31" value={form.salary_date} onChange={e => setForm(f => ({ ...f, salary_date: e.target.value }))} placeholder="e.g. 1, 15, 25" />
            <p className="text-[10px] text-muted-foreground mt-0.5">This will be used as your budget cycle start date</p>
          </div>

          <Button onClick={handleSave} disabled={saving} className="w-full gap-2 bg-gradient-to-r from-primary to-blue-500 hover:from-primary/90 hover:to-blue-500/90 transition-all duration-300 active:scale-95">
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Profile'}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default ProfilePage;
