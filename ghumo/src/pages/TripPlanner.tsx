import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { toast } from '@/components/ui/sonner';
import { getRecommendations, isLoggedIn, type RecommendItem } from '@/lib/api';

const travelPreferences = [
  'Adventure', 'Nature', 'Culture', 'Beach', 'Mountains', 'History',
  'Food', 'Photography', 'Wildlife', 'Spiritual', 'Luxury', 'Budget'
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
  const [currentStep, setCurrentStep] = useState(1);
  const [tripData, setTripData] = useState({
    destination: '',
    startDate: '',
    endDate: '',
    travelers: state.travelers,
    budget: state.budget.total,
    preferences: state.preferences,
    tripType: 'leisure'
  });
  const [mood, setMood] = useState<string>(state.historyTags[0] || 'nature');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiResults, setAiResults] = useState<RecommendItem[]>([]);

  // Travelers by category for the Travelers step UI
  const [travCats, setTravCats] = useState<{ adults: number; seniors: number; children: number; aloneActive: boolean }>(
    {
      adults: Math.max(0, Number(state.travelers) || 0),
      seniors: 0,
      children: 0,
      aloneActive: false,
    }
  );

  // Keep total travelers in sync with category selections
  useEffect(() => {
    const total = travCats.aloneActive ? 1 : (travCats.adults + travCats.seniors + travCats.children);
    setTripData((prev) => ({ ...prev, travelers: Math.max(1, total) }));
  }, [travCats]);

  // Pre-fill mood & preferences from saved history tags (after login)
  useEffect(() => {
    if (state.historyTags.length === 0) return;
    setMood(state.historyTags[0]);
    const prefLabels = travelPreferences.filter((p) =>
      state.historyTags.includes(p.toLowerCase())
    );
    if (prefLabels.length > 0) {
      setTripData((prev) => ({ ...prev, preferences: prefLabels }));
    }
  }, [state.historyTags]);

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

  // Keep global budget in sync for recommendation defaults
  useEffect(() => {
    if (tripData.budget > 0) {
      actions.setBudget({ total: tripData.budget });
    }
  }, [tripData.budget, actions]);

  const steps = [
    { id: 1, title: 'Destination', icon: 'fas fa-map-marker-alt' },
    { id: 2, title: 'Dates', icon: 'fas fa-calendar' },
    { id: 3, title: 'Travelers', icon: 'fas fa-users' },
    { id: 4, title: 'Budget', icon: 'fas fa-wallet' },
    { id: 5, title: 'Preferences', icon: 'fas fa-heart' },
    { id: 6, title: 'Review', icon: 'fas fa-check-circle' }
  ];

  // Mark steps as "filled" if their entity has a value (even if not visited yet)
  const isStepFilled = (stepTitle: string): boolean => {
    switch (stepTitle) {
      case 'Destination':
        return !!tripData.destination?.trim();
      case 'Dates':
        return !!tripData.startDate && !!tripData.endDate;
      case 'Travelers':
        return (tripData.travelers || 0) > 0;
      case 'Budget':
        return (tripData.budget || 0) > 0;
      case 'Preferences':
        return Array.isArray(tripData.preferences) && tripData.preferences.length > 0;
      case 'Review':
        return false; // do NOT mark Review as filled by default
      default:
        return false;
    }
  };

  const popularDestinations = [
    'Goa', 'Kerala', 'Rajasthan', 'Himachal Pradesh', 'Kashmir', 'Ladakh',
    'Andaman', 'Sikkim', 'Uttarakhand', 'Tamil Nadu', 'Karnataka', 'Meghalaya'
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

  const handleSaveTrip = async () => {
    // Provide safe defaults so filling everything is NOT compulsory
    const today = new Date();
    const defaultStart = (tripData.startDate && !Number.isNaN(Date.parse(tripData.startDate)))
      ? tripData.startDate
      : new Date(today).toISOString().split('T')[0];
    const defaultEnd = (tripData.endDate && !Number.isNaN(Date.parse(tripData.endDate)))
      ? tripData.endDate
      : new Date(today.getTime() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const defaultDestination = tripData.destination?.trim() || 'To Be Decided';
    const defaultTravelers = tripData.travelers && tripData.travelers > 0 ? tripData.travelers : 1;
    const defaultBudget = tripData.budget && tripData.budget > 0 ? tripData.budget : 10000;
    const defaultPrefs = Array.isArray(tripData.preferences) ? tripData.preferences : [];

    try {
      const newTrip = await actions.addTrip({
        destination: defaultDestination,
        startDate: defaultStart,
        endDate: defaultEnd,
        travelers: defaultTravelers,
        budget: defaultBudget,
        preferences: defaultPrefs,
        status: 'planned',
        image: `https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=400&h=300&fit=crop`,
      });
      toast.success('Trip saved successfully!');
      navigate('/trip-results', { state: { trip: newTrip } });
    } catch (err: unknown) {
      toast.error((err as Error)?.message || 'Failed to save trip');
    }
  };

  // Make all steps optional to reduce friction
  const canProceed = () => true;

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-6">
            <h3 className="text-2xl font-semibold text-center text-foreground">
              Where do you want to go?
            </h3>
            
            <input
              type="text"
              placeholder="Enter destination"
              value={tripData.destination}
              onChange={(e) => setTripData({...tripData, destination: e.target.value})}
              className="input-glass w-full text-lg"
            />
            
            <div>
              <h4 className="text-lg font-medium text-foreground mb-4">Popular Destinations</h4>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {popularDestinations.map(dest => (
                  <button
                    key={dest}
                    className={`p-3 rounded-lg border transition-all ${
                      tripData.destination === dest
                        ? 'border-primary bg-primary/20 text-primary'
                        : 'border-white/10 bg-white/5 text-muted-foreground hover:border-primary/50 hover:text-foreground'
                    }`}
                    onClick={() => setTripData({...tripData, destination: dest})}
                  >
                    {dest}
                  </button>
                ))}
              </div>
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-6">
            <h3 className="text-2xl font-semibold text-center text-foreground">
              When are you traveling?
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">
                  Start Date
                </label>
                <input
                  type="date"
                  value={tripData.startDate}
                  onChange={(e) => setTripData({...tripData, startDate: e.target.value})}
                  className="input-glass w-full"
                  min={new Date().toISOString().split('T')[0]}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">
                  End Date
                </label>
                <input
                  type="date"
                  value={tripData.endDate}
                  onChange={(e) => setTripData({...tripData, endDate: e.target.value})}
                  className="input-glass w-full"
                  min={tripData.startDate || new Date().toISOString().split('T')[0]}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              {['Weekend', 'Week', 'Month'].map((duration) => (
                <button
                  key={duration}
                  className="btn-glass p-4 text-center"
                  onClick={() => {
                    const today = new Date();
                    const start = new Date(today);
                    let end = new Date(today);
                    
                    if (duration === 'Weekend') {
                      end.setDate(today.getDate() + 3);
                    } else if (duration === 'Week') {
                      end.setDate(today.getDate() + 7);
                    } else {
                      end.setMonth(today.getMonth() + 1);
                    }
                    
                    setTripData({
                      ...tripData,
                      startDate: start.toISOString().split('T')[0],
                      endDate: end.toISOString().split('T')[0]
                    });
                  }}
                >
                  <i className="fas fa-calendar block mb-2 text-white"></i>
                  {duration}
                </button>
              ))}
            </div>
          </div>
        );

      case 3:
        return (
          <div className="space-y-6">
            <h3 className="text-2xl font-semibold text-center text-foreground">
              How many travelers?
            </h3>

            {/* Total display */}
            <div className="text-center">
              <div className="text-4xl font-bold text-primary mb-1">{tripData.travelers}</div>
              <div className="text-muted-foreground mb-4">
                {tripData.travelers === 1 ? 'Traveler' : 'Travelers'} total
              </div>
            </div>

            {/* Four category boxes: Alone, Adults, Seniors, Children */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {/* Alone: quick set to exactly 1 adult */}
              <button
                className={`p-4 rounded-lg border transition-all flex flex-col items-center ${
                  travCats.aloneActive
                    ? 'border-primary bg-primary/20 text-primary'
                    : 'border-white/10 bg-white/5 hover:border-primary/50'
                }`}
                onClick={() => {
                  setTravCats({ adults: 1, seniors: 0, children: 0, aloneActive: true });
                }}
              >
                <i className="fas fa-user-check block mb-2"></i>
                Alone
              </button>

              {/* Adults */}
              <button
                className={`p-4 rounded-lg border transition-all flex flex-col items-center ${
                  !travCats.aloneActive && travCats.adults > 0
                    ? 'border-primary bg-primary/20 text-primary'
                    : 'border-white/10 bg-white/5 hover:border-primary/50'
                }`}
                onClick={() => {
                  setTravCats((prev) => ({ ...prev, aloneActive: false, adults: Math.min(20, prev.adults + 1) }));
                }}
              >
                <i className="fas fa-user block mb-1"></i>
                <span className="font-medium">Adults</span>
                <span className="text-xs opacity-80">{travCats.aloneActive ? 0 : travCats.adults}</span>
              </button>

              {/* Seniors */}
              <button
                className={`p-4 rounded-lg border transition-all flex flex-col items-center ${
                  !travCats.aloneActive && travCats.seniors > 0
                    ? 'border-primary bg-primary/20 text-primary'
                    : 'border-white/10 bg-white/5 hover:border-primary/50'
                }`}
                onClick={() => {
                  setTravCats((prev) => ({ ...prev, aloneActive: false, seniors: Math.min(20, prev.seniors + 1) }));
                }}
              >
                <i className="fas fa-user-tie block mb-1"></i>
                <span className="font-medium">Seniors</span>
                <span className="text-xs opacity-80">{travCats.aloneActive ? 0 : travCats.seniors}</span>
              </button>

              {/* Children */}
              <button
                className={`p-4 rounded-lg border transition-all flex flex-col items-center ${
                  !travCats.aloneActive && travCats.children > 0
                    ? 'border-primary bg-primary/20 text-primary'
                    : 'border-white/10 bg-white/5 hover:border-primary/50'
                }`}
                onClick={() => {
                  setTravCats((prev) => ({ ...prev, aloneActive: false, children: Math.min(20, prev.children + 1) }));
                }}
              >
                <i className="fas fa-child block mb-1"></i>
                <span className="font-medium">Children</span>
                <span className="text-xs opacity-80">{travCats.aloneActive ? 0 : travCats.children}</span>
              </button>
            </div>

            {/* Small controls to reset or decrement (optional) */}
            <div className="flex justify-center gap-3 mt-2">
              <button
                className="px-3 py-1 rounded-md border border-white/10 hover:border-primary/50 text-xs"
                onClick={() => setTravCats({ adults: 0, seniors: 0, children: 0, aloneActive: false })}
              >
                Reset
              </button>
              <button
                className="px-3 py-1 rounded-md border border-white/10 hover:border-primary/50 text-xs"
                onClick={() => setTravCats((p) => ({ ...p, aloneActive: false, adults: Math.max(0, p.adults - 1) }))}
              >
                - Adult
              </button>
              <button
                className="px-3 py-1 rounded-md border border-white/10 hover:border-primary/50 text-xs"
                onClick={() => setTravCats((p) => ({ ...p, aloneActive: false, seniors: Math.max(0, p.seniors - 1) }))}
              >
                - Senior
              </button>
              <button
                className="px-3 py-1 rounded-md border border-white/10 hover:border-primary/50 text-xs"
                onClick={() => setTravCats((p) => ({ ...p, aloneActive: false, children: Math.max(0, p.children - 1) }))}
              >
                - Child
              </button>
            </div>
          </div>
        );

      case 4:
        return (
          <div className="space-y-6">
            <h3 className="text-2xl font-semibold text-center text-foreground">
              What's your budget?
            </h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">
                  Total Budget: ₹{tripData.budget.toLocaleString()}
                </label>
                <input
                  type="range"
                  min="5000"
                  max="200000"
                  step="5000"
                  value={tripData.budget}
                  onChange={(e) => setTripData({...tripData, budget: parseInt(e.target.value)})}
                  className="w-full"
                />
              </div>
              
              <input
                type="number"
                placeholder="Enter custom amount"
                value={tripData.budget}
                onChange={(e) => setTripData({...tripData, budget: parseInt(e.target.value) || 0})}
                className="input-glass w-full"
              />
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'Budget', amount: 15000, icon: 'fas fa-wallet' },
                { label: 'Standard', amount: 35000, icon: 'fas fa-star' },
                { label: 'Premium', amount: 75000, icon: 'fas fa-crown' },
                { label: 'Luxury', amount: 150000, icon: 'fas fa-gem' }
              ].map((option) => (
                <button
                  key={option.label}
                  className={`p-4 rounded-lg border transition-all ${
                    tripData.budget === option.amount
                      ? 'border-primary bg-primary/20 text-primary'
                      : 'border-white/10 bg-white/5 hover:border-primary/50'
                  }`}
                  onClick={() => setTripData({...tripData, budget: option.amount})}
                >
                  <i className={`${option.icon} block mb-2`}></i>
                  <div className="font-medium">{option.label}</div>
                  <div className="text-sm opacity-70">₹{option.amount.toLocaleString()}</div>
                </button>
              ))}
            </div>
          </div>
        );

      case 5:
        return (
          <div className="space-y-6">
            <h3 className="text-2xl font-semibold text-center text-foreground">
              What are your preferences?
            </h3>
            
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {travelPreferences.map(pref => (
                <button
                  key={pref}
                  className={`p-3 rounded-lg border transition-all ${
                    tripData.preferences.includes(pref)
                      ? 'border-primary bg-primary/20 text-primary'
                      : 'border-white/10 bg-white/5 text-muted-foreground hover:border-primary/50 hover:text-foreground'
                  }`}
                  onClick={() => {
                    const newPrefs = tripData.preferences.includes(pref)
                      ? tripData.preferences.filter(p => p !== pref)
                      : [...tripData.preferences, pref];
                    setTripData({...tripData, preferences: newPrefs});
                  }}
                >
                  {pref}
                </button>
              ))}
            </div>
          </div>
        );

      case 6:
        return (
          <div className="space-y-6">
            {/* AI Recommendation Helper (moved above Review) */}
            <div className="glass-card p-6 space-y-4 border border-white/10">
              <div className="flex items-center justify-between">
                <h4 className="text-lg font-semibold text-foreground flex items-center">
                  <i className="fas fa-robot text-primary mr-2"></i>
                  AI Recommendations by Mood & Budget
                </h4>
                {!isLoggedIn() && (
                  <a href="/login" className="text-sm text-primary hover:underline">Login required</a>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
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
                    value={tripData.budget}
                    onChange={(e) => setTripData({ ...tripData, budget: parseInt(e.target.value) || 0 })}
                    className="w-full rounded-md border border-white/10 bg-background/60 px-3 py-2 text-sm"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="button"
                    disabled={aiLoading || !isLoggedIn() || !mood.trim()}
                    onClick={async () => {
                      setAiError(null);
                      setAiLoading(true);
                      setAiResults([]);
                      try {
                        const data = await getRecommendations({ mood, budget: tripData.budget });
                        setAiResults(data.items);
                        if (data.items.length === 0) {
                          toast.info("No matches for the given mood/budget.");
                        }
                      } catch (err: any) {
                        const msg = err?.message || 'Failed to fetch recommendations';
                        setAiError(msg);
                        if (typeof msg === 'string' && msg.toLowerCase().includes('unauthorized')) {
                          navigate('/login');
                          return;
                        }
                      } finally {
                        setAiLoading(false);
                      }
                    }}
                    className="w-full md:w-auto px-5 py-2 rounded-md bg-primary text-primary-foreground text-sm font-medium disabled:opacity-60"
                  >
                    {aiLoading ? 'Fetching…' : 'Get AI Picks'}
                  </button>
                </div>
              </div>

              {aiError && (
                <div className="rounded-md border border-red-500/30 bg-red-500/10 text-red-200 px-3 py-2 text-sm">{aiError}</div>
              )}

              {aiResults.length > 0 && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {aiResults.slice(0, 4).map((rec) => (
                    <div key={rec.id} className="p-4 rounded-lg border border-white/10 bg-white/5">
                      <div className="flex items-center justify-between mb-1">
                        <div className="font-semibold text-foreground">{rec.name}</div>
                        <div className="text-primary text-sm">₹{rec.budget.toLocaleString()}</div>
                      </div>
                      <div className="text-xs text-muted-foreground mb-2 line-clamp-2">{rec.description}</div>
                      <div className="flex flex-wrap gap-2 mb-3">
                        {rec.matched_tags.map((t) => (
                          <span key={t} className="px-2 py-0.5 bg-primary/20 text-primary text-xs rounded-full">{t}</span>
                        ))}
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-muted-foreground">Score: <span className="text-foreground font-medium">{rec.score}</span></span>
                        <button
                          type="button"
                          className="px-3 py-1.5 rounded-md btn-travel text-xs"
                          onClick={() => {
                            setTripData({ ...tripData, destination: rec.name });
                            toast.success(`Applied destination: ${rec.name}`);
                          }}
                        >
                          Use this destination
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Review Your Trip (moved below AI card) */}
            <h3 className="text-2xl font-semibold text-center text-foreground">
              Review Your Trip
            </h3>
            
            <div className="glass-card p-6 space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Destination:</span>
                <span className="font-medium text-foreground">{tripData.destination}</span>
              </div>
              
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Dates:</span>
                <span className="font-medium text-foreground">
                  {new Date(tripData.startDate).toLocaleDateString()} - {new Date(tripData.endDate).toLocaleDateString()}
                </span>
              </div>
              
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Travelers:</span>
                <span className="font-medium text-foreground">{tripData.travelers}</span>
              </div>
              
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Budget:</span>
                <span className="font-medium text-foreground">₹{tripData.budget.toLocaleString()}</span>
              </div>
              
              <div className="flex justify-between items-start">
                <span className="text-muted-foreground">Preferences:</span>
                <div className="text-right">
                  {tripData.preferences.map(pref => (
                    <span key={pref} className="inline-block bg-primary/20 text-primary px-2 py-1 rounded text-sm mr-1 mb-1">
                      {pref}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen pt-20 pb-8 px-4">
      <div className="container mx-auto max-w-4xl">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <h1 className="text-3xl md:text-4xl font-bold gradient-text mb-4">
            Plan Your Perfect Trip
          </h1>
          <p className="text-xl text-muted-foreground">
            Let's create an amazing travel experience tailored just for you
          </p>
        </motion.div>

        {/* Steps Progress */}
        <div className="flex justify-between items-center mb-12 relative">
          {/* Base track (lighter) inset so it starts/ends at step centers (fine-tuned) */}
          <div className="absolute top-6 left-[2rem] right-[2rem] h-0.5 bg-white/5 opacity-60 z-0 rounded-full"></div>
          {/* Filled segments overlay for each filled step (lighter and behind icons) */}
          <div className="absolute top-6 left-[2rem] right-[2rem] h-0.5 pointer-events-none z-0">
            <div
              className="h-0.5 bg-gradient-to-r from-primary to-secondary opacity-80 transition-all duration-500 rounded-full"
              style={{ width: `${Math.max(0, (currentStep - 1)) / (steps.length - 1) * 100}%` }}
            />
          </div>
          
          {steps.map((step) => {
            const filled = isStepFilled(step.title);
            const active = step.id === currentStep;
            const past = step.id < currentStep;
            const circleClass = active
              ? 'border-primary bg-primary text-primary-foreground shadow-lg shadow-primary/25'
              : (past || filled)
              ? 'border-primary bg-primary/15 text-primary'
              : 'border-white/20 bg-background text-muted-foreground';
            const labelClass = active || filled || past ? 'text-primary' : 'text-muted-foreground';
            return (
              <div key={step.id} className="flex flex-col items-center relative z-10">
                <div className={`w-12 h-12 rounded-full border-2 flex items-center justify-center transition-all ${circleClass}`}>
                  {filled && !active ? (
                    <i className="fas fa-check text-lg" />
                  ) : (
                    <i className={`${step.icon} text-sm`} />
                  )}
                </div>
                <span className={`text-sm mt-2 transition-colors ${labelClass}`}>
                  {step.title}
                </span>
              </div>
            );
          })}
        </div>

        {/* Step Content */}
        <motion.div
          key={currentStep}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          className="glass-card p-8 mb-8 min-h-[400px]"
        >
          <p className="text-xs text-muted-foreground mb-4">Tip: Fields are optional. You can skip and refine later or let AI help in the Review step.</p>
          {renderStepContent()}
        </motion.div>

        {/* Navigation */}
        <div className="flex justify-between">
          <button
            onClick={handlePrevious}
            disabled={currentStep === 1}
            className={`btn-glass px-6 py-3 rounded-lg font-medium inline-flex items-center space-x-2 ${
              currentStep === 1 ? 'opacity-50 cursor-not-allowed' : ''
            }`}
          >
            <i className="fas fa-arrow-left"></i>
            <span>Previous</span>
          </button>

          {currentStep === steps.length ? (
            <button
              onClick={handleSaveTrip}
              disabled={!canProceed()}
              className={`btn-travel px-8 py-3 rounded-lg font-medium inline-flex items-center space-x-2 ${
                !canProceed() ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            >
              <i className="fas fa-save"></i>
              <span>Save Trip</span>
            </button>
          ) : (
            <button
              onClick={handleNext}
              disabled={!canProceed()}
              className={`btn-travel px-6 py-3 rounded-lg font-medium inline-flex items-center space-x-2 ${
                !canProceed() ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            >
              <span>Next</span>
              <i className="fas fa-arrow-right"></i>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default TripPlanner;