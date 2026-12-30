export interface RescueStory {
  _id: string;
  image: string;
  description: string;
  animalType?: string;
  category?: string;
  status: string;
  locationText?: string;
  createdAt?: string;
  resolvedAt?: string;
  updatedAt?: string;
}

export interface PublicStats {
  totalRescued: number;
  savedThisMonth: number;
  activeCases: number;
  totalReports: number;
  partnerNgos: number;
}

export type ReviewRole = 'Citizen' | 'Volunteer' | 'NGO' | 'Other';
export type ReviewSource = 'in_app' | 'website' | 'google_play';

export interface ReviewItem {
  _id: string;
  name: string;
  role: ReviewRole;
  rating: number;
  comment: string;
  source: ReviewSource;
  createdAt: string;
}

export interface ReviewsResponse {
  totalReviews: number;
  averageRating: number;
  reviews: ReviewItem[];
}
