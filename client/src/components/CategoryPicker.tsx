import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, ChevronDown } from 'lucide-react';
import { useId, useState } from 'react';
import { toast } from 'sonner';
import { api } from '../api';
import { CATEGORY_IDS, CATEGORY_STYLE } from '../categories';
import type { Transaction } from '../data';
import { Button } from './ui/button';
import { Checkbox } from './ui/checkbox';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';

type Correction = { id: string; category: string; applyToSimilar: boolean };

export function useCorrection(onSaved?: (correction: Correction) => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: Correction) =>
      api<{ updated: number }>('PATCH', `/transactions/${id}`, body),
    onSuccess: ({ updated }, correction) => {
      onSaved?.(correction);
      toast.success(`Moved ${updated} ${updated === 1 ? 'transaction' : 'transactions'} to ${CATEGORY_STYLE[correction.category].label}`);
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: ['transactions'] }),
        queryClient.invalidateQueries({ queryKey: ['summary'] }),
      ]);
    },
    onError: (error) => toast.error(error.message),
  });
}

export const choicesFor = (type: Transaction['type']) =>
  CATEGORY_IDS.filter((id) => id !== 'other' && (type === 'CREDIT' || id !== 'income'));

export function CategoryPicker({ tx }: { tx: Transaction }) {
  const [open, setOpen] = useState(false);
  const [always, setAlways] = useState(false);
  const id = useId();
  const correction = useCorrection();
  const { label, colour } = CATEGORY_STYLE[tx.category];
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        aria-label={`Category: ${label}. Change it for ${tx.narration}`}
        className="inline-flex items-center gap-1.5 rounded-full py-1 pr-2 pl-2.5 text-xs font-semibold hover:brightness-110"
        style={{ color: colour, background: `color-mix(in srgb, ${colour} 14%, transparent)` }}
      >
        {label}
        {tx.category === 'other' ? <span className="text-brand underline">Fix</span> : <ChevronDown size={12} aria-hidden />}
      </PopoverTrigger>
      <PopoverContent align="start" collisionPadding={12} className="w-84 rounded-xl p-3">
        <p className="px-1 pb-2 text-xs text-mute">Move to</p>
        <div className="grid grid-cols-2 gap-1">
          {choicesFor(tx.type).map((category) => {
            const { label, icon: Icon, colour } = CATEGORY_STYLE[category];
            return (
              <Button
                key={category}
                variant="ghost"
                size="sm"
                disabled={correction.isPending}
                className="justify-start gap-2 px-2"
                onClick={() => correction.mutate({ id: tx.id, category, applyToSimilar: always }, { onSuccess: () => setOpen(false) })}
              >
                <Icon className="size-4" style={{ color: colour }} aria-hidden />
                {label}
                {category === tx.category && <Check className="ml-auto" aria-label="Current" />}
              </Button>
            );
          })}
        </div>
        {tx.canApplyToSimilar && (
          <div className="mt-2 flex items-center gap-2 border-t border-line px-1 pt-3 text-[13px] text-soft">
            <Checkbox id={id} checked={always} onCheckedChange={(checked) => setAlways(checked === true)} />
            <label htmlFor={id}>Always for this narration</label>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
