import React from 'react';
import { Check, Send } from 'lucide-react';
import { PublicationStatus } from '../../utils/publications';

export const StatusChip: React.FC<{ status: PublicationStatus }> = ({ status }) =>
  status === 'published' ? (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-emerald-50 px-2 py-1 text-xs font-bold text-emerald-800">
      <Send className="h-3 w-3" aria-hidden="true" />
      Publicada
    </span>
  ) : (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-brand-primary-soft px-2 py-1 text-xs font-bold text-brand-navy">
      <Check className="h-3 w-3" aria-hidden="true" />
      Lista
    </span>
  );
