export interface NurseryOrigin {
  locationId: string;
  name: string;
  city: string;
  latitude: number;
  longitude: number;
}

export interface NurserySummary {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  distanceKm: number;
  hoursLabel: string;
  categories: string[];
  rating: number | null;
  reviewCount: number;
  isNearest: boolean;
  googleMapsUri: string | null;
}

export interface NearbyNurseries {
  origin: NurseryOrigin;
  radiusKm: number;
  nurseries: NurserySummary[];
}

export interface NurseryReview {
  id: string;
  authorName: string;
  authorUri: string | null;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface NurseryReviews {
  nurseryId: string;
  name: string;
  rating: number | null;
  reviewCount: number;
  reviews: NurseryReview[];
  googleMapsUri: string | null;
}
