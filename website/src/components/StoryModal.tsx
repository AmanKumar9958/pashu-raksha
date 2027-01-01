import { Calendar, CheckCircle2, Clock, MapPin, Truck, ArrowLeftRight, X } from 'lucide-react';
import type { RescueStory } from '../types';

interface StoryModalProps {
  story: RescueStory | null;
  onClose: () => void;
}

function formatDate(dateStr?: string): string {
  if (!dateStr) return 'Recently';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return 'Recently';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function parseDetails(raw?: string): { condition: string; notes: string } {
  const text = String(raw || '').trim();
  if (!text) return { condition: '', notes: '' };
  const idx = text.indexOf('. ');
  if (idx > 0) {
    return {
      condition: text.slice(0, idx).trim(),
      notes: text.slice(idx + 2).trim(),
    };
  }
  return { condition: text, notes: '' };
}

const STATUS_STYLES: Record<string, { label: string; className: string; icon: typeof Clock }> = {
  PENDING: {
    label: 'Pending',
    className: 'bg-amber-50 text-amber-700 border-amber-200',
    icon: Clock,
  },
  'IN PROGRESS': {
    label: 'In Progress',
    className: 'bg-sky-50 text-sky-700 border-sky-200',
    icon: Truck,
  },
  RESOLVED: {
    label: 'Resolved',
    className: 'bg-brand-soft text-brand-dark border-brand/20',
    icon: CheckCircle2,
  },
  TRANSFERRED: {
    label: 'Transferred',
    className: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    icon: ArrowLeftRight,
  },
};

export function StoryModal({ story, onClose }: StoryModalProps) {
  if (!story) return null;

  const statusKey = String(story.status || 'PENDING').toUpperCase();
  const statusMeta = STATUS_STYLES[statusKey] || STATUS_STYLES.PENDING;
  const StatusIcon = statusMeta.icon;
  const parsed = parseDetails(story.description);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-surface shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-surface/90 text-ink shadow-sm transition hover:bg-surface"
          aria-label="Close case details"
        >
          <X size={20} />
        </button>

        <div className="aspect-[16/10] w-full overflow-hidden bg-line/40">
          <img
            src={story.image}
            alt={story.animalType ? `${story.animalType} case` : 'Animal rescue case'}
            className="h-full w-full object-cover"
          />
        </div>

        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${statusMeta.className}`}
            >
              <StatusIcon size={14} />
              {statusMeta.label}
            </span>
            {story.animalType && (
              <span className="rounded-full border border-line px-3 py-1 text-xs font-medium text-ink">
                {story.animalType}
              </span>
            )}
            {story.category && (
              <span className="rounded-full border border-line px-3 py-1 text-xs font-medium text-muted">
                {story.category} Case
              </span>
            )}
          </div>

          <h3 className="font-display mt-4 text-2xl font-semibold text-ink sm:text-3xl">
            {story.animalType ? `${story.animalType} Rescue Case` : 'Animal Rescue Case'}
          </h3>

          <div className="mt-4 space-y-3">
            <div className="rounded-2xl border border-line bg-canvas px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">Condition</p>
              <p className="mt-1 text-sm font-medium text-ink">{parsed.condition || 'Not specified'}</p>
            </div>
            {parsed.notes && (
              <p className="text-sm leading-relaxed text-muted">{parsed.notes}</p>
            )}
          </div>

          <div className="mt-6 grid gap-3 border-t border-line pt-5 sm:grid-cols-2">
            <div className="flex items-start gap-2.5 text-sm text-muted">
              <MapPin size={16} className="mt-0.5 shrink-0 text-brand" />
              <span>{story.locationText || 'Location recorded by rescue team'}</span>
            </div>
            <div className="flex items-start gap-2.5 text-sm text-muted">
              <Calendar size={16} className="mt-0.5 shrink-0 text-brand" />
              <span>
                {statusKey === 'RESOLVED'
                  ? `Resolved on ${formatDate(story.resolvedAt || story.updatedAt || story.createdAt)}`
                  : `Posted on ${formatDate(story.createdAt)}`}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
