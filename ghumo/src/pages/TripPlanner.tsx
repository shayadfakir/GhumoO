import React, { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { toast } from '@/components/ui/sonner';
import {
  getMlRecommendations,
  getPersonalizedRecommendations,
  predictBudgetDetailed,
  optimizeItinerary,
  generateItinerary,
  recordInteraction,
  isLoggedIn,
  type MlRecommendItem,
  type DetailedBudgetResponse,
  type ItineraryPlan,
  type FullItinerary,
} from '@/lib/api';

const paceOptions = [
  { id: 'relaxed', label: 'Relaxed', desc: '2-3 stops/day • Leisurely pacing & ample free time', icon: 'fas fa-mug-hot' },
  { id: 'balanced', label: 'Balanced', desc: '3-4 stops/day • Optimal sightseeing, meals & comfort', icon: 'fas fa-compass' },
  { id: 'packed', label: 'Packed', desc: '4-6 stops/day • High-energy, see maximum landmarks', icon: 'fas fa-bolt' },
];

const activityOptions = [
  'Sightseeing', 'Heritage Tours', 'Food Walks', 'Trekking', 'Shopping',
  'Nature Photography', 'Spiritual', 'Water Sports', 'Museums & Art', 'Nightlife',
  'Boat Cruises', 'Wildlife Safari', 'Temple Darshan', 'Sunset Points'
];

const travelPreferences = [
  'Adventure', 'Nature', 'Culture', 'Beach', 'Mountains', 'History',
  'Food', 'Photography', 'Wildlife', 'Spiritual', 'Luxury', 'Budget'
];

interface DestinationOption {
  id: string;
  name: string;
  state: string;
  zone: 'himalayas' | 'royal' | 'spiritual' | 'nature' | 'coastal' | 'wildlife';
  image: string;
  bestSeason: string;
  estCostPerDay: string;
}

const PAN_INDIA_DESTINATIONS: DestinationOption[] = [
  // 🏔️ Himalayas & Snow
  {
    id: 'ladakh',
    name: 'Leh Ladakh',
    state: 'Ladakh',
    zone: 'himalayas',
    image: 'https://images.unsplash.com/photo-1605538883669-825200433431?w=500&h=350&fit=crop',
    bestSeason: 'May – Sep',
    estCostPerDay: '₹3,500',
  },
  {
    id: 'manali',
    name: 'Manali & Solang Valley',
    state: 'Himachal Pradesh',
    zone: 'himalayas',
    image: 'https://images.unsplash.com/photo-1544735716-392fe2489ffa?w=500&h=350&fit=crop',
    bestSeason: 'Mar – Jun & Dec – Jan',
    estCostPerDay: '₹2,600',
  },
  {
    id: 'kashmir',
    name: 'Srinagar & Gulmarg',
    state: 'Jammu & Kashmir',
    zone: 'himalayas',
    image: 'https://images.unsplash.com/photo-1598091383021-15ddea10925d?w=500&h=350&fit=crop',
    bestSeason: 'Apr – Oct & Dec – Feb',
    estCostPerDay: '₹3,800',
  },
  {
    id: 'rishikesh',
    name: 'Rishikesh Devbhoomi',
    state: 'Uttarakhand',
    zone: 'himalayas',
    image: 'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?w=500&h=350&fit=crop',
    bestSeason: 'Sep – Nov & Mar – May',
    estCostPerDay: '₹2,100',
  },

  // 🏰 Royal Forts & Palaces
  {
    id: 'jaipur',
    name: 'Jaipur — The Pink City',
    state: 'Rajasthan',
    zone: 'royal',
    image: 'https://images.unsplash.com/photo-1564507592333-c60657eea523?w=500&h=350&fit=crop',
    bestSeason: 'Oct – Mar',
    estCostPerDay: '₹2,400',
  },
  {
    id: 'udaipur',
    name: 'Udaipur — City of Lakes',
    state: 'Rajasthan',
    zone: 'royal',
    image: 'https://images.unsplash.com/photo-1599661046289-e31897846e41?w=500&h=350&fit=crop',
    bestSeason: 'Sep – Mar',
    estCostPerDay: '₹3,200',
  },
  {
    id: 'jodhpur',
    name: 'Jodhpur — The Blue City',
    state: 'Rajasthan',
    zone: 'royal',
    image: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=500&h=350&fit=crop',
    bestSeason: 'Oct – Mar',
    estCostPerDay: '₹2,500',
  },
  {
    id: 'jaisalmer',
    name: 'Jaisalmer Golden Fort & Thar',
    state: 'Rajasthan',
    zone: 'royal',
    image: 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?w=500&h=350&fit=crop',
    bestSeason: 'Nov – Feb',
    estCostPerDay: '₹2,800',
  },

  // 🕉️ Spiritual Ghats & Heritage
  {
    id: 'varanasi',
    name: 'Varanasi Ancient Ghats',
    state: 'Uttar Pradesh',
    zone: 'spiritual',
    image: 'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?w=500&h=350&fit=crop',
    bestSeason: 'Oct – Mar',
    estCostPerDay: '₹1,900',
  },
  {
    id: 'ayodhya',
    name: 'Ayodhya Shri Ram Mandir',
    state: 'Uttar Pradesh',
    zone: 'spiritual',
    image: 'https://images.unsplash.com/photo-1600100397608-f010f44e12c4?w=500&h=350&fit=crop',
    bestSeason: 'Oct – Mar',
    estCostPerDay: '₹1,800',
  },
  {
    id: 'hampi',
    name: 'Hampi Vijayanagara Ruins',
    state: 'Karnataka',
    zone: 'spiritual',
    image: 'https://images.unsplash.com/photo-1600100397608-f010f44e12c4?w=500&h=350&fit=crop',
    bestSeason: 'Oct – Feb',
    estCostPerDay: '₹2,200',
  },

  // 🌿 Misty Hills & Nature
  {
    id: 'munnar',
    name: 'Munnar Tea Plantations',
    state: 'Kerala',
    zone: 'nature',
    image: 'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=500&h=350&fit=crop',
    bestSeason: 'Sep – May',
    estCostPerDay: '₹2,900',
  },
  {
    id: 'coorg',
    name: 'Coorg Coffee Estates',
    state: 'Karnataka',
    zone: 'nature',
    image: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=500&h=350&fit=crop',
    bestSeason: 'Oct – Mar',
    estCostPerDay: '₹2,700',
  },
  {
    id: 'meghalaya',
    name: 'Shillong & Cherrapunji',
    state: 'Meghalaya',
    zone: 'nature',
    image: 'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=500&h=350&fit=crop',
    bestSeason: 'Oct – May',
    estCostPerDay: '₹3,100',
  },

  // 🏖️ Coastal & Islands
  {
    id: 'goa',
    name: 'Goa Beaches & Heritage',
    state: 'Goa',
    zone: 'coastal',
    image: 'https://images.unsplash.com/photo-1512343879784-a960bf40e4f2?w=500&h=350&fit=crop',
    bestSeason: 'Nov – Feb',
    estCostPerDay: '₹2,800',
  },
  {
    id: 'andaman',
    name: 'Andaman Havelock Island',
    state: 'Andaman & Nicobar',
    zone: 'coastal',
    image: 'https://images.unsplash.com/photo-1559827260-dc66d52bef19?w=500&h=350&fit=crop',
    bestSeason: 'Oct – May',
    estCostPerDay: '₹4,500',
  },

  // 🐅 Wildlife
  {
    id: 'corbett',
    name: 'Jim Corbett National Park',
    state: 'Uttarakhand',
    zone: 'wildlife',
    image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=500&h=350&fit=crop',
    bestSeason: 'Nov – Jun',
    estCostPerDay: '₹3,400',
  },
];

const STARTING_HUBS = [
  'Delhi', 'Mumbai', 'Bengaluru', 'Kolkata', 'Chennai', 'Hyderabad', 'Pune', 'Ahmedabad', 'Jaipur', 'Chandigarh'
];

const transportOptions = [
  { id: 'flight', label: 'Flight', icon: 'fas fa-plane', desc: 'Fastest for cross-country journeys' },
  { id: 'train', label: 'Train / Vande Bharat', icon: 'fas fa-train', desc: 'Scenic, budget-friendly & comfortable' },
  { id: 'car', label: 'Car / Road Trip', icon: 'fas fa-car', desc: 'Maximum flexibility & doorstep freedom' },
  { id: 'bus', label: 'Luxury Volvo Bus', icon: 'fas fa-bus', desc: 'Overnight transit between connected cities' },
];

const travelStyles = [
  { id: 'budget', label: 'Budget / Backpacker', desc: 'Hostels & homestays, local street food, public transit', mult: 0.75 },
  { id: 'standard', label: 'Comfortable / Balanced', desc: '3-star boutique hotels, cab transfers, mix of dining', mult: 1.0 },
  { id: 'luxury', label: 'Heritage / Luxury', desc: '5-star palace resorts, private chauffeur, fine royal dining', mult: 1.6 },
];

function buildHistoryTags(mood: string, prefs: string[]): string[] {
  const tags = new Set<string>();
  mood
    .trim()
    .toLowerCase()
    .split(/[\s,]+/)
    .filter(Boolean)
    .forEach((t) => tags.add(t));
  prefs.forEach((p) => tags.add(p.toLowerCase()));
  return [...tags];
}

const TripPlanner: React.FC = () => {
  const { state, actions } = useApp();
  const navigate = useNavigate();
  const location = useLocation();

  const [currentStep, setCurrentStep] = useState(1);
  const [selectedZone, setSelectedZone] = useState<string>('all');

  const [tripData, setTripData] = useState({
    startingLocation: location.state?.startingLocation || 'Delhi',
    destination: location.state?.destination || 'Jaipur',
    startDate: location.state?.startDate || new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
    endDate: location.state?.endDate || new Date(Date.now() + 12 * 86400000).toISOString().split('T')[0],
    travelers: location.state?.travelers || state.travelers || 2,
    budget: location.state?.budget || state.budget.total || 25000,
    preferences: state.preferences || ['Heritage', 'Culture', 'Photography'],
    preferredActivities: ['Sightseeing', 'Heritage Tours', 'Food Walks'],
    pace: 'balanced',
    transportMode: 'train',
    hotelStyle: 'standard',
    foodPreference: 'all',
    excludedPlaces: '',
  });

  const [mood, setMood] = useState<string>(state.historyTags[0] || 'heritage');

  // ML States
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiRecommendations, setAiRecommendations] = useState<MlRecommendItem[]>([]);

  const [budgetPredicting, setBudgetPredicting] = useState(false);
  const [predictedBudget, setPredictedBudget] = useState<DetailedBudgetResponse | null>(null);

  const [optimizingRoute, setOptimizingRoute] = useState(false);
  const [optimizedPlan, setOptimizedPlan] = useState<ItineraryPlan | null>(null);
  const [generatingItinerary, setGeneratingItinerary] = useState(false);

  // Dynamic Trip Duration & Nights
  const calculatedDays = useMemo(() => {
    if (!tripData.startDate || !tripData.endDate) return 5;
    const start = new Date(tripData.startDate).getTime();
    const end = new Date(tripData.endDate).getTime();
    const diff = Math.round((end - start) / (1000 * 3600 * 24));
    return Math.max(1, diff + 1);
  }, [tripData.startDate, tripData.endDate]);

  // Dynamic Seasonality Advisor based on Start Date Month
  const seasonalAdvice = useMemo(() => {
    if (!tripData.startDate) return null;
    const month = new Date(tripData.startDate).getMonth() + 1; // 1-12
    if ([11, 12, 1, 2].includes(month)) {
      return {
        badge: '❄️ Peak Winter Season',
        color: 'text-sky-400 border-sky-400/30 bg-sky-500/10',
        text: 'Crisp & sunny days across India. Perfect for Rajasthan palaces, Varanasi ghats, and coastal escapes. Heavy snow in Gulmarg & Manali.',
      };
    } else if ([3, 4, 5, 6].includes(month)) {
      return {
        badge: '☀️ Himalayan High Mountain Season',
        color: 'text-amber-400 border-amber-400/30 bg-amber-500/10',
        text: 'Optimal window for Leh Ladakh passes, Kashmir, and Manali. Plains and southern cities can be hot; hill stations provide cool relief.',
      };
    } else if ([7, 8, 9].includes(month)) {
      return {
        badge: '🌧️ Lush Green Monsoon Season',
        color: 'text-emerald-400 border-emerald-400/30 bg-emerald-500/10',
        text: 'Spectacular waterfalls and vibrant greenery in Munnar, Western Ghats, and Meghalaya. Exercise caution on high Himalayan mountain roads.',
      };
    } else {
      return {
        badge: '🍂 Festive Autumn Season',
        color: 'text-orange-400 border-orange-400/30 bg-orange-500/10',
        text: 'Golden post-monsoon weather. Major cultural celebrations (Diwali, Navratri, Durga Puja) and ideal wildlife safari conditions.',
      };
    }
  }, [tripData.startDate]);

  // Sync mood + preference tags to backend when logged in
  useEffect(() => {
    if (!isLoggedIn()) return;
    const tags = buildHistoryTags(mood, tripData.preferences);
    if (tags.length === 0) return;
    const timer = setTimeout(() => {
      actions.syncHistoryTags(tags);
    }, 600);
    return () => clearTimeout(timer);
  }, [mood, tripData.preferences, actions]);

  const steps = [
    { id: 1, title: 'Destinations', icon: 'fas fa-map-marker-alt' },
    { id: 2, title: 'Dates & Duration', icon: 'fas fa-calendar-alt' },
    { id: 3, title: 'Travelers & Style', icon: 'fas fa-users' },
    { id: 4, title: 'Budget & Transport', icon: 'fas fa-wallet' },
    { id: 5, title: 'Interests', icon: 'fas fa-heart' },
    { id: 6, title: 'AI Itinerary & Review', icon: 'fas fa-wand-magic-sparkles' },
  ];

  const handleNext = () => {
    if (currentStep < steps.length) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  // Duration Presets Helper
  const applyDurationPreset = (days: number) => {
    const today = tripData.startDate ? new Date(tripData.startDate) : new Date(Date.now() + 7 * 86400000);
    const end = new Date(today.getTime() + (days - 1) * 86400000);
    setTripData({
      ...tripData,
      startDate: today.toISOString().split('T')[0],
      endDate: end.toISOString().split('T')[0],
    });
    toast.success(`Set trip duration to ${days} Days (${days - 1} Nights)`);
  };

  const adjustEndDate = (daysToAdd: number) => {
    const currentEnd = new Date(tripData.endDate || tripData.startDate);
    const newEnd = new Date(currentEnd.getTime() + daysToAdd * 86400000);
    setTripData({
      ...tripData,
      endDate: newEnd.toISOString().split('T')[0],
    });
  };

  // Fetch ML Recommendations
  const fetchAiRecommendations = async () => {
    setAiError(null);
    setAiLoading(true);
    try {
      let data;
      if (isLoggedIn()) {
        data = await getPersonalizedRecommendations({
          mood: mood || tripData.preferences.join(' '),
          budget: tripData.budget,
        });
      } else {
        data = await getMlRecommendations({
          mood: mood || tripData.preferences.join(' '),
          budget: tripData.budget,
        });
      }
      setAiRecommendations(data.recommendations || []);
      if (data.recommendations?.length > 0) {
        toast.success(`Matched ${data.recommendations.length} AI destinations!`);
      }
    } catch (err: any) {
      setAiError(err?.message || 'Failed to fetch recommendations');
    } finally {
      setAiLoading(false);
    }
  };

  // Fetch ML Budget Forecast
  const fetchPredictedBudget = async () => {
    setBudgetPredicting(true);
    try {
      const month = tripData.startDate ? new Date(tripData.startDate).getMonth() + 1 : 12;
      const res = await predictBudgetDetailed({
        region: tripData.destination || 'Rajasthan',
        duration_days: calculatedDays,
        travelers: tripData.travelers,
        month,
        hotel_style: tripData.hotelStyle,
        transport_mode: tripData.transportMode,
        food_preference: tripData.foodPreference,
        num_destinations: 3,
      });
      setPredictedBudget(res);
      const predictedVal = Number(res.predicted_cost ?? 0);
      setTripData((prev) => ({ ...prev, budget: Math.round(predictedVal || prev.budget) }));
      toast.success(`ML estimated total budget: ₹${Math.round(predictedVal).toLocaleString('en-IN')}`);
    } catch (err: any) {
      toast.error(err?.message || 'Budget prediction failed');
    } finally {
      setBudgetPredicting(false);
    }
  };

  // Fetch OR-Tools Optimized Route
  const fetchOptimizedRoute = async () => {
    setOptimizingRoute(true);
    try {
      const res = await optimizeItinerary({
        destination: tripData.destination || 'Jaipur',
        duration_days: Math.min(calculatedDays, 7),
        transport_mode: tripData.transportMode || 'road',
      });
      setOptimizedPlan(res);
      toast.success(`Route solved with Google OR-Tools (~${Math.round(res.total_travel_km || 0)} km)`);
    } catch (err: any) {
      toast.error(err?.message || 'Route optimization failed');
    } finally {
      setOptimizingRoute(false);
    }
  };

  const handleSaveTrip = async () => {
    setGeneratingItinerary(true);
    try {
      const defaultDestination = tripData.destination || 'Jaipur';
      const defaultStart = tripData.startDate || new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];
      const defaultEnd = tripData.endDate || new Date(Date.now() + 12 * 86400000).toISOString().split('T')[0];

      const newTrip = {
        id: 'trip_' + Date.now(),
        destination: defaultDestination,
        startingLocation: tripData.startingLocation,
        startDate: defaultStart,
        endDate: defaultEnd,
        durationDays: calculatedDays,
        travelers: tripData.travelers,
        budget: tripData.budget,
        preferences: tripData.preferences,
        transportMode: tripData.transportMode,
        pace: tripData.pace,
        status: 'planned' as const,
        createdAt: new Date().toISOString(),
      };

      actions.addTrip(newTrip);

      recordInteraction({
        action: 'trip_create',
        destination: defaultDestination,
        tags: tripData.preferences,
      }).catch(() => {});

      let fullItinerary: FullItinerary | null = null;
      try {
        const excludedList = tripData.excludedPlaces
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

        fullItinerary = await generateItinerary({
          starting_location: tripData.startingLocation,
          destination: defaultDestination,
          startDate: defaultStart,
          endDate: defaultEnd,
          duration_days: calculatedDays,
          travelers: tripData.travelers,
          total_budget: tripData.budget,
          travel_interests: tripData.preferences,
          preferred_activities: tripData.preferredActivities,
          pace: tripData.pace,
          transport_mode: tripData.transportMode,
          excluded_places: excludedList,
        });
      } catch (genErr) {
        console.warn('Backend itinerary generation notice:', genErr);
      }

      toast.success('Trip created and AI itinerary optimized!');
      navigate('/trip-results', {
        state: {
          trip: newTrip,
          itinerary: fullItinerary,
          itineraryId: fullItinerary?.itinerary_id || fullItinerary?.id,
          optimizedPlan: optimizedPlan,
          predictedBudget: predictedBudget,
        },
      });
    } catch (err: any) {
      toast.error(err?.message || 'Failed to save trip');
    } finally {
      setGeneratingItinerary(false);
    }
  };

  const togglePreference = (pref: string) => {
    setTripData((prev) => {
      const exists = prev.preferences.includes(pref);
      const next = exists
        ? prev.preferences.filter((p) => p !== pref)
        : [...prev.preferences, pref];
      return { ...prev, preferences: next };
    });
  };

  const toggleActivity = (act: string) => {
    setTripData((prev) => {
      const exists = prev.preferredActivities.includes(act);
      const next = exists
        ? prev.preferredActivities.filter((a) => a !== act)
        : [...prev.preferredActivities, act];
      return { ...prev, preferredActivities: next };
    });
  };

  // Filtered destinations by cultural zone
  const filteredDestinations = useMemo(() => {
    if (selectedZone === 'all') return PAN_INDIA_DESTINATIONS;
    return PAN_INDIA_DESTINATIONS.filter((d) => d.zone === selectedZone);
  }, [selectedZone]);

  return (
    <div className="min-h-screen pt-20 pb-16 px-4">
      <div className="container mx-auto max-w-5xl">
        {/* Header */}
        <div className="text-center mb-8">
          <span className="inline-block px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-400 text-xs font-bold uppercase tracking-wider mb-2 border border-emerald-500/30">
            Interactive AI Travel Planner
          </span>
          <h1 className="text-3xl md:text-5xl font-black text-foreground tracking-tight mb-2">
            Plan Your Ideal Indian Journey
          </h1>
          <p className="text-muted-foreground text-xs md:text-sm max-w-xl mx-auto">
            Explore diverse Indian regions, forecast realistic travel expenses with GradientBoosting (96.3% accuracy), and solve optimal daily routes.
          </p>
        </div>

        {/* Step Progress Bar */}
        <div className="mb-8">
          <div className="flex justify-between items-center relative">
            <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-white/10 -translate-y-1/2 z-0" />
            <div
              className="absolute top-1/2 left-0 h-0.5 bg-emerald-400 -translate-y-1/2 z-0 transition-all duration-300"
              style={{ width: `${((currentStep - 1) / (steps.length - 1)) * 100}%` }}
            />
            {steps.map((s) => {
              const active = s.id === currentStep;
              const completed = s.id < currentStep;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setCurrentStep(s.id)}
                  className={`relative z-10 w-9 h-9 md:w-11 md:h-11 rounded-full flex items-center justify-center font-bold text-xs md:text-sm border-2 transition-all ${
                    active
                      ? 'bg-emerald-500 text-white border-emerald-400 shadow-lg shadow-emerald-500/30 scale-110'
                      : completed
                      ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500'
                      : 'bg-card text-muted-foreground border-white/10 hover:border-white/20'
                  }`}
                >
                  {completed ? <i className="fas fa-check text-xs" /> : <i className={`${s.icon} text-xs`} />}
                </button>
              );
            })}
          </div>
          <div className="text-center mt-3 text-xs font-semibold text-emerald-400">
            Step {currentStep} of {steps.length}: {steps[currentStep - 1].title}
          </div>
        </div>

        {/* Form Container */}
        <div className="glass-card p-6 md:p-8 rounded-2xl border border-white/10 shadow-2xl mb-8 min-h-[460px]">
          <AnimatePresence mode="wait">
            {/* STEP 1: PAN-INDIA DESTINATIONS */}
            {currentStep === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div>
                  <h3 className="text-xl font-bold text-foreground mb-1">Where are you traveling in India?</h3>
                  <p className="text-xs text-muted-foreground">Select your starting hub and explore iconic destinations across all Indian cultural zones</p>
                </div>

                {/* Starting Hub & Target Input */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-muted-foreground mb-1.5">
                      Starting City / Hub
                    </label>
                    <input
                      type="text"
                      value={tripData.startingLocation}
                      onChange={(e) => setTripData({ ...tripData, startingLocation: e.target.value })}
                      placeholder="e.g. Delhi, Mumbai, Bengaluru"
                      className="input-glass w-full text-sm font-medium"
                    />
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      <span className="text-[10px] text-muted-foreground self-center mr-1">Hubs:</span>
                      {STARTING_HUBS.slice(0, 6).map((hub) => (
                        <button
                          key={hub}
                          type="button"
                          onClick={() => setTripData({ ...tripData, startingLocation: hub })}
                          className={`px-2 py-0.5 rounded text-[10px] font-medium border transition-colors ${
                            tripData.startingLocation === hub
                              ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                              : 'bg-white/5 border-white/10 text-muted-foreground hover:text-white'
                          }`}
                        >
                          {hub}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-muted-foreground mb-1.5">
                      Selected Target Destination
                    </label>
                    <input
                      type="text"
                      value={tripData.destination}
                      onChange={(e) => setTripData({ ...tripData, destination: e.target.value })}
                      placeholder="e.g. Jaipur, Leh Ladakh, Varanasi, Munnar"
                      className="input-glass w-full text-sm font-bold text-emerald-400"
                    />
                    <span className="text-[11px] text-muted-foreground mt-1.5 block">
                      Choose from the curated cultural zones below or type any destination in India.
                    </span>
                  </div>
                </div>

                {/* Cultural Zone Filter Pills */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Explore India's Diverse Regions
                    </label>
                    <span className="text-[11px] text-emerald-400 font-medium">
                      Showing {filteredDestinations.length} Escapes
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2 mb-4">
                    {[
                      { id: 'all', label: 'All Pan-India', icon: 'fas fa-globe-asia' },
                      { id: 'himalayas', label: '🏔️ Himalayas & Snow', icon: 'fas fa-mountain' },
                      { id: 'royal', label: '🏰 Royal Forts & Palaces', icon: 'fas fa-crown' },
                      { id: 'spiritual', label: '🕉️ Sacred Ghats & Heritage', icon: 'fas fa-om' },
                      { id: 'nature', label: '🌿 Misty Hills & Tea', icon: 'fas fa-leaf' },
                      { id: 'coastal', label: '🏖️ Coastal & Islands', icon: 'fas fa-umbrella-beach' },
                      { id: 'wildlife', label: '🐅 Wildlife Safaris', icon: 'fas fa-paw' },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setSelectedZone(tab.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                          selectedZone === tab.id
                            ? 'bg-emerald-500 text-white border-emerald-400 shadow-md shadow-emerald-500/20'
                            : 'bg-white/5 border-white/10 text-muted-foreground hover:text-white hover:bg-white/10'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {/* Destination Cards Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-h-[290px] overflow-y-auto pr-1">
                    {filteredDestinations.map((dest) => {
                      const isSelected = tripData.destination === dest.name;
                      return (
                        <div
                          key={dest.id}
                          onClick={() => setTripData({ ...tripData, destination: dest.name })}
                          className={`rounded-xl border overflow-hidden cursor-pointer transition-all group ${
                            isSelected
                              ? 'border-emerald-400 bg-emerald-500/15 shadow-md shadow-emerald-500/20'
                              : 'border-white/10 bg-white/5 hover:border-white/20 hover:bg-white/10'
                          }`}
                        >
                          <div className="relative h-20 overflow-hidden">
                            <img
                              src={dest.image}
                              alt={dest.name}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                            />
                            {isSelected && (
                              <div className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[10px] shadow">
                                <i className="fas fa-check" />
                              </div>
                            )}
                            <div className="absolute bottom-1 left-1.5 bg-black/70 backdrop-blur-sm px-1.5 py-0.5 rounded text-[9px] font-medium text-white/90">
                              {dest.bestSeason}
                            </div>
                          </div>
                          <div className="p-2.5">
                            <h4 className="font-bold text-xs text-foreground truncate">{dest.name}</h4>
                            <div className="flex items-center justify-between text-[10px] text-muted-foreground mt-0.5">
                              <span>{dest.state}</span>
                              <span className="text-emerald-400 font-semibold">{dest.estCostPerDay}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            )}

            {/* STEP 2: DYNAMIC DATES, DURATION & LIVE SEASONALITY */}
            {currentStep === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xl font-bold text-foreground mb-1">When are you traveling?</h3>
                      <p className="text-xs text-muted-foreground">Select your dates or tap a duration preset to auto-calculate</p>
                    </div>
                    {/* Live Trip Duration Badge */}
                    <div className="px-3 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 font-bold text-xs flex items-center gap-1.5 shadow-sm">
                      <i className="fas fa-hourglass-half text-[11px]" />
                      <span>{calculatedDays} Days ({calculatedDays - 1} Nights)</span>
                    </div>
                  </div>
                </div>

                {/* Departure & Return Pickers */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-2">
                    <label className="block text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                      <i className="fas fa-calendar-alt text-emerald-400 text-xs" />
                      <span>Departure Date</span>
                    </label>
                    <input
                      type="date"
                      value={tripData.startDate}
                      onChange={(e) => {
                        const newStart = e.target.value;
                        let newEnd = tripData.endDate;
                        if (newEnd && newEnd < newStart) {
                          newEnd = newStart;
                        }
                        setTripData({ ...tripData, startDate: newStart, endDate: newEnd });
                      }}
                      className="input-glass w-full text-sm font-semibold"
                      min={new Date().toISOString().split('T')[0]}
                    />
                    <div className="flex items-center gap-1.5 pt-1">
                      <span className="text-[10px] text-muted-foreground">Quick shift:</span>
                      <button
                        type="button"
                        onClick={() => {
                          const today = new Date();
                          const nextSat = new Date();
                          nextSat.setDate(today.getDate() + ((6 - today.getDay() + 7) % 7 || 7));
                          const sun = new Date(nextSat);
                          sun.setDate(nextSat.getDate() + 2);
                          setTripData({
                            ...tripData,
                            startDate: nextSat.toISOString().split('T')[0],
                            endDate: sun.toISOString().split('T')[0],
                          });
                        }}
                        className="px-2 py-0.5 rounded text-[10px] bg-white/5 border border-white/10 text-muted-foreground hover:text-white"
                      >
                        Next Weekend
                      </button>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-2">
                    <label className="block text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                      <i className="fas fa-calendar-check text-emerald-400 text-xs" />
                      <span>Return Date</span>
                    </label>
                    <input
                      type="date"
                      value={tripData.endDate}
                      onChange={(e) => setTripData({ ...tripData, endDate: e.target.value })}
                      className="input-glass w-full text-sm font-semibold"
                      min={tripData.startDate || new Date().toISOString().split('T')[0]}
                    />
                    <div className="flex items-center gap-1.5 pt-1">
                      <span className="text-[10px] text-muted-foreground">Add:</span>
                      {[
                        { label: '+1 Day', days: 1 },
                        { label: '+2 Days', days: 2 },
                        { label: '+1 Week', days: 7 },
                      ].map((btn) => (
                        <button
                          key={btn.label}
                          type="button"
                          onClick={() => adjustEndDate(btn.days)}
                          className="px-2 py-0.5 rounded text-[10px] bg-white/5 border border-white/10 text-muted-foreground hover:text-white"
                        >
                          {btn.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Seasonality & Weather Advisor Box */}
                {seasonalAdvice && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`p-3.5 rounded-xl border flex items-start gap-3 text-xs ${seasonalAdvice.color}`}
                  >
                    <div className="shrink-0 mt-0.5">
                      <i className="fas fa-cloud-sun text-base" />
                    </div>
                    <div>
                      <span className="font-bold block mb-0.5">{seasonalAdvice.badge}</span>
                      <p className="opacity-90 leading-relaxed text-[11px]">{seasonalAdvice.text}</p>
                    </div>
                  </motion.div>
                )}

                {/* Dynamic Duration Presets */}
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-3 uppercase tracking-wider">
                    Quick Duration Presets
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                    {[
                      { label: 'Weekend Getaway', days: 3, icon: 'fas fa-bolt', tag: 'Fast Escape' },
                      { label: '5-Day Classic', days: 5, icon: 'fas fa-compass', tag: 'Top Landmarks' },
                      { label: '1-Week Explorer', days: 7, icon: 'fas fa-route', tag: 'Full Circuit' },
                      { label: '10-Day Expedition', days: 10, icon: 'fas fa-mountain', tag: 'Deep Discovery' },
                      { label: 'Royal 2-Week', days: 14, icon: 'fas fa-crown', tag: 'Grand Tour' },
                    ].map((preset) => {
                      const isSelected = calculatedDays === preset.days;
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => applyDurationPreset(preset.days)}
                          className={`p-3.5 rounded-xl border text-left transition-all group flex flex-col justify-between ${
                            isSelected
                              ? 'bg-emerald-500/20 border-emerald-400 shadow-md shadow-emerald-500/20'
                              : 'bg-white/5 border-white/10 hover:border-white/20 hover:bg-white/10'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between mb-2">
                              <i className={`${preset.icon} text-xs ${isSelected ? 'text-emerald-400' : 'text-muted-foreground'}`} />
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white/10 text-muted-foreground">
                                {preset.tag}
                              </span>
                            </div>
                            <div className="font-bold text-xs text-foreground group-hover:text-emerald-400 transition-colors">
                              {preset.label}
                            </div>
                          </div>
                          <div className="text-[11px] font-semibold text-emerald-400 mt-2">
                            {preset.days} Days / {preset.days - 1} Nights
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            )}

            {/* STEP 3: TRAVELERS & STYLE */}
            {currentStep === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div>
                  <h3 className="text-xl font-bold text-foreground mb-1">Travelers & Accommodation Style</h3>
                  <p className="text-xs text-muted-foreground">Tailor recommendations to your travel group dynamics</p>
                </div>

                {/* Travelers Counter */}
                <div className="p-4 rounded-xl bg-white/5 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-muted-foreground">Number of Travelers</label>
                    <span className="text-xs text-muted-foreground">
                      {tripData.travelers === 1
                        ? '🎒 Solo Traveler'
                        : tripData.travelers === 2
                        ? '👫 Couple / Duo'
                        : tripData.travelers <= 4
                        ? '👥 Friends Squad'
                        : '👨‍👩‍👧‍👦 Family / Large Group'}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setTripData({ ...tripData, travelers: Math.max(1, tripData.travelers - 1) })}
                      className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 hover:bg-white/20 text-lg font-bold flex items-center justify-center transition-colors"
                    >
                      -
                    </button>
                    <span className="text-2xl font-black text-emerald-400 w-12 text-center">
                      {tripData.travelers}
                    </span>
                    <button
                      type="button"
                      onClick={() => setTripData({ ...tripData, travelers: Math.min(20, tripData.travelers + 1) })}
                      className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 hover:bg-white/20 text-lg font-bold flex items-center justify-center transition-colors"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Accommodation Style */}
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-3 uppercase tracking-wider">
                    Accommodation Tier
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {travelStyles.map((style) => {
                      const isSelected = tripData.hotelStyle === style.id;
                      return (
                        <button
                          key={style.id}
                          type="button"
                          onClick={() => setTripData({ ...tripData, hotelStyle: style.id })}
                          className={`p-4 rounded-xl border text-left transition-all ${
                            isSelected
                              ? 'bg-emerald-500/15 border-emerald-400 shadow-md shadow-emerald-500/20'
                              : 'bg-white/5 border-white/10 text-muted-foreground hover:bg-white/10'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-bold text-sm text-foreground">{style.label}</span>
                            {isSelected && <i className="fas fa-check-circle text-emerald-400 text-xs" />}
                          </div>
                          <div className="text-xs text-muted-foreground leading-relaxed">{style.desc}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Travel Pace Selector */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Itinerary Sightseeing Pace
                    </label>
                    <span className="text-[11px] text-emerald-400 font-bold uppercase">{tripData.pace}</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {paceOptions.map((p) => {
                      const isSelected = tripData.pace === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setTripData({ ...tripData, pace: p.id })}
                          className={`p-3.5 rounded-xl border text-left transition-all ${
                            isSelected
                              ? 'bg-emerald-500/15 border-emerald-400 shadow-md shadow-emerald-500/20'
                              : 'bg-white/5 border-white/10 text-muted-foreground hover:bg-white/10'
                          }`}
                        >
                          <div className="flex items-center gap-2 font-bold text-xs text-foreground mb-1">
                            <i className={`${p.icon} text-emerald-400`} />
                            <span>{p.label}</span>
                          </div>
                          <div className="text-[11px] text-muted-foreground">{p.desc}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            )}

            {/* STEP 4: BUDGET & TRANSPORT */}
            {currentStep === 4 && (
              <motion.div
                key="step4"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div>
                  <h3 className="text-xl font-bold text-foreground mb-1">Estimated Budget & Transport</h3>
                  <p className="text-xs text-muted-foreground">Configure your expected budget and primary transit mode</p>
                </div>

                {/* Target Trip Budget Slider */}
                <div className="p-5 rounded-xl bg-white/5 border border-white/10 space-y-3">
                  <div className="flex justify-between items-center">
                    <label className="text-xs font-semibold text-muted-foreground">Target Trip Budget (Total)</label>
                    <span className="text-2xl font-black text-emerald-400">
                      ₹{tripData.budget.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={6000}
                    max={180000}
                    step={2000}
                    value={tripData.budget}
                    onChange={(e) => setTripData({ ...tripData, budget: Number(e.target.value) })}
                    className="w-full accent-emerald-500 h-2 bg-white/10 rounded-lg cursor-pointer"
                  />
                  <div className="flex justify-between text-[11px] text-muted-foreground">
                    <span>₹6,000 (Backpacker)</span>
                    <span>₹40,000 (Balanced Mid-Range)</span>
                    <span>₹180,000+ (Royal Luxury)</span>
                  </div>
                  <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs text-muted-foreground">
                    <span>Avg per person: <strong>₹{Math.round(tripData.budget / Math.max(1, tripData.travelers)).toLocaleString('en-IN')}</strong></span>
                    <span>Avg per day: <strong>₹{Math.round(tripData.budget / Math.max(1, calculatedDays)).toLocaleString('en-IN')}</strong></span>
                  </div>
                </div>

                {/* Transport Mode Cards */}
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-3 uppercase tracking-wider">
                    Preferred Mode of Transit
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {transportOptions.map((t) => {
                      const isSelected = tripData.transportMode === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setTripData({ ...tripData, transportMode: t.id })}
                          className={`p-3.5 rounded-xl border text-left transition-all ${
                            isSelected
                              ? 'bg-emerald-500/20 border-emerald-400 text-white shadow-md shadow-emerald-500/20'
                              : 'bg-white/5 border-white/10 text-muted-foreground hover:bg-white/10 hover:text-white'
                          }`}
                        >
                          <i className={`${t.icon} text-lg mb-2 text-emerald-400 block`} />
                          <div className="text-xs font-bold text-foreground mb-0.5">{t.label}</div>
                          <div className="text-[10px] text-muted-foreground">{t.desc}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            )}

            {/* STEP 5: INTERESTS & VIBES */}
            {currentStep === 5 && (
              <motion.div
                key="step5"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div>
                  <h3 className="text-xl font-bold text-foreground mb-1">Travel Interests & Cultural Vibes</h3>
                  <p className="text-xs text-muted-foreground">Our semantic TF-IDF recommender uses these tags to select matching landmarks</p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-2">Travel Mood Prompt</label>
                  <input
                    type="text"
                    value={mood}
                    onChange={(e) => setMood(e.target.value)}
                    placeholder="e.g. ancient fort courtyards, mountain passes, local street food"
                    className="input-glass w-full text-sm"
                  />
                </div>

                {/* Travel Interests Chips */}
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-3 uppercase tracking-wider">
                    Core Interests
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {travelPreferences.map((pref) => {
                      const selected = tripData.preferences.includes(pref);
                      return (
                        <button
                          key={pref}
                          type="button"
                          onClick={() => togglePreference(pref)}
                          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                            selected
                              ? 'bg-emerald-500 text-white border-emerald-400 shadow-md shadow-emerald-500/20'
                              : 'bg-white/5 text-muted-foreground border-white/10 hover:border-white/30 hover:text-white'
                          }`}
                        >
                          <i className={`fas ${selected ? 'fa-check' : 'fa-plus'} mr-1.5 text-[10px]`} />
                          {pref}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Preferred Activities */}
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-3 uppercase tracking-wider">
                    Specific Sightseeing Activities
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {activityOptions.map((act) => {
                      const selected = tripData.preferredActivities.includes(act);
                      return (
                        <button
                          key={act}
                          type="button"
                          onClick={() => toggleActivity(act)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                            selected
                              ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                              : 'bg-white/5 text-muted-foreground border-white/10 hover:bg-white/10 hover:text-white'
                          }`}
                        >
                          <i className={`fas ${selected ? 'fa-check-circle' : 'fa-circle'} mr-1.5 text-[9px]`} />
                          {act}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Excluded Places */}
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1.5">
                    Places to Exclude (Optional)
                  </label>
                  <input
                    type="text"
                    value={tripData.excludedPlaces}
                    onChange={(e) => setTripData({ ...tripData, excludedPlaces: e.target.value })}
                    placeholder="e.g. Amber Fort (if already visited)"
                    className="input-glass w-full text-xs"
                  />
                  <span className="text-[11px] text-muted-foreground mt-1 block">
                    The TSP optimizer will exclude these attractions from the daily tour schedule.
                  </span>
                </div>
              </motion.div>
            )}

            {/* STEP 6: AI REVIEW & ROUTE GENERATION */}
            {currentStep === 6 && (
              <motion.div
                key="step6"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div>
                  <h3 className="text-xl font-bold text-foreground mb-1">AI Review & Route Optimization</h3>
                  <p className="text-xs text-muted-foreground">Verify your trip plan and trigger machine learning optimization</p>
                </div>

                {/* Summary Card */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white/5 p-4 rounded-xl border border-white/10 text-xs">
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase">Destination</span>
                    <strong className="text-foreground text-sm">{tripData.destination}</strong>
                    <span className="text-[10px] text-muted-foreground block">From: {tripData.startingLocation}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase">Duration</span>
                    <strong className="text-foreground text-sm">{calculatedDays} Days</strong>
                    <span className="text-[10px] text-muted-foreground block">{calculatedDays - 1} Nights</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase">Travelers</span>
                    <strong className="text-foreground text-sm">{tripData.travelers} Pax</strong>
                    <span className="text-[10px] text-muted-foreground block">{tripData.hotelStyle}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase">Target Budget</span>
                    <strong className="text-emerald-400 text-sm">₹{tripData.budget.toLocaleString('en-IN')}</strong>
                    <span className="text-[10px] text-muted-foreground block">Transit: {tripData.transportMode}</span>
                  </div>
                </div>

                {/* AI Tools Bar */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={fetchAiRecommendations}
                    disabled={aiLoading}
                    className="btn-glass p-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 hover:border-emerald-500/50"
                  >
                    <i className={`fas ${aiLoading ? 'fa-spinner fa-spin' : 'fa-sparkles'} text-emerald-400`} />
                    <span>{aiLoading ? 'Matching...' : 'Match AI Places'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={fetchPredictedBudget}
                    disabled={budgetPredicting}
                    className="btn-glass p-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 hover:border-emerald-500/50"
                  >
                    <i className={`fas ${budgetPredicting ? 'fa-spinner fa-spin' : 'fa-calculator'} text-emerald-400`} />
                    <span>{budgetPredicting ? 'Predicting...' : 'ML Cost Forecast'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={fetchOptimizedRoute}
                    disabled={optimizingRoute}
                    className="btn-glass p-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 hover:border-blue-500/50"
                  >
                    <i className={`fas ${optimizingRoute ? 'fa-spinner fa-spin' : 'fa-route'} text-blue-400`} />
                    <span>{optimizingRoute ? 'Optimizing...' : 'OR-Tools TSP Solver'}</span>
                  </button>
                </div>

                {/* Predicted Cost Breakdown Box */}
                {predictedBudget && (
                  <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-emerald-300 uppercase tracking-wider flex items-center gap-1.5">
                        <i className="fas fa-check-circle" />
                        ML Cost Breakdown ({predictedBudget.model_name || 'Ensemble'})
                      </span>
                      <span className="text-base font-extrabold text-emerald-400">
                        ₹{Math.round(predictedBudget.predicted_cost ?? 0).toLocaleString('en-IN')}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                      <div className="p-2 rounded bg-black/30">
                        <span className="text-muted-foreground block text-[10px]">Stay</span>
                        <strong>₹{Math.round(predictedBudget.breakdown?.accommodation ?? 0).toLocaleString('en-IN')}</strong>
                      </div>
                      <div className="p-2 rounded bg-black/30">
                        <span className="text-muted-foreground block text-[10px]">Food</span>
                        <strong>₹{Math.round(predictedBudget.breakdown?.food ?? 0).toLocaleString('en-IN')}</strong>
                      </div>
                      <div className="p-2 rounded bg-black/30">
                        <span className="text-muted-foreground block text-[10px]">Transit</span>
                        <strong>₹{Math.round(predictedBudget.breakdown?.transportation ?? 0).toLocaleString('en-IN')}</strong>
                      </div>
                      <div className="p-2 rounded bg-black/30">
                        <span className="text-muted-foreground block text-[10px]">Activities</span>
                        <strong>₹{Math.round(predictedBudget.breakdown?.activities ?? 0).toLocaleString('en-IN')}</strong>
                      </div>
                    </div>
                  </div>
                )}

                {/* Optimized Route Preview Box */}
                {optimizedPlan && (
                  <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/30 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-blue-300 uppercase tracking-wider flex items-center gap-1.5">
                        <i className="fas fa-route" />
                        Optimized {optimizedPlan.duration_days}-Day Itinerary
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {optimizedPlan.total_destinations} Attractions • ~{optimizedPlan.total_travel_km} km
                      </span>
                    </div>

                    <div className="space-y-2">
                      {(optimizedPlan.itinerary || []).map((day) => (
                        <div key={day.day} className="text-xs p-2.5 rounded bg-black/30 flex items-center justify-between">
                          <div>
                            <span className="font-bold text-emerald-400 mr-2">Day {day.day}:</span>
                            <span className="text-foreground">
                              {(day.places || []).map((a) => a.name).join(' → ') || 'Leisure exploration'}
                            </span>
                          </div>
                          <span className="text-muted-foreground text-[11px] shrink-0 ml-2">
                            {day.total_active_hours}h active
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Navigation Controls */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={handlePrevious}
            disabled={currentStep === 1}
            className={`btn-glass px-6 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 ${
              currentStep === 1 ? 'opacity-40 cursor-not-allowed' : ''
            }`}
          >
            <i className="fas fa-arrow-left" />
            <span>Back</span>
          </button>

          {currentStep === steps.length ? (
            <button
              type="button"
              onClick={handleSaveTrip}
              disabled={generatingItinerary}
              className="btn-travel px-8 py-3 rounded-xl text-xs font-bold tracking-wide shadow-lg shadow-emerald-500/30 flex items-center gap-2"
            >
              <i className={`fas ${generatingItinerary ? 'fa-spinner fa-spin' : 'fa-wand-magic-sparkles'}`} />
              <span>{generatingItinerary ? 'Optimizing AI Itinerary...' : 'Confirm & Generate Final Trip'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleNext}
              className="btn-travel px-6 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2"
            >
              <span>Next Step</span>
              <i className="fas fa-arrow-right" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default TripPlanner;
