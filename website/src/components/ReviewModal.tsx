import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { submitReview } from '../api';
import type { ReviewRole } from '../types';
import { StarRating } from './StarRating';

interface ReviewModalProps {
  open: boolean;
  onClose: () => void;
  onSubmitted: () => void;
}

const ROLES: ReviewRole[] = ['Citizen', 'Volunteer', 'NGO', 'Other'];

export function ReviewModal({ open, onClose, onSubmitted }: ReviewModalProps) {
  const [name, setName] = useState('');
  const [role, setRole] = useState<ReviewRole>('Citizen');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (name.trim().length < 2) {
      setError('Please enter your name (at least 2 characters).');
      return;
    }
    if (comment.trim().length < 10) {
      setError('Please write at least 10 characters about your experience.');
      return;
    }

    setSubmitting(true);
    try {
      await submitReview({
        name: name.trim(),
        role,
        rating,
        comment: comment.trim(),
      });
      setName('');
      setRole('Citizen');
      setRating(5);
      setComment('');
      onSubmitted();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit your review. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-lg rounded-3xl bg-surface p-6 shadow-2xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="font-display text-2xl font-semibold text-ink">Share your experience</h3>
            <p className="mt-1 text-sm text-muted">
              Your review is saved directly to the Pashu Raksha community feed.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-muted transition hover:bg-canvas hover:text-ink"
            aria-label="Close review form"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-ink">Your rating</label>
            <div className="mt-2">
              <StarRating value={rating} size={28} interactive onChange={setRating} />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="review-name" className="block text-sm font-medium text-ink">
                Name
              </label>
              <input
                id="review-name"
                type="text"
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Aarav Sharma"
                className="mt-1.5 w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/60 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              />
            </div>

            <div>
              <label htmlFor="review-role" className="block text-sm font-medium text-ink">
                Role
              </label>
              <select
                id="review-role"
                value={role}
                onChange={(e) => setRole(e.target.value as ReviewRole)}
                className="mt-1.5 w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              >
                {ROLES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="review-comment" className="block text-sm font-medium text-ink">
              Review
            </label>
            <textarea
              id="review-comment"
              rows={4}
              maxLength={1000}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Tell others how Pashu Raksha helped you or your rescue team..."
              className="mt-1.5 w-full resize-none rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/60 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            />
            <p className="mt-1 text-right text-xs text-muted">{comment.length}/1000</p>
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-line px-5 py-2.5 text-sm font-medium text-muted transition hover:bg-canvas hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-full bg-brand px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-dark disabled:opacity-60"
            >
              {submitting ? 'Submitting...' : 'Post Review'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
