import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import {
  getMlRecommendations,
  getPersonalizedRecommendations,
  getSimilarPlaces,
  recordInteraction,
  submitRecommendationFeedback,
  isLoggedIn,
  type MlRecommendItem,
  type SimilarPlace,
} from '@/lib/api';
import { toast } from '@/components/ui/sonner';

const categoryImages: Record<string, string> = {
  heritage: 'https://images.unsplash.com/photo-1564507592333-c60657eea523?w=500&h=300&fit=crop',
  beach: 'https://images.unsplash.com/photo-1512343879784-a960bf40e4f2?w=500&h=300&fit=crop',
  nature: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=500&h=300&fit=crop',
  mountain: 'https://images.unsplash.com/photo-1544735716-392fe2489ffa?w=500&h=300&fit=crop',
  spiritual: 'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?w=500&h=300&fit=crop',
  adventure: 'https://images.unsplash.com/photo-1605538883669-825200433431?w=500&h=300&fit=crop',
  wildlife: 'https://images.unsplash.com/photo-1559827260-dc66d52bef19?w=500&h=300&fit=crop',
};

function getPlaceImage(place: { category?: string; name?: string; image?: string }): string {
  if (place.image && place.image.trim()) return place.image;
  const cat = (place.category || '').toLowerCase();
  for (const [key, url] of Object.entries(categoryImages)) {
    if (cat.includes(key)) return url;
  }
  return 'https://images.unsplash.com/photo-1544735716-392fe2489ffa?w=500&h=300&fit=crop';
}

const Recommendations: React.FC = () => {
  const { state } = useApp();
  const authed = isLoggedIn();
  const navigate = useNavigate();
  const [mood, setMood] = useState(state.historyTags[0] || 'nature');
  const [budget, setBudget] = useState<number>(state.budget.total || 15000);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<MlRecommendItem[]>([]);
  const [hasFetched, setHasFetched] = useState(false);
  const [isPersonalized, setIsPersonalized] = useState(false);
  const [historyCount, setHistoryCount] = useState<number>(0);
  const [searchParams] = useSearchParams();

  // Similar places modal state
  const [similarModalOpen, setSimilarModalOpen] = useState(false);
  const [similarTarget, setSimilarTarget] = useState<string>('');
  const [similarPlaces, setSimilarPlaces] = useState<SimilarPlace[]>([]);
  const [similarLoading, setSimilarLoading] = useState(false);
  const [feedbackGiven, setFeedbackGiven] = useState<Record<number, 'helpful' | 'not_helpful'>>({});

  const handleFeedback = async (placeId: number, placeName: string, feedback: 'helpful' | 'not_helpful') => {
    if (!authed) {
      toast.info('Please log in to submit recommendation feedback');
      navigate('/login');
      return;
    }
    setFeedbackGiven((prev) => ({ ...prev, [placeId]: feedback }));
    try {
      await submitRecommendationFeedback({ placeId, placeName, feedback });
      toast.success(
        feedback === 'helpful'
          ? "Thank you! We'll tailor more recommendations like this."
          : 'Feedback recorded. We will adjust future recommendations.'
      );
    } catch {
      toast.error('Failed to submit feedback');
    }
  };

  const onFetch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError(null);
    setLoading(true);
    setResults([]);
    try {
      if (authed) {
        const data = await getPersonalizedRecommendations({ mood, budget });
        setResults(data.recommendations);
        setIsPersonalized(data.is_personalized);
        setHistoryCount(data.user_history_count || 0);
      } else {
        const data = await getMlRecommendations({ mood, budget });
        setResults(data.recommendations);
        setIsPersonalized(false);
        setHistoryCount(0);
      }
    } catch (err: any) {
      const msg = err?.message || 'Failed to load recommendations';
      setError(msg);
      if (typeof msg === 'string' && msg.toLowerCase().includes('unauthorized')) {
        navigate('/login');
        return;
      }
    } finally {
      setLoading(false);
      setHasFetched(true);
    }
  };

  const handleSavePlace = async (place: MlRecommendItem) => {
    if (!authed) {
      toast.info('Please log in to save destinations');
      navigate('/login');
      return;
    }
    await recordInteraction({
      action: 'destination_save',
      placeId: place.id,
      placeName: place.name,
      destination: place.name,
      tags: place.matched_tags || [],
    });
    toast.success(`Saved "${place.name}" to your profile!`);
  };

  const handleFindSimilar = async (placeId: number, placeName: string) => {
    setSimilarTarget(placeName);
    setSimilarModalOpen(true);
    setSimilarLoading(true);
    try {
      const res = await getSimilarPlaces(placeId);
      setSimilarPlaces(res.similar_places || []);
    } catch (err: any) {
      toast.error(err?.message || 'Could not load similar destinations');
      setSimilarModalOpen(false);
    } finally {
      setSimilarLoading(false);
    }
  };

  // Pre-fill from saved preferences
  useEffect(() => {
    if (state.historyTags.length > 0) {
      setMood(state.historyTags[0]);
    }
    if (state.budget.total > 0) {
      setBudget(state.budget.total);
    }
  }, [state.historyTags, state.budget.total]);

  // Auto-run if URL contains params or user is logged in
  useEffect(() => {
    const moodQ = searchParams.get('mood');
    const budgetQ = searchParams.get('budget');
    if (moodQ) setMood(moodQ);
    if (budgetQ) {
      const b = parseInt(budgetQ, 10);
      if (!Number.isNaN(b)) setBudget(b);
    }
    onFetch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const seasonalRecommendations = [
    {
      season: 'Winter (Dec - Feb)',
      destinations: ['Goa', 'Rajasthan', 'Kerala', 'Tamil Nadu'],
      icon: 'fas fa-snowflake',
      color: 'from-blue-400 to-cyan-400',
    },
    {
      season: 'Summer (Mar - May)',
      destinations: ['Himachal Pradesh', 'Uttarakhand', 'Kashmir', 'Sikkim'],
      icon: 'fas fa-sun',
      color: 'from-yellow-400 to-orange-400',
    },
    {
      season: 'Monsoon (Jun - Sep)',
      destinations: ['Kerala', 'Western Ghats', 'Northeast India', 'Konkan Coast'],
      icon: 'fas fa-cloud-rain',
      color: 'from-green-400 to-blue-400',
    },
    {
      season: 'Post-Monsoon (Oct - Nov)',
      destinations: ['Rajasthan', 'Gujarat', 'Maharashtra', 'Karnataka'],
      icon: 'fas fa-leaf',
      color: 'from-orange-400 to-red-400',
    },
  ];

  return (
    <div className="min-h-screen pt-20 pb-8 px-4">
      <div className="container mx-auto max-w-7xl">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <span className="inline-block px-4 py-1.5 rounded-full text-xs font-medium bg-primary/10 text-primary border border-primary/20 mb-3">
            <i className="fas fa-brain mr-2" />
            TF-IDF Semantic Matcher + Collaborative Personalization
          </span>
          <h1 className="text-3xl md:text-4xl font-bold gradient-text mb-3">
            AI Destination Recommendations
          </h1>
          <p className="text-lg text-muted-foreground">
            Explore 103+ Indian destinations ranked by cosine similarity and personalized to your tastes
          </p>
        </motion.div>

        {/* Filter / Search Bar */}
        <div className="glass-card p-6 border border-white/10 mb-8">
          <form onSubmit={onFetch} className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                Travel Mood or Interests
              </label>
              <input
                value={mood}
                onChange={(e) => setMood(e.target.value)}
                placeholder="e.g. nature, mountains, heritage, beaches, adventure"
                className="input-glass w-full text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                Budget (₹)
              </label>
              <input
                type="number"
                min={0}
                step={1000}
                value={budget}
                onChange={(e) => setBudget(Number(e.target.value))}
                className="input-glass w-full text-sm"
              />
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                disabled={loading}
                className="btn-travel w-full py-3 text-sm font-semibold flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <i className="fas fa-spinner fa-spin" />
                    <span>Ranking Destinations...</span>
                  </>
                ) : (
                  <>
                    <i className="fas fa-sparkles" />
                    <span>Get AI Recommendations</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Personalization status badge */}
          {hasFetched && (
            <div className="mt-4 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between text-xs text-muted-foreground gap-2">
              <div className="flex items-center gap-2">
                {isPersonalized ? (
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 font-medium border border-emerald-500/30">
                    <i className="fas fa-user-check mr-1.5" />
                    Personalized with {historyCount} interaction{historyCount === 1 ? '' : 's'}
                  </span>
                ) : (
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-blue-500/20 text-blue-300 font-medium border border-blue-500/30">
                    <i className="fas fa-globe mr-1.5" />
                    Standard Semantic Recommendations (No user history)
                  </span>
                )}
                <span>Showing top matches from 103 verified Indian destinations</span>
              </div>
              <span className="text-white/60">Algorithm: Cosine Similarity on TF-IDF Vector Space</span>
            </div>
          )}

          {error && (
            <div className="mt-4 rounded-md border border-red-500/30 bg-red-500/10 text-red-200 px-4 py-3 text-sm flex items-center gap-2">
              <i className="fas fa-exclamation-triangle" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Loading Skeletons */}
        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="glass-card overflow-hidden">
                <div className="h-44 skeleton-shimmer" />
                <div className="p-6 space-y-3">
                  <div className="h-5 skeleton-shimmer rounded w-2/3" />
                  <div className="h-4 skeleton-shimmer rounded w-full" />
                  <div className="h-4 skeleton-shimmer rounded w-4/5" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Real ML Recommendation Cards */}
        {!loading && results.length > 0 && (
          <section className="mb-16">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-foreground flex items-center">
                <i className="fas fa-wand-magic-sparkles text-primary mr-3" />
                Top AI Recommendations ({results.length})
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {results.map((place, index) => {
                const matchPct = Math.round(place.combined_score * 100);
                const img = getPlaceImage(place);
                return (
                  <motion.div
                    key={place.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="glass-card overflow-hidden hover:border-primary/40 transition-all flex flex-col group"
                  >
                    {/* Image and Badges */}
                    <div className="relative h-48 overflow-hidden">
                      <img
                        src={img}
                        alt={place.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                      
                      {/* Match Score Badge */}
                      <div className="absolute top-3 right-3 bg-primary/95 backdrop-blur-sm px-3 py-1 rounded-full shadow-lg">
                        <span className="text-primary-foreground text-xs font-bold">
                          {matchPct}% Match
                        </span>
                      </div>

                      {/* Region Badge */}
                      <div className="absolute bottom-3 left-3 bg-black/60 backdrop-blur-sm px-2.5 py-1 rounded-full text-xs text-white">
                        <i className="fas fa-map-pin mr-1 text-primary text-[10px]" />
                        {place.state || 'India'}
                      </div>

                      {/* Best Season Badge */}
                      {place.best_season && (
                        <div className="absolute top-3 left-3 bg-black/60 backdrop-blur-sm px-2.5 py-1 rounded-full text-xs text-white">
                          <i className="fas fa-calendar-day mr-1 text-warning text-[10px]" />
                          {place.best_season}
                        </div>
                      )}
                    </div>

                    {/* Card Content */}
                    <div className="p-5 flex flex-col flex-1">
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <h3 className="text-lg font-bold text-foreground group-hover:text-primary transition-colors">
                          {place.name}
                        </h3>
                        <span className="text-primary font-bold text-base shrink-0">
                          ₹{Number(place.budget ?? place.avg_cost ?? 0).toLocaleString('en-IN')}
                        </span>
                      </div>

                      <p className="text-xs text-muted-foreground mb-4 line-clamp-3">
                        {place.description}
                      </p>

                      {/* Matched Tags */}
                      {place.matched_tags && place.matched_tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mb-4">
                          {place.matched_tags.map((tag) => (
                            <span
                              key={tag}
                              className="px-2 py-0.5 rounded-full text-[11px] bg-primary/15 text-primary border border-primary/20"
                            >
                              {tag}
                            </span>
                          ))}
                          {place.category && (
                            <span className="px-2 py-0.5 rounded-full text-[11px] bg-secondary/15 text-secondary border border-secondary/20">
                              {place.category}
                            </span>
                          )}
                        </div>
                      )}

                      {/* Why Recommended AI Insights */}
                      {place.why_recommended && place.why_recommended.length > 0 && (
                        <div className="mb-5 bg-white/5 p-3 rounded-lg border border-white/5">
                          <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                            <i className="fas fa-lightbulb text-warning text-xs" />
                            Why Recommended
                          </div>
                          <ul className="space-y-1">
                            {place.why_recommended.map((reason, rIdx) => (
                              <li key={rIdx} className="text-xs text-muted-foreground flex items-start gap-1.5">
                                <i className="fas fa-check text-primary text-[10px] mt-0.5 shrink-0" />
                                <span>{reason}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Action Buttons */}
                      <div className="mt-auto pt-3 border-t border-white/10 flex items-center gap-2 mb-2.5">
                        <Link
                          to="/trip-planner"
                          state={{ destination: place.name, budget: place.budget ?? place.avg_cost ?? 10000 }}
                          className="btn-travel flex-1 py-2 text-xs font-semibold text-center"
                        >
                          <i className="fas fa-route mr-1.5" />
                          Plan Trip
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleFindSimilar(place.id, place.name)}
                          className="btn-glass px-3 py-2 text-xs font-medium text-muted-foreground hover:text-foreground"
                          title="Find similar destinations"
                        >
                          <i className="fas fa-compass mr-1" />
                          Similar
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSavePlace(place)}
                          className="btn-glass px-3 py-2 text-xs text-muted-foreground hover:text-red-400"
                          title="Save destination"
                        >
                          <i className="fas fa-heart" />
                        </button>
                      </div>

                      {/* Recommendation Feedback */}
                      <div className="pt-2 border-t border-white/5 flex items-center justify-between text-[11px] text-muted-foreground">
                        <span className="truncate">Helpful recommendation?</span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleFeedback(place.id, place.name, 'helpful')}
                            className={`px-2 py-0.5 rounded text-[11px] transition-all flex items-center gap-1 ${
                              feedbackGiven[place.id] === 'helpful'
                                ? 'bg-emerald-500/20 text-emerald-400 font-semibold border border-emerald-500/40'
                                : 'hover:bg-white/10 hover:text-foreground'
                            }`}
                            title="Helpful recommendation"
                          >
                            <i className="fas fa-thumbs-up text-[10px]" />
                            <span>Yes</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleFeedback(place.id, place.name, 'not_helpful')}
                            className={`px-2 py-0.5 rounded text-[11px] transition-all flex items-center gap-1 ${
                              feedbackGiven[place.id] === 'not_helpful'
                                ? 'bg-red-500/20 text-red-400 font-semibold border border-red-500/40'
                                : 'hover:bg-white/10 hover:text-foreground'
                            }`}
                            title="Not helpful"
                          >
                            <i className="fas fa-thumbs-down text-[10px]" />
                            <span>No</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </section>
        )}

        {/* Empty state when fetched and no results */}
        {!loading && hasFetched && results.length === 0 && !error && (
          <div className="text-center py-12 glass-card max-w-lg mx-auto mb-16">
            <i className="fas fa-search text-4xl text-muted-foreground mb-3 block" />
            <h3 className="text-lg font-semibold text-foreground mb-1">No destinations matched</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Try a different mood tag (e.g. nature, beach, heritage, adventure) or increase your budget.
            </p>
          </div>
        )}

        {/* Seasonal Recommendations */}
        <section className="mb-16">
          <motion.h2
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="text-2xl font-semibold text-foreground mb-6 flex items-center"
          >
            <i className="fas fa-calendar-alt text-primary mr-3" />
            Best Time to Visit Across India
          </motion.h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {seasonalRecommendations.map((season, index) => (
              <motion.div
                key={season.season}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="glass-card p-6 text-center hover:border-primary/30 transition-all"
              >
                <div className={`w-14 h-14 bg-gradient-to-r ${season.color} rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg`}>
                  <i className={`${season.icon} text-xl text-white`} />
                </div>
                <h3 className="font-semibold text-foreground mb-3">{season.season}</h3>
                <div className="flex flex-wrap gap-1.5 justify-center">
                  {season.destinations.map((dest) => (
                    <button
                      key={dest}
                      type="button"
                      onClick={() => {
                        setMood(dest.toLowerCase());
                        onFetch();
                      }}
                      className="px-2.5 py-1 bg-white/5 hover:bg-primary/20 hover:text-primary text-muted-foreground text-xs rounded-full transition-colors"
                    >
                      {dest}
                    </button>
                  ))}
                </div>
              </motion.div>
            ))}
          </div>
        </section>
      </div>

      {/* Similar Destinations Modal */}
      <AnimatePresence>
        {similarModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.92 }}
              className="glass-card max-w-2xl w-full p-6 max-h-[85vh] overflow-y-auto border border-white/20"
            >
              <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-4">
                <div>
                  <h3 className="text-xl font-bold text-foreground">
                    Similar to <span className="text-primary">{similarTarget}</span>
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Found using cosine similarity on geographical and categorical features
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSimilarModalOpen(false)}
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-muted-foreground hover:text-foreground"
                >
                  <i className="fas fa-times" />
                </button>
              </div>

              {similarLoading ? (
                <div className="py-12 text-center">
                  <i className="fas fa-spinner fa-spin text-3xl text-primary mb-3 block" />
                  <p className="text-sm text-muted-foreground">Finding similar destinations...</p>
                </div>
              ) : similarPlaces.length === 0 ? (
                <div className="py-8 text-center text-muted-foreground text-sm">
                  No similar destinations found.
                </div>
              ) : (
                <div className="space-y-3">
                  {similarPlaces.map((sp) => (
                    <div
                      key={sp.id}
                      className="p-4 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-between gap-4 transition-colors"
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-semibold text-foreground text-sm">{sp.name}</h4>
                          {(sp.category || sp.tags?.[0]) && (
                            <span className="text-[11px] px-2 py-0.5 rounded-full bg-primary/20 text-primary">
                              {sp.category || sp.tags?.[0]}
                            </span>
                          )}
                          <span className="text-xs text-muted-foreground">{sp.state || sp.region}</span>
                        </div>
                        <p className="text-xs text-muted-foreground line-clamp-1 mb-1">
                          {sp.description}
                        </p>
                        <div className="text-[11px] text-muted-foreground">
                          Estimated Cost: <span className="text-primary font-medium">₹{Number(sp.cost ?? sp.avg_cost ?? 0).toLocaleString('en-IN')}</span>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-xs font-bold text-primary mb-2">
                          {Math.round((sp.similarity_score || 0) * 100)}% Match
                        </div>
                        <Link
                          to="/trip-planner"
                          state={{ destination: sp.name, budget: sp.cost ?? sp.avg_cost ?? 10000 }}
                          onClick={() => setSimilarModalOpen(false)}
                          className="btn-travel px-3 py-1.5 text-xs rounded-md block text-center"
                        >
                          Plan
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Recommendations;
