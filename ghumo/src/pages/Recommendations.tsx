import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { getRecommendations, isLoggedIn, type RecommendItem } from '@/lib/api';

const Recommendations: React.FC = () => {
  const { state } = useApp();
  const authed = isLoggedIn();
  const navigate = useNavigate();
  const [mood, setMood] = useState(state.historyTags[0] || 'nature');
  const [budget, setBudget] = useState<number>(state.budget.total || 12000);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<RecommendItem[]>([]);
  const [hasFetched, setHasFetched] = useState(false);
  const [searchParams] = useSearchParams();

  const onFetch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError(null);
    setLoading(true);
    setResults([]);
    try {
      const data = await getRecommendations({ mood, budget });
      setResults(data.items);
    } catch (err: any) {
      const msg = err?.message || 'Failed to load recommendations';
      setError(msg);
      if (typeof msg === 'string' && msg.toLowerCase().includes('unauthorized')) {
        // Token missing/expired → send user to login
        navigate('/login');
        return;
      }
    } finally {
      setLoading(false);
      setHasFetched(true);
    }
  };

  // Pre-fill from saved preferences after login
  useEffect(() => {
    if (state.historyTags.length > 0) {
      setMood(state.historyTags[0]);
    }
    if (state.budget.total > 0) {
      setBudget(state.budget.total);
    }
  }, [state.historyTags, state.budget.total]);

  // Auto-run if URL contains params (from Home page)
  useEffect(() => {
    const moodQ = searchParams.get('mood');
    const budgetQ = searchParams.get('budget');
    if (moodQ) setMood(moodQ);
    if (budgetQ) {
      const b = parseInt(budgetQ, 10);
      if (!Number.isNaN(b)) setBudget(b);
    }
    if (authed && (moodQ || budgetQ)) {
      // Trigger fetch on mount when params present
      onFetch();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const personalizedRecommendations = [
    {
      id: 1,
      title: 'Adventure Seeker Package',
      destination: 'Rishikesh & Haridwar',
      image: 'https://images.unsplash.com/photo-1544735716-392fe2489ffa?w=400&h=300&fit=crop',
      duration: '4 days',
      budget: '₹18,000',
      rating: 4.6,
      matchScore: 95,
      description: 'Perfect for adventure lovers with river rafting, bungee jumping, and spiritual experiences.',
      activities: ['River Rafting', 'Bungee Jumping', 'Yoga', 'Temple Visits'],
      reasons: ['Matches your Adventure preference', 'Within your budget range', 'Great for 2 travelers']
    },
    {
      id: 2,
      title: 'Nature Paradise Getaway',
      destination: 'Coorg, Karnataka',
      image: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400&h=300&fit=crop',
      duration: '5 days',
      budget: '₹22,000',
      rating: 4.7,
      matchScore: 90,
      description: 'Lush coffee plantations, waterfalls, and serene hill station experience.',
      activities: ['Coffee Plantation Tours', 'Waterfall Visits', 'Wildlife Safari', 'Trekking'],
      reasons: ['Matches your Nature preference', 'Perfect for couples', 'Great weather year-round']
    },
    {
      id: 3,
      title: 'Cultural Heritage Tour',
      destination: 'Jaipur, Rajasthan',
      image: 'https://images.unsplash.com/photo-1564507592333-c60657eea523?w=400&h=300&fit=crop',
      duration: '6 days',
      budget: '₹28,000',
      rating: 4.8,
      matchScore: 88,
      description: 'Explore royal palaces, ancient forts, and vibrant local culture.',
      activities: ['Palace Tours', 'Fort Exploration', 'Local Markets', 'Cultural Shows'],
      reasons: ['Matches your Culture preference', 'Rich historical significance', 'Great for photography']
    }
  ];

  const trendingDestinations = [
    {
      name: 'Spiti Valley',
      image: 'https://images.unsplash.com/photo-1605538883669-825200433431?w=300&h=200&fit=crop',
      reason: 'Rising popularity among adventure travelers',
      trend: '+45%'
    },
    {
      name: 'Hampi',
      image: 'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?w=300&h=200&fit=crop',
      reason: 'Perfect for history and culture enthusiasts',
      trend: '+35%'
    },
    {
      name: 'Andaman Islands',
      image: 'https://images.unsplash.com/photo-1559827260-dc66d52bef19?w=300&h=200&fit=crop',
      reason: 'Top choice for beach lovers',
      trend: '+28%'
    }
  ];

  const seasonalRecommendations = [
    {
      season: 'Winter (Dec - Feb)',
      destinations: ['Goa', 'Rajasthan', 'Kerala', 'Tamil Nadu'],
      icon: 'fas fa-snowflake',
      color: 'from-blue-400 to-cyan-400'
    },
    {
      season: 'Summer (Mar - May)',
      destinations: ['Himachal Pradesh', 'Uttarakhand', 'Kashmir', 'Sikkim'],
      icon: 'fas fa-sun',
      color: 'from-yellow-400 to-orange-400'
    },
    {
      season: 'Monsoon (Jun - Sep)',
      destinations: ['Kerala', 'Western Ghats', 'Northeast India', 'Konkan Coast'],
      icon: 'fas fa-cloud-rain',
      color: 'from-green-400 to-blue-400'
    },
    {
      season: 'Post-Monsoon (Oct - Nov)',
      destinations: ['Rajasthan', 'Gujarat', 'Maharashtra', 'Karnataka'],
      icon: 'fas fa-leaf',
      color: 'from-orange-400 to-red-400'
    }
  ];

  const budgetBasedSuggestions = [
    {
      range: 'Budget (₹10,000 - ₹25,000)',
      destinations: ['Rishikesh', 'Mcleod Ganj', 'Pushkar', 'Kasol'],
      icon: 'fas fa-wallet',
      tips: ['Choose hostels or budget hotels', 'Use public transport', 'Eat at local places']
    },
    {
      range: 'Mid-Range (₹25,000 - ₹50,000)',
      destinations: ['Goa', 'Kerala', 'Himachal Pradesh', 'Karnataka'],
      icon: 'fas fa-star',
      tips: ['Mix of hotels and resorts', 'Private transport options', 'Balanced dining choices']
    },
    {
      range: 'Luxury (₹50,000+)',
      destinations: ['Rajasthan Palaces', 'Luxury Resorts', 'Andaman', 'Kashmir'],
      icon: 'fas fa-crown',
      tips: ['Heritage hotels and resorts', 'Private tours and transfers', 'Fine dining experiences']
    }
  ];

  return (
    <div className="min-h-screen pt-20 pb-8 px-4">
      <div className="container mx-auto max-w-7xl">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <h1 className="text-3xl md:text-4xl font-bold gradient-text mb-4">
            Personalized Recommendations
          </h1>
          <p className="text-xl text-muted-foreground">
            Discover destinations tailored just for you, {state.user.name}
          </p>
        </motion.div>

        {/* Auth notice / query form */}
        {!authed ? (
          <div className="glass-card p-4 md:p-6 border border-white/10 mb-10">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
              <p className="text-sm text-muted-foreground">
                Login is required to get AI recommendations by mood and budget.
              </p>
              <div className="flex gap-2">
                <Link to="/login" className="px-4 py-2 rounded-md btn-travel text-sm font-medium">Login</Link>
                <Link to="/trip-planner" className="px-4 py-2 rounded-md btn-glass text-sm font-medium">Plan without login</Link>
              </div>
            </div>
          </div>
        ) : (
          <div className="glass-card p-4 md:p-6 border border-white/10 mb-10">
            <form onSubmit={onFetch} className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-sm mb-1">Mood</label>
                <input
                  value={mood}
                  onChange={(e) => setMood(e.target.value)}
                  placeholder="e.g., nature, history, adventure"
                  className="w-full rounded-md border border-white/10 bg-background/60 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm mb-1">Budget (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={budget}
                  onChange={(e) => setBudget(Number(e.target.value))}
                  className="w-full rounded-md border border-white/10 bg-background/60 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex items-end">
                <button type="submit" disabled={loading} className="w-full md:w-auto px-5 py-2 rounded-md bg-primary text-primary-foreground text-sm font-medium disabled:opacity-60">
                  {loading ? 'Loading…' : 'Get Recommendations'}
                </button>
              </div>
            </form>
            {error && (
              <div className="mt-3 rounded-md border border-red-500/30 bg-red-500/10 text-red-200 px-3 py-2 text-sm">{error}</div>
            )}
            {results.length > 0 && (
              <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                {results.map((item) => (
                  <div key={item.id} className="glass-card p-5 hover:border-primary/30 transition-all">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-lg font-semibold text-foreground">{item.name}</h3>
                      <span className="text-primary text-sm font-medium">₹{item.budget.toLocaleString()}</span>
                    </div>
                    <p className="text-xs text-muted-foreground mb-3 line-clamp-3">{item.description}</p>
                    <div className="flex flex-wrap gap-2 mb-3">
                      {item.matched_tags.map((t) => (
                        <span key={t} className="px-2 py-1 bg-primary/20 text-primary text-xs rounded-full">{t}</span>
                      ))}
                    </div>
                    <div className="text-sm text-muted-foreground">Score: <span className="text-foreground font-medium">{item.score}</span></div>
                  </div>
                ))}
              </div>
            )}
            {!loading && !error && hasFetched && results.length === 0 && (
              <div className="mt-4 text-sm text-muted-foreground">No recommendations found for the given mood/budget. Try a different mood like "nature" or adjust your budget.</div>
            )}
          </div>
        )}

        {/* Personalized Recommendations */}
        <section className="mb-16">
          <motion.h2
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="text-2xl font-semibold text-foreground mb-8 flex items-center"
          >
            <i className="fas fa-user-check text-primary mr-3"></i>
            Based on Your Preferences
          </motion.h2>

          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-8">
            {personalizedRecommendations.map((rec, index) => (
              <motion.div
                key={rec.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="glass-card overflow-hidden hover:border-primary/30 transition-all"
              >
                {/* Match Score Badge */}
                <div className="relative">
                  <img
                    src={rec.image}
                    alt={rec.destination}
                    className="w-full h-48 object-cover"
                  />
                  <div className="absolute top-4 right-4 bg-primary px-3 py-1 rounded-full">
                    <span className="text-primary-foreground text-sm font-bold">
                      {rec.matchScore}% Match
                    </span>
                  </div>
                  <div className="absolute bottom-4 left-4 bg-black/50 backdrop-blur-sm px-3 py-1 rounded-full">
                    <div className="flex items-center space-x-1">
                      <i className="fas fa-star text-yellow-400 text-xs"></i>
                      <span className="text-white text-xs">{rec.rating}</span>
                    </div>
                  </div>
                </div>

                <div className="p-6">
                  <div className="flex justify-between items-start mb-3">
                    <h3 className="text-lg font-semibold text-foreground">{rec.title}</h3>
                    <span className="text-primary font-semibold">{rec.budget}</span>
                  </div>
                  
                  <p className="text-muted-foreground mb-2">{rec.destination}</p>
                  <p className="text-sm text-muted-foreground mb-4">{rec.description}</p>

                  {/* Activities */}
                  <div className="mb-4">
                    <h4 className="text-sm font-medium text-foreground mb-2">Activities</h4>
                    <div className="flex flex-wrap gap-2">
                      {rec.activities.map((activity) => (
                        <span
                          key={activity}
                          className="px-2 py-1 bg-secondary/20 text-secondary text-xs rounded-full"
                        >
                          {activity}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Reasons */}
                  <div className="mb-6">
                    <h4 className="text-sm font-medium text-foreground mb-2">Why this matches you</h4>
                    <ul className="space-y-1">
                      {rec.reasons.map((reason, idx) => (
                        <li key={idx} className="text-xs text-muted-foreground flex items-center">
                          <i className="fas fa-check text-primary mr-2 text-xs"></i>
                          {reason}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link
                    to="/trip-planner"
                    state={{ destination: rec.destination }}
                    className="btn-travel w-full py-3 text-center"
                  >
                    Plan This Trip
                  </Link>
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Trending Destinations */}
        <section className="mb-16">
          <motion.h2
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="text-2xl font-semibold text-foreground mb-8 flex items-center"
          >
            <i className="fas fa-trending-up text-primary mr-3"></i>
            Trending Now
          </motion.h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {trendingDestinations.map((dest, index) => (
              <motion.div
                key={dest.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="glass-card overflow-hidden hover:border-primary/30 transition-all group cursor-pointer"
              >
                <div className="relative h-32">
                  <img
                    src={dest.image}
                    alt={dest.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute top-2 right-2 bg-success px-2 py-1 rounded-full">
                    <span className="text-success-foreground text-xs font-bold">
                      {dest.trend}
                    </span>
                  </div>
                </div>
                <div className="p-4">
                  <h3 className="font-semibold text-foreground mb-1">{dest.name}</h3>
                  <p className="text-sm text-muted-foreground">{dest.reason}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Seasonal Recommendations */}
        <section className="mb-16">
          <motion.h2
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="text-2xl font-semibold text-foreground mb-8 flex items-center"
          >
            <i className="fas fa-calendar-alt text-primary mr-3"></i>
            Best Time to Visit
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
                <div className={`w-16 h-16 bg-gradient-to-r ${season.color} rounded-full flex items-center justify-center mx-auto mb-4`}>
                  <i className={`${season.icon} text-2xl text-white`}></i>
                </div>
                <h3 className="font-semibold text-foreground mb-3">{season.season}</h3>
                <div className="space-y-2">
                  {season.destinations.map((dest) => (
                    <span
                      key={dest}
                      className="inline-block px-3 py-1 bg-white/10 text-muted-foreground text-sm rounded-full mr-2 mb-2"
                    >
                      {dest}
                    </span>
                  ))}
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Budget-Based Suggestions */}
        <section>
          <motion.h2
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="text-2xl font-semibold text-foreground mb-8 flex items-center"
          >
            <i className="fas fa-calculator text-primary mr-3"></i>
            Budget-Friendly Options
          </motion.h2>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {budgetBasedSuggestions.map((budget, index) => (
              <motion.div
                key={budget.range}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="glass-card p-6 hover:border-primary/30 transition-all"
              >
                <div className="flex items-center mb-4">
                  <div className="w-12 h-12 bg-gradient-to-r from-primary to-secondary rounded-lg flex items-center justify-center mr-4">
                    <i className={`${budget.icon} text-white`}></i>
                  </div>
                  <h3 className="font-semibold text-foreground">{budget.range}</h3>
                </div>

                <div className="mb-4">
                  <h4 className="text-sm font-medium text-foreground mb-2">Recommended Destinations</h4>
                  <div className="flex flex-wrap gap-2">
                    {budget.destinations.map((dest) => (
                      <span
                        key={dest}
                        className="px-2 py-1 bg-primary/20 text-primary text-xs rounded-full"
                      >
                        {dest}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="text-sm font-medium text-foreground mb-2">Money-Saving Tips</h4>
                  <ul className="space-y-1">
                    {budget.tips.map((tip, idx) => (
                      <li key={idx} className="text-xs text-muted-foreground flex items-start">
                        <i className="fas fa-lightbulb text-warning mr-2 text-xs mt-0.5 flex-shrink-0"></i>
                        {tip}
                      </li>
                    ))}
                  </ul>
                </div>
              </motion.div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};

export default Recommendations;