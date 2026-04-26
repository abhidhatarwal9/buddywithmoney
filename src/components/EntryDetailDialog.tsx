import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Save, Trash2, Plus, X, Pencil } from 'lucide-react';
import { useCurrency } from '@/contexts/CurrencyContext';
import type { PersonOwed } from '@/hooks/useBudgetData';

export type EntryKind = 'budget' | 'incoming' | 'outgoing';

export interface EntryDetailValue {
  id?: string;
  name: string;
  amount: number;
  isFromOthers?: boolean;
  people?: PersonOwed[];
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  kind: EntryKind;
  value: EntryDetailValue | null;
  onSave: (next: EntryDetailValue) => void;
  onDelete?: () => void;
}

const GRADIENT: Record<EntryKind, string> = {
  budget: 'from-blue-500/10 via-card to-indigo-500/10',
  incoming: 'from-emerald-500/10 via-card to-teal-500/10',
  outgoing: 'from-rose-500/10 via-card to-orange-500/10',
};

const TITLE_GRAD: Record<EntryKind, string> = {
  budget: 'from-blue-500 to-indigo-400',
  incoming: 'from-emerald-500 to-teal-400',
  outgoing: 'from-rose-500 to-orange-400',
};

const NAME_LABEL: Record<EntryKind, string> = {
  budget: 'Category Name',
  incoming: 'Source Name',
  outgoing: 'Category Name',
};

const AMOUNT_LABEL: Record<EntryKind, string> = {
  budget: 'Planned Amount',
  incoming: 'Amount',
  outgoing: 'Amount',
};

export default function EntryDetailDialog({ open, onOpenChange, kind, value, onSave, onDelete }: Props) {
  const { formatAmount, currency } = useCurrency();
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [people, setPeople] = useState<PersonOwed[]>([]);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (value) {
      setName(value.name);
      setAmount(String(value.amount));
      setPeople(value.people || []);
      setEditing(!value.id); // editing from the start when adding
    }
  }, [value, open]);

  if (!value) return null;
  const isNew = !value.id;
  const isFromOthers = !!value.isFromOthers;

  const peopleTotal = people.reduce((s, p) => s + Number(p.amount || 0), 0);
  const effectiveAmount = isFromOthers ? peopleTotal : Number(amount || 0);

  const handlePersonChange = (id: string, field: 'name' | 'amount', val: string) => {
    setPeople(ps => ps.map(p => p.id === id ? { ...p, [field]: field === 'amount' ? Number(val) : val } : p));
  };
  const addPerson = () => {
    setPeople(ps => [...ps, { id: crypto.randomUUID(), name: '', amount: 0 }]);
  };
  const removePerson = (id: string) => setPeople(ps => ps.filter(p => p.id !== id));

  const handleSave = () => {
    onSave({
      id: value.id,
      name: name.trim() || value.name,
      amount: effectiveAmount,
      isFromOthers,
      people: isFromOthers ? people : undefined,
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={`max-w-md rounded-2xl border-0 shadow-2xl backdrop-blur-xl bg-gradient-to-br ${GRADIENT[kind]}`}>
        <DialogHeader>
          <DialogTitle className={`text-lg font-bold bg-gradient-to-r ${TITLE_GRAD[kind]} bg-clip-text text-transparent`}>
            {isNew ? `Add ${kind === 'budget' ? 'Category' : kind === 'incoming' ? 'Source' : 'Category'}` : name}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          {/* Read-only summary if not editing */}
          {!editing && !isNew && !isFromOthers && (
            <div className="rounded-xl bg-background/60 backdrop-blur-sm p-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">{NAME_LABEL[kind]}</span>
                <span className="font-medium text-foreground">{value.name}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">{AMOUNT_LABEL[kind]}</span>
                <span className="font-bold text-foreground">{formatAmount(value.amount)}</span>
              </div>
            </div>
          )}

          {/* Editable name + amount */}
          {(editing || isNew) && !isFromOthers && (
            <>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">{NAME_LABEL[kind]}</label>
                <Input value={name} onChange={e => setName(e.target.value)} className="h-10 rounded-xl bg-background/80" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">{AMOUNT_LABEL[kind]} ({currency.symbol})</label>
                <Input type="number" step="0.001" value={amount} onChange={e => setAmount(e.target.value)} className="h-10 rounded-xl bg-background/80" />
                {!isNew && <p className="text-[10px] text-muted-foreground">Current: {formatAmount(value.amount)}</p>}
              </div>
            </>
          )}

          {/* From Others — people list */}
          {isFromOthers && (
            <div className="space-y-2">
              {(editing || isNew) && (
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">{NAME_LABEL[kind]}</label>
                  <Input value={name} onChange={e => setName(e.target.value)} className="h-10 rounded-xl bg-background/80" />
                </div>
              )}
              <div className="rounded-xl bg-background/60 backdrop-blur-sm p-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-foreground">People who owe you</span>
                  <Button type="button" size="sm" variant="ghost" className="h-7 gap-1 text-xs" onClick={addPerson}>
                    <Plus className="w-3 h-3" /> Add
                  </Button>
                </div>
                {people.length === 0 && <p className="text-xs text-muted-foreground text-center py-2">No entries yet.</p>}
                <div className="space-y-2 max-h-56 overflow-y-auto">
                  {people.map(p => (
                    <div key={p.id} className="flex gap-2 items-center">
                      <Input
                        placeholder="Name"
                        value={p.name}
                        onChange={e => handlePersonChange(p.id, 'name', e.target.value)}
                        className="h-8 text-xs flex-1 rounded-lg bg-background/80"
                      />
                      <Input
                        type="number"
                        step="0.001"
                        placeholder="Amount"
                        value={p.amount || ''}
                        onChange={e => handlePersonChange(p.id, 'amount', e.target.value)}
                        className="h-8 text-xs w-24 text-right rounded-lg bg-background/80"
                      />
                      <button type="button" onClick={() => removePerson(p.id)} className="text-muted-foreground hover:text-destructive transition-all active:scale-90">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="flex justify-between mt-3 pt-2 border-t border-border/50 text-sm font-semibold">
                  <span className="text-foreground">Total</span>
                  <span className="text-emerald-600">{formatAmount(peopleTotal)}</span>
                </div>
              </div>
            </div>
          )}

          {/* Action buttons */}
          <div className="flex gap-2 pt-1">
            {!editing && !isNew ? (
              <>
                <Button onClick={() => setEditing(true)} className="flex-1 rounded-xl gap-2 transition-all duration-300 active:scale-95">
                  <Pencil className="w-4 h-4" /> Edit
                </Button>
                {onDelete && (
                  <Button
                    variant="destructive"
                    onClick={() => { onDelete(); onOpenChange(false); }}
                    className="rounded-xl gap-2 transition-all duration-300 active:scale-95"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                )}
              </>
            ) : (
              <>
                <Button onClick={handleSave} className="flex-1 rounded-xl gap-2 transition-all duration-300 active:scale-95">
                  <Save className="w-4 h-4" /> Save
                </Button>
                <Button variant="outline" onClick={() => isNew ? onOpenChange(false) : setEditing(false)} className="rounded-xl transition-all duration-300 active:scale-95">
                  <X className="w-4 h-4" />
                </Button>
              </>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
