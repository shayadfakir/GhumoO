import type { CatalogPlace } from '@/lib/api';

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400&h=300&fit=crop';

/** Spread places without coordinates across India using a stable hash */
export function placeCoordinates(place: CatalogPlace): { lat: number; lng: number } {
  if (place.coordinates?.lat != null && place.coordinates?.lng != null) {
    return { lat: place.coordinates.lat, lng: place.coordinates.lng };
  }
  const seed = place.id * 2654435761;
  const lat = 8 + ((seed >>> 0) % 2200) / 100;
  const lng = 68 + (((seed >>> 8) >>> 0) % 2800) / 100;
  return { lat, lng };
}

export function placeImage(place: CatalogPlace): string {
  if (place.image?.trim()) return place.image;
  return FALLBACK_IMAGE;
}

export function placeCost(place: CatalogPlace): number {
  return place.avgCostPerPerson || place.budget || 0;
}

export function formatBudget(cost: number): string {
  if (!cost) return 'Budget varies';
  return `₹${cost.toLocaleString('en-IN')} / person`;
}

export function popularityRating(popularity: number): string {
  return (Math.min(100, Math.max(0, popularity)) / 20).toFixed(1);
}

export function formatDuration(days: number): string {
  const d = Math.max(1, days || 1);
  return d === 1 ? '1 day' : `${d} days`;
}
