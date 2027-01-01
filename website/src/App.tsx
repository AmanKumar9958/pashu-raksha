import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Calendar,
  Camera,
  CheckCircle2,
  Clock,
  HeartHandshake,
  MapPin,
  MessageSquarePlus,
  PawPrint,
  RefreshCw,
  ShieldCheck,
  Star,
  Truck,
} from 'lucide-react';
import { fetchPublicCases, fetchPublicStats, fetchReviews, fetchSuccessStories } from './api';
import { PrivacyPolicy } from './components/PrivacyPolicy';
import { ReviewModal } from './components/ReviewModal';
import { StarRating } from './components/StarRating';
import { StoryModal } from './components/StoryModal';
import type { PublicStats, RescueStory, ReviewItem } from './types';

function formatDate(dateStr?: string): string {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

const SOURCE_LABELS: Record<ReviewItem['source'], string> = {
  in_app: 'In-App Review',
  website: 'Website',
  google_play: 'Google Play',
};

const CASE_STATUS_META: Record<string, { label: string; badge: string; dot: string; icon: typeof Clock }> = {
  PENDING: {
    label: 'Pending',
    badge: 'bg-amber-500/95 text-white',
    dot: 'bg-amber-400',
    icon: Clock,
  },
  'IN PROGRESS': {
    label: 'In Progress',
    badge: 'bg-sky-600/95 text-white',
    dot: 'bg-sky-500',
    icon: Truck,
  },
  RESOLVED: {
    label: 'Resolved',
    badge: 'bg-emerald-600/95 text-white',
    dot: 'bg-emerald-500',
    icon: CheckCircle2,
  },
  TRANSFERRED: {
    label: 'Transferred',
    badge: 'bg-indigo-600/95 text-white',
    dot: 'bg-indigo-500',
    icon: ArrowLeftRight,
  },
};

function parseCondition(raw?: string): string {
  const text = String(raw || '').trim();
  if (!text) return 'Condition reported';
  const idx = text.indexOf('. ');
  return idx > 0 ? text.slice(0, idx).trim() : text;
}

export default function App() {
  const [pathname, setPathname] = useState(() => window.location.pathname);

  useEffect(() => {
    const handlePopState = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((to: string) => {
    if (window.location.pathname !== to) {
      window.history.pushState({}, '', to);
    }
    setPathname(to);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const [stories, setStories] = useState<RescueStory[]>([]);
  const [reportedCases, setReportedCases] = useState<RescueStory[]>([]);
  const [savedThisMonth, setSavedThisMonth] = useState(0);
  const [stats, setStats] = useState<PublicStats | null>(null);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [averageRating, setAverageRating] = useState(0);
  const [totalReviews, setTotalReviews] = useState(0);

  const [animalFilter, setAnimalFilter] = useState('All');
  const [caseStatusFilter, setCaseStatusFilter] = useState('ALL');
  const [sourceFilter, setSourceFilter] = useState<'all' | ReviewItem['source']>('all');
  const [selectedStory, setSelectedStory] = useState<RescueStory | null>(null);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [storiesError, setStoriesError] = useState<string | null>(null);
  const [casesError, setCasesError] = useState<string | null>(null);
  const [reviewsError, setReviewsError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    setStoriesError(null);
    setCasesError(null);
    setReviewsError(null);

    const [storiesRes, casesRes, statsRes, reviewsRes] = await Promise.allSettled([
      fetchSuccessStories(24),
      fetchPublicCases(24, caseStatusFilter),
      fetchPublicStats(),
      fetchReviews(30, sourceFilter),
    ]);

    if (storiesRes.status === 'fulfilled') {
      setStories(storiesRes.value.stories || []);
      setSavedThisMonth(storiesRes.value.savedThisMonth || 0);
    } else {
      setStoriesError('Could not load rescue stories from the server right now.');
    }

    if (casesRes.status === 'fulfilled') {
      setReportedCases(casesRes.value || []);
    } else {
      setCasesError('Could not load reported cases from the server right now.');
    }

    if (statsRes.status === 'fulfilled') {
      setStats(statsRes.value);
    }

    if (reviewsRes.status === 'fulfilled') {
      setReviews(reviewsRes.value.reviews || []);
      setAverageRating(reviewsRes.value.averageRating || 0);
      setTotalReviews(reviewsRes.value.totalReviews || 0);
    } else {
      setReviewsError('Could not load community reviews right now.');
    }

    setLastUpdated(new Date());
    setLoading(false);
    setRefreshing(false);
  }, [sourceFilter, caseStatusFilter]);

  useEffect(() => {
    loadData();
    const interval = setInterval(() => {
      loadData(false);
    }, 30000);
    return () => clearInterval(interval);
  }, [loadData]);

  const animalOptions = useMemo(() => {
    const types = new Set<string>();
    stories.forEach((s) => {
      if (s.animalType?.trim()) types.add(s.animalType.trim());
    });
    return ['All', ...Array.from(types).slice(0, 8)];
  }, [stories]);

  const filteredStories = useMemo(() => {
    if (animalFilter === 'All') return stories;
    return stories.filter((s) => (s.animalType || '').toLowerCase() === animalFilter.toLowerCase());
  }, [stories, animalFilter]);

  if (pathname === '/privacy' || pathname === '/privacy/') {
    return <PrivacyPolicy onBack={() => navigate('/')} />;
  }

  return (
    <div className="min-h-screen bg-canvas text-ink">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-line/80 bg-surface/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
          <a href="#" className="flex items-center gap-2.5">
            <span className="flex h-16 w-16 items-center justify-center rounded-xl bg-brand text-white">
              <img src="logo.png" alt="Pashu Raksha Logo" />
            </span>
            <span className="font-display text-xl font-semibold tracking-tight text-ink">
              Pashu Raksha
            </span>
          </a>

          <nav className="hidden items-center gap-7 text-sm font-medium text-muted md:flex">
            <a href="#cases" className="transition hover:text-ink">
              Reported Cases
            </a>
            <a href="#stories" className="transition hover:text-ink">
              Rescue Stories
            </a>
            <a href="#how-it-works" className="transition hover:text-ink">
              How It Works
            </a>
            <a href="#reviews" className="transition hover:text-ink">
              Reviews
            </a>
          </nav>

          <button
            type="button"
            onClick={() => setReviewModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-dark"
          >
            <MessageSquarePlus size={15} />
            <span className="hidden sm:inline">Write a Review</span>
            <span className="sm:hidden">Review</span>
          </button>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-5 pb-16 pt-14 sm:px-8 sm:pb-24 sm:pt-20">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-medium text-muted">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              {/* Live rescue updates from MongoDB */}
              {lastUpdated && (
                <span className="text-muted/70">
                  · Updated {lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              )}
            </div>

            <h1 className="font-display mt-6 text-4xl font-semibold leading-[1.08] tracking-tight text-ink sm:text-6xl">
              Real rescues, real recoveries, powered by neighbors and NGOs.
            </h1>

            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted">
              Pashu Raksha connects citizens who spot distressed animals with nearby rescue NGOs.
              Explore verified rescue stories and honest feedback directly from our community.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href="#stories"
                className="rounded-full bg-brand px-6 py-3 text-sm font-semibold text-white transition hover:bg-brand-dark"
              >
                Explore Rescue Stories
              </a>
              <button
                type="button"
                onClick={() => loadData(true)}
                disabled={refreshing}
                className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-5 py-3 text-sm font-medium text-ink transition hover:bg-canvas disabled:opacity-60"
              >
                <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />
                {refreshing ? 'Refreshing...' : 'Refresh Live Data'}
              </button>
            </div>
          </div>

          {/* Live Metrics Strip */}
          <div className="mt-14 grid grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-6">
            <div className="rounded-2xl border border-line bg-surface p-5">
              <p className="text-sm text-muted">Animals Rescued</p>
              <p className="font-display mt-2 text-3xl font-semibold text-ink sm:text-4xl">
                {stats ? stats.totalRescued : stories.length}
              </p>
            </div>
            <div className="rounded-2xl border border-line bg-surface p-5">
              <p className="text-sm text-muted">Saved This Month</p>
              <p className="font-display mt-2 text-3xl font-semibold text-brand-dark sm:text-4xl">
                {stats ? stats.savedThisMonth : savedThisMonth}
              </p>
            </div>
            <div className="rounded-2xl border border-line bg-surface p-5">
              <p className="text-sm text-muted">Partner NGOs</p>
              <p className="font-display mt-2 text-3xl font-semibold text-ink sm:text-4xl">
                {stats ? stats.partnerNgos : '—'}
              </p>
            </div>
            <div className="rounded-2xl border border-line bg-surface p-5">
              <p className="text-sm text-muted">Community Rating</p>
              <div className="mt-2 flex items-baseline gap-2">
                <p className="font-display text-3xl font-semibold text-ink sm:text-4xl">
                  {totalReviews > 0 ? averageRating.toFixed(1) : '—'}
                </p>
                <Star size={18} className="fill-amber-400 text-amber-400" />
              </div>
            </div>
          </div>
        </section>

        {/* Reported Cases */}
        <section id="cases" className="border-t border-line bg-canvas py-16 sm:py-24">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
              <div>
                <p className="text-sm font-semibold text-brand-dark">Live Rescue Feed</p>
                <h2 className="font-display mt-1 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                  Reported Cases
                </h2>
                <p className="mt-2 text-sm text-muted">
                  Real-time status of animals reported across the community. Reporter details stay private.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {(['ALL', 'PENDING', 'IN PROGRESS', 'RESOLVED', 'TRANSFERRED'] as const).map((status) => {
                  const meta = status !== 'ALL' ? CASE_STATUS_META[status] : null;
                  const active = caseStatusFilter === status;
                  return (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setCaseStatusFilter(status)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium transition ${
                        active
                          ? 'bg-ink text-white'
                          : 'border border-line bg-surface text-muted hover:text-ink'
                      }`}
                    >
                      {meta && <span className={`h-2 w-2 rounded-full ${active ? 'bg-white' : meta.dot}`} />}
                      {status === 'ALL' ? 'All Statuses' : meta?.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {casesError && (
              <div className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
                {casesError}
              </div>
            )}

            {loading ? (
              <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3].map((idx) => (
                  <div key={idx} className="overflow-hidden rounded-3xl border border-line bg-surface">
                    <div className="aspect-[16/10] animate-pulse bg-line/70" />
                    <div className="space-y-3 p-5">
                      <div className="h-5 w-1/2 animate-pulse rounded bg-line" />
                      <div className="h-4 w-3/4 animate-pulse rounded bg-line/80" />
                      <div className="h-10 w-full animate-pulse rounded-xl bg-line/60" />
                    </div>
                  </div>
                ))}
              </div>
            ) : reportedCases.length === 0 ? (
              <div className="mt-10 rounded-3xl border border-dashed border-line bg-surface p-12 text-center">
                <PawPrint size={32} className="mx-auto text-muted/60" />
                <h3 className="font-display mt-4 text-xl font-semibold text-ink">
                  No reported cases found
                </h3>
                <p className="mx-auto mt-2 max-w-md text-sm text-muted">
                  Try another status filter or check back shortly — new cases appear automatically in real time.
                </p>
              </div>
            ) : (
              <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {reportedCases.map((item) => {
                  const statusKey = String(item.status || 'PENDING').toUpperCase();
                  const meta = CASE_STATUS_META[statusKey] || CASE_STATUS_META.PENDING;
                  const StatusIcon = meta.icon;
                  return (
                    <article
                      key={item._id}
                      onClick={() => setSelectedStory(item)}
                      className="group flex cursor-pointer flex-col overflow-hidden rounded-3xl border border-line bg-surface shadow-xs transition duration-300 hover:-translate-y-1 hover:border-brand/40 hover:shadow-xl"
                    >
                      <div className="relative aspect-[16/10] overflow-hidden bg-line/40">
                        <img
                          src={item.image}
                          alt={item.animalType ? `${item.animalType} reported` : 'Reported animal'}
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                          loading="lazy"
                        />
                        <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-2 bg-gradient-to-b from-black/45 via-black/15 to-transparent p-3.5">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold shadow-sm backdrop-blur-xs ${meta.badge}`}
                          >
                            <StatusIcon size={12} />
                            {meta.label}
                          </span>
                          {item.category && (
                            <span className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-ink backdrop-blur-xs">
                              {item.category}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-1 flex-col p-5">
                        <h3 className="font-display text-lg font-semibold text-ink">
                          {item.animalType || 'Animal Case'}
                        </h3>
                        <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted">
                          {parseCondition(item.description)}
                        </p>

                        <div className="mt-auto space-y-2 border-t border-line pt-4 text-xs text-muted">
                          <div className="flex items-center gap-2">
                            <MapPin size={14} className="shrink-0 text-brand" />
                            <span className="truncate font-medium text-ink/85">
                              {item.locationText || 'Location recorded'}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Calendar size={14} className="shrink-0 text-brand" />
                            <span>Posted {formatDate(item.createdAt) || 'Recently'}</span>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Rescue Stories */}
        <section id="stories" className="border-t border-line bg-surface py-16 sm:py-24">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-sm font-semibold text-brand-dark">Rescue Stories</p>
                <h2 className="font-display mt-1 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                  Every resolved case is a life saved
                </h2>
              </div>

              {animalOptions.length > 1 && (
                <div className="flex flex-wrap gap-2">
                  {animalOptions.map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setAnimalFilter(option)}
                      className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${animalFilter === option
                        ? 'bg-ink text-white'
                        : 'border border-line bg-canvas text-muted hover:text-ink'
                        }`}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {storiesError && (
              <div className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
                {storiesError}
              </div>
            )}

            {loading ? (
              <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3].map((idx) => (
                  <div key={idx} className="overflow-hidden rounded-3xl border border-line bg-canvas">
                    <div className="aspect-[4/3] animate-pulse bg-line/70" />
                    <div className="space-y-3 p-5">
                      <div className="h-4 w-24 animate-pulse rounded bg-line" />
                      <div className="h-5 w-3/4 animate-pulse rounded bg-line" />
                      <div className="h-4 w-full animate-pulse rounded bg-line/80" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredStories.length === 0 ? (
              <div className="mt-10 rounded-3xl border border-dashed border-line bg-canvas p-12 text-center">
                <PawPrint size={32} className="mx-auto text-muted/60" />
                <h3 className="font-display mt-4 text-xl font-semibold text-ink">
                  No rescue stories yet
                </h3>
                <p className="mx-auto mt-2 max-w-md text-sm text-muted">
                  As soon as NGOs resolve reported cases in the Pashu Raksha app, they will appear
                  here automatically in real time.
                </p>
              </div>
            ) : (
              <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {filteredStories.map((story) => (
                  <article
                    key={story._id}
                    onClick={() => setSelectedStory(story)}
                    className="group cursor-pointer overflow-hidden rounded-3xl border border-line bg-canvas transition hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-lg"
                  >
                    <div className="aspect-[4/3] overflow-hidden bg-line/40">
                      <img
                        src={story.image}
                        alt={story.animalType ? `${story.animalType} rescued` : 'Rescued animal'}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                        loading="lazy"
                      />
                    </div>
                    <div className="p-5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand-dark">
                          <CheckCircle2 size={12} />
                          Resolved
                        </span>
                        <span className="text-xs text-muted">
                          {formatDate(story.resolvedAt || story.updatedAt || story.createdAt)}
                        </span>
                      </div>

                      <h3 className="font-display mt-3 text-lg font-semibold text-ink">
                        {story.animalType || 'Animal Rescue'}
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted">
                        {story.description}
                      </p>

                      {story.locationText && (
                        <div className="mt-4 flex items-center gap-1.5 text-xs text-muted">
                          <MapPin size={13} className="shrink-0 text-brand" />
                          <span className="truncate">{story.locationText}</span>
                        </div>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-brand-dark">How It Works</p>
            <h2 className="font-display mt-1 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              From a street report to a safe recovery
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            <div className="rounded-3xl border border-line bg-surface p-7">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-soft text-brand-dark">
                <Camera size={20} />
              </div>
              <h3 className="font-display mt-5 text-xl font-semibold text-ink">1. Spot & Report</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                A citizen captures a photo, tags the animal condition, and shares the GPS location
                within seconds in the mobile app.
              </p>
            </div>

            <div className="rounded-3xl border border-line bg-surface p-7">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-soft text-brand-dark">
                <HeartHandshake size={20} />
              </div>
              <h3 className="font-display mt-5 text-xl font-semibold text-ink">
                2. NGO Responds
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Nearby rescue NGOs see urgent cases in real time, accept the rescue, or transfer it
                to a better-equipped partner shelter.
              </p>
            </div>

            <div className="rounded-3xl border border-line bg-surface p-7">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-soft text-brand-dark">
                <ShieldCheck size={20} />
              </div>
              <h3 className="font-display mt-5 text-xl font-semibold text-ink">
                3. Story Published
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Once marked resolved, the rescue story is published right here automatically — with
                reporter privacy fully protected.
              </p>
            </div>
          </div>
        </section>

        {/* Community Reviews */}
        <section id="reviews" className="border-t border-line bg-surface py-16 sm:py-24">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <div>
                <p className="text-sm font-semibold text-brand-dark">Community Reviews</p>
                <h2 className="font-display mt-1 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                  Voices from citizens & rescue teams
                </h2>
                <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-muted">
                  <StarRating value={averageRating} size={18} />
                  <span>
                    <strong className="text-ink">
                      {totalReviews > 0 ? averageRating.toFixed(1) : '0.0'}
                    </strong>{' '}
                    average across {totalReviews} review{totalReviews === 1 ? '' : 's'}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(['all', 'in_app', 'website', 'google_play'] as const).map((src) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => setSourceFilter(src)}
                    className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${sourceFilter === src
                      ? 'bg-ink text-white'
                      : 'border border-line bg-canvas text-muted hover:text-ink'
                      }`}
                  >
                    {src === 'all' ? 'All Sources' : SOURCE_LABELS[src]}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setReviewModalOpen(true)}
                  className="ml-1 inline-flex items-center gap-1.5 rounded-full bg-brand px-4 py-1.5 text-sm font-semibold text-white transition hover:bg-brand-dark"
                >
                  <MessageSquarePlus size={15} />
                  Add Review
                </button>
              </div>
            </div>

            {reviewsError && (
              <div className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
                {reviewsError}
              </div>
            )}

            {loading ? (
              <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3].map((idx) => (
                  <div key={idx} className="space-y-3 rounded-3xl border border-line bg-canvas p-6">
                    <div className="h-4 w-28 animate-pulse rounded bg-line" />
                    <div className="h-16 w-full animate-pulse rounded bg-line/80" />
                    <div className="h-4 w-32 animate-pulse rounded bg-line" />
                  </div>
                ))}
              </div>
            ) : reviews.length === 0 ? (
              <div className="mt-10 rounded-3xl border border-dashed border-line bg-canvas p-12 text-center">
                <MessageSquarePlus size={32} className="mx-auto text-muted/60" />
                <h3 className="font-display mt-4 text-xl font-semibold text-ink">
                  Be the first to leave a review
                </h3>
                <p className="mx-auto mt-2 max-w-md text-sm text-muted">
                  Reviews submitted from the website or the Pashu Raksha mobile app are stored in
                  MongoDB and displayed here instantly.
                </p>
                <button
                  type="button"
                  onClick={() => setReviewModalOpen(true)}
                  className="mt-5 inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-dark"
                >
                  <MessageSquarePlus size={16} />
                  Write a Review
                </button>
              </div>
            ) : (
              <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {reviews.map((review) => (
                  <article
                    key={review._id}
                    className="flex flex-col justify-between rounded-3xl border border-line bg-canvas p-6"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <StarRating value={review.rating} size={15} />
                        <span className="rounded-full border border-line bg-surface px-2.5 py-0.5 text-[11px] font-medium text-muted">
                          {SOURCE_LABELS[review.source]}
                        </span>
                      </div>
                      <p className="mt-4 text-sm leading-relaxed text-ink">{review.comment}</p>
                    </div>

                    <div className="mt-6 flex items-center justify-between border-t border-line pt-4">
                      <div>
                        <p className="text-sm font-semibold text-ink">{review.name}</p>
                        <p className="text-xs text-muted">{review.role}</p>
                      </div>
                      <span className="text-xs text-muted">{formatDate(review.createdAt)}</span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-line bg-canvas">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-5 py-10 text-sm text-muted sm:flex-row sm:items-center sm:px-8">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand text-white">
              <img src="logo.png" alt="Pashu Raksha Logo" />
            </span>
            <span className="font-display font-semibold text-ink">Pashu Raksha</span>
            <span>· Community-powered animal rescue</span>
          </div>
          <div className="flex items-center gap-5">
            <a href="#stories" className="transition hover:text-ink">
              Stories
            </a>
            <a href="#reviews" className="transition hover:text-ink">
              Reviews
            </a>
            <a
              href="/privacy"
              onClick={(e) => {
                e.preventDefault();
                navigate('/privacy');
              }}
              className="transition hover:text-ink"
            >
              Privacy Policy
            </a>
          </div>
        </div>
      </footer>

      <StoryModal story={selectedStory} onClose={() => setSelectedStory(null)} />
      <ReviewModal
        open={reviewModalOpen}
        onClose={() => setReviewModalOpen(false)}
        onSubmitted={() => loadData(true)}
      />
    </div>
  );
}
