import { Star } from 'lucide-react';

interface StarRatingProps {
  value: number;
  size?: number;
  interactive?: boolean;
  onChange?: (rating: number) => void;
}

export function StarRating({ value, size = 16, interactive = false, onChange }: StarRatingProps) {
  return (
    <div className="inline-flex items-center gap-1" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= Math.round(value);
        if (interactive) {
          return (
            <button
              key={star}
              type="button"
              onClick={() => onChange?.(star)}
              className="rounded-md p-0.5 transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-brand/40"
              aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
            >
              <Star
                size={size}
                className={filled ? 'fill-amber-400 text-amber-400' : 'text-line'}
              />
            </button>
          );
        }
        return (
          <Star
            key={star}
            size={size}
            className={filled ? 'fill-amber-400 text-amber-400' : 'text-line'}
          />
        );
      })}
    </div>
  );
}
