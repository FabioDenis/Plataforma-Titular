import React from 'react';
import { Send, Undo2 } from 'lucide-react';

interface PublishedToggleProps {
  isPublished: boolean;
  onChange: (published: boolean) => void;
  /** Headline of the publication, for screen readers where several toggles are listed. */
  title?: string;
}

/** Sets or removes the published mark by hand: the app cannot know whether the user finished posting. */
export const PublishedToggle: React.FC<PublishedToggleProps> = ({ isPublished, onChange, title }) => {
  const label = isPublished ? 'Volver a “Lista”' : 'Marcar como publicada';
  return (
    <button
      type="button"
      onClick={() => onChange(!isPublished)}
      aria-label={title ? `${label}: ${title}` : undefined}
      className="flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-brand-navy/20 bg-white px-3 text-xs font-semibold text-brand-navy transition-colors hover:border-brand-primary hover:text-brand-ink"
    >
      {isPublished ? <Undo2 className="h-3.5 w-3.5" aria-hidden="true" /> : <Send className="h-3.5 w-3.5" aria-hidden="true" />}
      {label}
    </button>
  );
};
