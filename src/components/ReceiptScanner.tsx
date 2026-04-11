import { useState, useRef } from 'react';
import { Camera, Upload, Loader2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import type { SalaryBudget } from '@/hooks/useBudgetData';

const PAYMENT_METHODS = ['Cash', 'UPI', 'Card', 'Bank Transfer'];

interface ExtractedData {
  merchant_name: string;
  date?: string;
  total_amount: number;
  discount_amount?: number;
  tax_amount?: number;
  payment_method?: string;
  category?: string;
  line_items?: { name: string; quantity?: number; price: number }[];
}

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  categories: SalaryBudget[];
  onSave: (data: {
    category_id: string | null;
    category_name: string;
    date: string;
    amount: number;
    payment_method: string;
    notes: string | null;
    receipt_image_url: string | null;
  }) => void;
}

export default function ReceiptScanner({ open, onOpenChange, categories, onSave }: Props) {
  const { user } = useAuth();
  const fileRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<'pick' | 'scanning' | 'confirm'>('pick');
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [extracted, setExtracted] = useState<ExtractedData | null>(null);
  const [form, setForm] = useState({
    category_id: '', category_name: '', date: '', amount: '', discount: '0',
    payment_method: 'Cash', notes: '',
  });

  const reset = () => {
    setStep('pick'); setImagePreview(null); setImageFile(null); setExtracted(null);
    setForm({ category_id: '', category_name: '', date: '', amount: '', discount: '0', payment_method: 'Cash', notes: '' });
  };

  const handleFile = async (file: File) => {
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = () => setImagePreview(reader.result as string);
    reader.readAsDataURL(file);
    setStep('scanning');

    try {
      const base64 = await fileToBase64(file);
      const { data, error } = await supabase.functions.invoke('scan-receipt', {
        body: { imageBase64: base64, mimeType: file.type },
      });
      if (error) throw error;
      setExtracted(data);

      const matchedCat = categories.find(c => c.source.toLowerCase() === (data.category || '').toLowerCase());
      setForm({
        category_id: matchedCat?.id || '',
        category_name: matchedCat?.source || data.category || '',
        date: data.date || new Date().toISOString().split('T')[0],
        amount: String(data.total_amount || 0),
        discount: String(data.discount_amount || 0),
        payment_method: PAYMENT_METHODS.includes(data.payment_method) ? data.payment_method : 'Cash',
        notes: data.merchant_name || '',
      });
      setStep('confirm');
    } catch (err: any) {
      toast.error(err.message || 'Failed to scan receipt');
      setStep('pick');
    }
  };

  const fileToBase64 = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        resolve(result.split(',')[1]);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

  const handleConfirm = async () => {
    let receiptUrl: string | null = null;
    if (imageFile && user) {
      const path = `${user.id}/${Date.now()}_${imageFile.name}`;
      const { error } = await supabase.storage.from('receipts').upload(path, imageFile);
      if (!error) {
        const { data: urlData } = supabase.storage.from('receipts').getPublicUrl(path);
        receiptUrl = urlData.publicUrl;
      }
    }

    const finalAmount = Number(form.amount) - Number(form.discount || 0);
    onSave({
      category_id: form.category_id || null,
      category_name: form.category_name,
      date: form.date,
      amount: finalAmount,
      payment_method: form.payment_method,
      notes: form.notes || null,
      receipt_image_url: receiptUrl,
    });
    onOpenChange(false);
    reset();
    toast.success('Transaction added from receipt!');
  };

  const handleCategoryChange = (catId: string) => {
    const cat = categories.find(c => c.id === catId);
    setForm(f => ({ ...f, category_id: catId, category_name: cat?.source || '' }));
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) reset(); }}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>📷 Scan Receipt</DialogTitle></DialogHeader>

        {step === 'pick' && (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">Choose how to capture your receipt:</p>
            <div className="grid grid-cols-2 gap-3">
              <Button variant="outline" className="h-24 flex-col gap-2" onClick={() => cameraRef.current?.click()}>
                <Camera className="w-6 h-6 text-primary" />
                <span className="text-xs">Take Photo</span>
              </Button>
              <Button variant="outline" className="h-24 flex-col gap-2" onClick={() => fileRef.current?.click()}>
                <Upload className="w-6 h-6 text-primary" />
                <span className="text-xs">Upload Image</span>
              </Button>
            </div>
            <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden"
              onChange={e => e.target.files?.[0] && handleFile(e.target.files[0])} />
            <input ref={fileRef} type="file" accept="image/*" className="hidden"
              onChange={e => e.target.files?.[0] && handleFile(e.target.files[0])} />
          </div>
        )}

        {step === 'scanning' && (
          <div className="flex flex-col items-center gap-4 py-8">
            {imagePreview && <img src={imagePreview} alt="Receipt" className="w-40 h-auto rounded-lg border" />}
            <div className="flex items-center gap-2">
              <Loader2 className="w-5 h-5 animate-spin text-primary" />
              <span className="text-sm text-muted-foreground">AI is scanning your receipt...</span>
            </div>
          </div>
        )}

        {step === 'confirm' && (
          <form onSubmit={e => { e.preventDefault(); handleConfirm(); }} className="space-y-3">
            {imagePreview && (
              <div className="flex justify-center">
                <img src={imagePreview} alt="Receipt" className="w-24 h-auto rounded-lg border" />
              </div>
            )}
            {extracted?.line_items && extracted.line_items.length > 0 && (
              <div className="bg-muted/50 rounded-lg p-2 text-xs space-y-1 max-h-28 overflow-y-auto">
                <p className="font-semibold text-foreground">Items:</p>
                {extracted.line_items.map((item, i) => (
                  <p key={i} className="text-muted-foreground">{item.name} — ₹{item.price}</p>
                ))}
              </div>
            )}
            <div>
              <label className="text-sm font-medium text-foreground">Category</label>
              <Select value={form.category_id} onValueChange={handleCategoryChange}>
                <SelectTrigger><SelectValue placeholder={form.category_name || "Select category"} /></SelectTrigger>
                <SelectContent>{categories.map(c => <SelectItem key={c.id} value={c.id}>{c.source}</SelectItem>)}</SelectContent>
              </Select>
              {extracted?.category && (
                <p className="text-xs text-primary mt-1">AI suggests: "{extracted.category}"</p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-sm font-medium text-foreground">Date</label>
                <Input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} required />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground">Amount (₹)</label>
                <Input type="number" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} required min="0" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-sm font-medium text-foreground">Discount (₹)</label>
                <Input type="number" value={form.discount} onChange={e => setForm(f => ({ ...f, discount: e.target.value }))} min="0" />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground">Payment</label>
                <Select value={form.payment_method} onValueChange={v => setForm(f => ({ ...f, payment_method: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{PAYMENT_METHODS.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">Notes</label>
              <Input value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
            </div>
            <p className="text-xs text-muted-foreground">
              Final: ₹{(Number(form.amount) - Number(form.discount || 0)).toLocaleString('en-IN')}
            </p>
            <Button type="submit" className="w-full">Confirm & Save</Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
