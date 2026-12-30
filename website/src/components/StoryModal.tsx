import { Calendar, CheckCircle2, MapPin, X } from 'lucide-react';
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

export function StoryModal({ story, onClose }: StoryModalProps) {
  if (!story) return null;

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
          aria-label="Close story details"
        >
          <X size={20} />
        </button>

        <div className="aspect-[16/10] w-full overflow-hidden bg-line/40">
          <img
            src={story.image}
            alt={story.animalType ? `${story.animalType} rescue` : 'Rescued animal'}
            className="h-full w-full object-cover"
          />
        </div>

        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-dark">
              <CheckCircle2 size={14} />
              Resolved Rescue
            </span>
            {story.animalType && (
              <span className="rounded-full border border-line px-3 py-1 text-xs font-medium text-ink">
                {story.animalType}
              </span>
            )}
            {story.category && (
              <span className="rounded-full border border-line px-3 py-1 text-xs font-medium text-muted">
                {story.category}
              </span>
            )}
          </div>

          <h3 className="font-display mt-4 text-2xl font-semibold text-ink sm:text-3xl">
            {story.animalType ? `${story.animalType} Rescue Story` : 'Animal Rescue Story'}
          </h3>

          <p className="mt-4 leading-relaxed text-muted">{story.description}</p>

          <div className="mt-6 grid gap-3 border-t border-line pt-5 sm:grid-cols-2">
            <div className="flex items-start gap-2.5 text-sm text-muted">
              <MapPin size={16} className="mt-0.5 shrink-0 text-brand" />
              <span>{story.locationText || 'Location recorded by rescue team'}</span>
            </div>
            <div className="flex items-start gap-2.5 text-sm text-muted">
              <Calendar size={16} className="mt-0.5 shrink-0 text-brand" />
              <span>Resolved on {formatDate(story.resolvedAt || story.updatedAt || story.createdAt)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
