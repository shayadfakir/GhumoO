import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { submitPlaceReview, type CatalogPlace, type PlaceReview } from '@/lib/api';
import { formatBudget, placeCost, placeImage, popularityRating } from '@/lib/place-utils';
import { EndToEndTravelGuide } from '@/components/EndToEndTravelGuide';
import { toast } from '@/components/ui/sonner';

interface PlaceDetailsModalProps {
  place: CatalogPlace;
  onClose: () => void;
  onPlaceUpdated?: (updated: CatalogPlace) => void;
}

export const PlaceDetailsModal: React.FC<PlaceDetailsModalProps> = ({
  place,
  onClose,
  onPlaceUpdated,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'reviews' | 'guide'>('overview');
  const [reviews, setReviews] = useState<PlaceReview[]>(place.reviews || []);
  const [reviewCount, setReviewCount] = useState<number>(place.reviewCount || (place.reviews?.length || 5));
  const [ratingAvg, setRatingAvg] = useState<number>(place.rating || Number(popularityRating(place.popularity)));

  // New Review Form State
  const [authorName, setAuthorName] = useState('');
  const [authorCity, setAuthorCity] = useState('Mumbai');
  const [travelerStyle, setTravelerStyle] = useState('Solo Explorer');
  const [userRating, setUserRating] = useState(5);
  const [userComment, setUserComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const aspectRatings = place.aspect_ratings || {
    scenery: 4.8,
    cultureAndHistory: 4.7,
    safety: 4.6,
    valueForMoney: 4.7,
    localFood: 4.8,
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (userComment.trim().length < 10) {
      toast.error('Please write at least 10 characters in your review.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await submitPlaceReview(place.id, {
        author: authorName.trim() || 'Traveler',
        location: authorCity.trim() || 'India',
        travelerStyle,
        rating: userRating,
        comment: userComment.trim(),
      });
      setReviews(res.place.reviews || [res.review, ...reviews]);
      setReviewCount(res.place.reviewCount || reviewCount + 1);
      setRatingAvg(res.place.rating || ratingAvg);
      setUserComment('');
      toast.success('Thank you! Your traveler review is now live.');
      if (onPlaceUpdated) onPlaceUpdated(res.place);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to publish review');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 12 }}
        className="glass-card max-w-5xl w-full max-h-[92vh] overflow-hidden border border-white/15 rounded-3xl shadow-2xl flex flex-col"
      >
        {/* Top Photo Banner */}
        <div className="relative h-52 sm:h-64 shrink-0 overflow-hidden">
          <img
            src={placeImage(place)}
            alt={place.name}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />

          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-black/60 hover:bg-black/80 text-white border border-white/20 flex items-center justify-center transition-colors"
            aria-label="Close modal"
          >
            <i className="fas fa-times" />
          </button>

          {place.image_source && (
            <span className="absolute top-4 left-4 text-[10px] px-2.5 py-1 rounded-full bg-black/60 text-slate-200 border border-white/15 backdrop-blur-sm">
              📷 Source: {place.image_source}
            </span>
          )}

          <div className="absolute bottom-4 left-5 right-5 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500 text-black text-[10px] font-extrabold uppercase">
                  {place.region || 'India'}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-black/60 text-amber-300 text-xs font-bold border border-white/10">
                  ★ {ratingAvg.toFixed(1)} ({reviewCount.toLocaleString('en-IN')} reviews)
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-white">{place.name}</h2>
            </div>

            <div className="flex items-center gap-2">
              <div className="text-right mr-2">
                <span className="text-[10px] text-slate-300 block">Estimated Budget</span>
                <strong className="text-base sm:text-lg text-emerald-400">{formatBudget(placeCost(place))}</strong>
              </div>
              <Link
                to="/trip-planner"
                state={{ destination: place.name, budget: placeCost(place) }}
                onClick={onClose}
                className="btn-travel px-4 py-2.5 rounded-xl text-xs font-bold shadow-lg"
              >
                <i className="fas fa-route mr-1.5" />
                Plan This Trip
              </Link>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="px-5 pt-3 border-b border-white/10 flex gap-2 overflow-x-auto bg-black/20 shrink-0">
          {[
            { id: 'overview' as const, label: 'Place Profile & Ratings', icon: 'fas fa-circle-info' },
            { id: 'reviews' as const, label: `Traveler Reviews (${reviews.length})`, icon: 'fas fa-comments' },
            { id: 'guide' as const, label: 'End-to-End Transit, History & YT', icon: 'fas fa-compass' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-all whitespace-nowrap flex items-center gap-2 ${
                activeTab === t.id
                  ? 'border-emerald-400 text-emerald-400'
                  : 'border-transparent text-muted-foreground hover:text-white'
              }`}
            >
              <i className={t.icon} />
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {activeTab === 'overview' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <div className="lg:col-span-2 space-y-4">
                  <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
                    <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-wider mb-1.5">
                      Overview & Heritage Narrative
                    </h4>
                    <p className="text-sm text-slate-200 leading-relaxed mb-3">{place.description}</p>
                    {place.history_summary && (
                      <p className="text-xs text-muted-foreground leading-relaxed border-t border-white/10 pt-3">
                        <strong className="text-white block mb-1">Historical Extract:</strong>
                        {place.history_summary}
                      </p>
                    )}
                    {place.wikipedia_url && (
                      <a
                        href={place.wikipedia_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs text-sky-400 hover:underline mt-2 font-semibold"
                      >
                        Full Historical Reference on Wikipedia
                        <i className="fas fa-arrow-up-right-from-square text-[10px]" />
                      </a>
                    )}
                  </div>

                  {place.instagram_spot && (
                    <div className="p-4 rounded-2xl bg-gradient-to-r from-purple-500/10 to-pink-500/10 border border-purple-500/25 flex items-center gap-3 text-xs">
                      <i className="fas fa-camera-retro text-pink-400 text-lg shrink-0" />
                      <div>
                        <strong className="text-white block">Top Photography Vantage Spot</strong>
                        <span className="text-slate-300">{place.instagram_spot}</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Aspect Rating Bars */}
                <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-3">
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider">Traveler Scorecard</h4>
                  {[
                    { label: 'Natural Scenery', val: aspectRatings.scenery, color: 'bg-emerald-500' },
                    { label: 'Culture & History', val: aspectRatings.cultureAndHistory, color: 'bg-amber-500' },
                    { label: 'Safety & Comfort', val: aspectRatings.safety, color: 'bg-sky-500' },
                    { label: 'Value for Money', val: aspectRatings.valueForMoney, color: 'bg-teal-400' },
                    { label: 'Local Food & Street', val: aspectRatings.localFood, color: 'bg-pink-500' },
                  ].map((bar) => (
                    <div key={bar.label} className="space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-300">{bar.label}</span>
                        <strong className="text-white">{bar.val.toFixed(1)} / 5</strong>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                        <div className={`${bar.color} h-full rounded-full`} style={{ width: `${(bar.val / 5) * 100}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'reviews' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Reviews List */}
              <div className="lg:col-span-7 space-y-3">
                {reviews.map((rev, rIdx) => (
                  <div key={rIdx} className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        {rev.avatar && (
                          <img src={rev.avatar} alt={rev.author} className="w-9 h-9 rounded-full object-cover border border-white/15" />
                        )}
                        <div>
                          <div className="text-xs font-bold text-white flex items-center gap-1.5">
                            {rev.author}
                            {rev.travelerStyle && (
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 font-semibold">
                                {rev.travelerStyle}
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-muted-foreground">
                            {rev.location} • {rev.date}
                          </span>
                        </div>
                      </div>
                      <span className="text-xs font-bold text-amber-400">★ {Number(rev.rating).toFixed(1)}</span>
                    </div>
                    {rev.badge && (
                      <span className="inline-block text-[10px] px-2 py-0.5 rounded bg-white/10 text-slate-300 font-semibold">
                        Topic: {rev.badge}
                      </span>
                    )}
                    <p className="text-xs text-slate-200 leading-relaxed">{rev.comment}</p>
                  </div>
                ))}
              </div>

              {/* Add Live Community Review Form */}
              <div className="lg:col-span-5">
                <form
                  onSubmit={handleReviewSubmit}
                  className="p-5 rounded-2xl bg-emerald-500/5 border border-emerald-500/25 space-y-3 sticky top-0"
                >
                  <h4 className="text-sm font-bold text-white flex items-center gap-2">
                    <i className="fas fa-pen-to-square text-emerald-400" />
                    Share Your Experience at {place.destination || place.name}
                  </h4>

                  <div>
                    <label className="block text-[11px] text-muted-foreground mb-1">Your Name</label>
                    <input
                      type="text"
                      value={authorName}
                      onChange={(e) => setAuthorName(e.target.value)}
                      placeholder="e.g. Rohan Mehta"
                      className="input-glass w-full text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] text-muted-foreground mb-1">From City</label>
                      <input
                        type="text"
                        value={authorCity}
                        onChange={(e) => setAuthorCity(e.target.value)}
                        className="input-glass w-full text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-muted-foreground mb-1">Travel Style</label>
                      <select
                        value={travelerStyle}
                        onChange={(e) => setTravelerStyle(e.target.value)}
                        className="input-glass w-full text-xs"
                      >
                        <option value="Solo Explorer">Solo Explorer</option>
                        <option value="Family Trip">Family Trip</option>
                        <option value="Photographer">Photographer</option>
                        <option value="Budget Backpacker">Budget Backpacker</option>
                        <option value="Couple Getaway">Couple Getaway</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] text-muted-foreground mb-1">Rating: {userRating} / 5</label>
                    <div className="flex gap-1.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setUserRating(star)}
                          className={`w-8 h-8 rounded-lg border text-xs font-bold transition-colors ${
                            star <= userRating
                              ? 'bg-amber-500 text-black border-amber-400'
                              : 'bg-white/5 text-muted-foreground border-white/10'
                          }`}
                        >
                          ★
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] text-muted-foreground mb-1">Your Review & Tips</label>
                    <textarea
                      rows={3}
                      value={userComment}
                      onChange={(e) => setUserComment(e.target.value)}
                      placeholder="Share route tips, best time to visit, food spots, or stay recommendations..."
                      className="input-glass w-full text-xs"
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-travel w-full py-2.5 rounded-xl text-xs font-bold"
                  >
                    {submitting ? 'Publishing...' : 'Publish Traveler Review'}
                  </button>
                </form>
              </div>
            </div>
          )}

          {activeTab === 'guide' && (
            <EndToEndTravelGuide
              destination={place.destination || place.name}
              sourceCity="Delhi"
              defaultTab="transit"
              compact
            />
          )}
        </div>
      </motion.div>
    </div>
  );
};

export default PlaceDetailsModal;
