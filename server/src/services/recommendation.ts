import natural from "natural";

import type { HotelDoc } from "../models/Hotel.js";
import type { PlaceDoc } from "../models/Place.js";

const MOOD_TO_TAGS: Record<string, string[]> = {
  spiritual: ["spiritual", "temple", "pilgrimage"],
  temple: ["temple", "spiritual", "pilgrimage"],
  history: ["heritage", "history", "fort"],
  heritage: ["heritage", "history", "culture"],
  nature: ["nature", "hill", "waterfall", "scenic"],
  family: ["family", "easy", "popular"],
  budget: ["budget", "affordable"],
  adventure: ["trek", "trail", "adventure"],
  relax: ["calm", "easy", "nature"]
};

const STYLE_TO_AMENITIES: Record<string, string[]> = {
  luxury: ["pool", "gym", "spa", "restaurant"],
  budget: ["wifi", "ac", "parking"],
  family: ["restaurant", "wifi", "parking", "pool"],
  premium: ["pool", "restaurant", "wifi"],
  standard: ["wifi", "ac"]
};

export type RankedPlace = PlaceDoc & {
  budget: number;
  avg_time_mins: number;
  score: number;
  matched_tags: string[];
};

export type RankedHotel = HotelDoc & {
  score: number;
  matched_style_amenities: string[];
  history_bonus: number;
};

function intentTags(mood: string): string[] {
  const moodKey = mood.trim().toLowerCase();
  for (const key of Object.keys(MOOD_TO_TAGS)) {
    if (moodKey.includes(key)) return MOOD_TO_TAGS[key];
  }
  return moodKey.split(/\s+/).flatMap((w) => MOOD_TO_TAGS[w] || []).slice(0, 6);
}

function budgetScore(placeBudget: number, userBudget: number): number {
  const diff = Math.abs(placeBudget - userBudget);
  if (userBudget <= 0) return diff === 0 ? 15 : 0;
  const ratio = Math.max(0, 1 - diff / userBudget);
  return ratio * 35;
}

function popularityScore(popularity: number): number {
  const pop = Math.min(100, Math.max(0, popularity));
  return (pop / 100) * 15;
}

function getTfIdfSimilarity(doc: string, query: string, tfidf: natural.TfIdf, idx: number): number {
  const tokens = query
    .toLowerCase()
    .replace(/[^\w\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  if (!tokens.length) return 0;
  const docNorm = doc.toLowerCase();
  let score = 0;
  for (const t of tokens) {
    if (docNorm.includes(t)) {
      score += tfidf.tfidf(t, idx);
    }
  }
  return score;
}

export function recommendPlaces(input: {
  places: PlaceDoc[];
  budget: number;
  mood: string;
  historyTags?: string[];
}): RankedPlace[] {
  const tags = intentTags(input.mood);
  const historySet = new Set((input.historyTags || []).map((t) => t.toLowerCase()));

  const tfidf = new natural.TfIdf();
  const docs = input.places.map((p) => `${p.name} ${p.description || ""} ${(p.tags || []).join(" ")}`);
  docs.forEach((d) => tfidf.addDocument(d));
  const rawSims = docs.map((d, i) => getTfIdfSimilarity(d, input.mood, tfidf, i));
  const maxSim = Math.max(0.0001, ...rawSims);

  return input.places
    .map((p, idx) => {
      const pTags = (p.tags || []).map((t) => t.toLowerCase());
      const matched = pTags.filter((t) => tags.includes(t));
      const tagScore = tags.length ? (matched.length / tags.length) * 15 : 0;
      const mlScore = (rawSims[idx] / maxSim) * 30;
      const bScore = budgetScore(p.avgCostPerPerson || 0, input.budget);
      const popScore = popularityScore(p.popularity || 0);
      const overlap = pTags.filter((t) => historySet.has(t)).length;
      const historyBonus = historySet.size ? Math.min(10, (overlap / historySet.size) * 10) : 0;
      const score = Number((mlScore + tagScore + bScore + popScore + historyBonus).toFixed(4));
      return {
        ...p,
        budget: p.avgCostPerPerson || 0,
        avg_time_mins: Math.max(60, (p.durationDays || 1) * 480),
        score,
        matched_tags: matched
      };
    })
    .sort((a, b) => b.score - a.score || b.popularity - a.popularity || a.id - b.id);
}

export function recommendHotels(input: {
  hotels: HotelDoc[];
  budget: number;
  style?: string;
  historyTags?: string[];
}): RankedHotel[] {
  const desired = STYLE_TO_AMENITIES[(input.style || "").trim().toLowerCase()] || [];
  const historySet = new Set((input.historyTags || []).map((t) => t.toLowerCase()));

  return input.hotels
    .map((h) => {
      const amenities = (h.amenities || []).map((a) => a.toLowerCase());
      const desiredSet = new Set(desired);
      const matched = amenities.filter((a) => desiredSet.has(a));
      const styleScore = desired.length ? (matched.length / desired.length) * 40 : 0;
      const bScore = budgetScore(h.avgCostPerNight || 0, input.budget);
      const ratingScore = (Math.max(0, Math.min(5, h.rating || 0)) / 5) * 20;
      const styleOverlap = input.style && historySet.has(input.style.toLowerCase()) ? 1 : 0;
      const historyBonus = historySet.size ? Math.min(10, (styleOverlap / historySet.size) * 10) : 0;
      const score = Number((styleScore + bScore + ratingScore + historyBonus).toFixed(4));
      return { ...h, score, matched_style_amenities: matched, history_bonus: historyBonus };
    })
    .sort((a, b) => b.score - a.score || b.rating - a.rating || a.id - b.id);
}

