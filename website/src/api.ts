import type { PublicStats, RescueStory, ReviewItem, ReviewRole, ReviewsResponse } from './types';

const rawApiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').trim();
export const API_URL = rawApiUrl.replace(/\/+$/, '');

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok || payload?.success === false) {
    throw new Error(payload?.message || `Request failed (${res.status})`);
  }

  return payload.data as T;
}

export function fetchSuccessStories(limit = 24): Promise<{ savedThisMonth: number; stories: RescueStory[] }> {
  return requestJson(`/cases/success?limit=${limit}`);
}

export function fetchPublicCases(limit = 24, status?: string): Promise<RescueStory[]> {
  const query = new URLSearchParams({ limit: String(limit) });
  if (status && status !== 'ALL') {
    query.set('status', status);
  }
  return requestJson(`/cases/public?${query.toString()}`);
}

export function fetchPublicStats(): Promise<PublicStats> {
  return requestJson('/cases/stats');
}

export function fetchReviews(limit = 30, source?: string): Promise<ReviewsResponse> {
  const query = new URLSearchParams({ limit: String(limit) });
  if (source && source !== 'all') {
    query.set('source', source);
  }
  return requestJson(`/reviews?${query.toString()}`);
}

export function submitReview(input: {
  name: string;
  role: ReviewRole;
  rating: number;
  comment: string;
}): Promise<ReviewItem> {
  return requestJson('/reviews', {
    method: 'POST',
    body: JSON.stringify({
      ...input,
      source: 'website',
    }),
  });
}
