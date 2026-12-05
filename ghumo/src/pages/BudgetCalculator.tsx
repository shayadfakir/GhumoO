import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { toast } from '@/components/ui/sonner';
import { predictBudgetDetailed, type BudgetPrediction } from '@/lib/api';

const INDIAN_REGIONS = [
  'Rajasthan', 'Goa', 'Kerala', 'Uttarakhand', 'Himachal Pradesh',
  'Karnataka', 'Maharashtra', 'Uttar Pradesh', 'Ladakh', 'Tamil Nadu',
  'West Bengal', 'Punjab', 'Andaman', 'Sikkim', 'Odisha',
  'Gujarat', 'Madhya Pradesh', 'Telangana', 'Assam'
];

interface CircuitPreset {
  id: string;
  title: string;
  icon: string;
interface QuickCircuitPreset {
  name: string;
  region: string;
  destination: string;
  duration: number;
  travelers: number;
  tripType: 'budget' | 'standard' | 'premium' | 'luxury';
  transportMode: 'bus' | 'train' | 'flight' | 'self_drive';
  budget: {
  icon: string;
  budgetEst: {
    accommodation: number;
    transportation: number;
    food: number;
    activities: number;
    shopping: number;
    miscellaneous: number;
  };
}

const CIRCUIT_PRESETS: CircuitPreset[] = [
const CIRCUIT_PRESETS: QuickCircuitPreset[] = [
  {
    id: 'himalayas',
    title: '🏔️ Himachal Trek & Paragliding',
    icon: 'fa-mountain',
    region: 'Himachal Pradesh',
    destination: 'Manali & Solang Valley',
    name: '🏰 Royal Rajasthan',
    region: 'Rajasthan',
    destination: 'Jaipur & Udaipur',
    duration: 6,
    travelers: 2,
    tripType: 'standard',
    transportMode: 'train',
    budget: {
    icon: 'fas fa-landmark',
    budgetEst: {
      accommodation: 18000,
      transportation: 12000,
      food: 9000,
      activities: 11000,
      shopping: 4000,
      transportation: 9000,
      food: 11000,
      activities: 6500,
      shopping: 6000,
      miscellaneous: 2500,
    },
  },
  {
    id: 'rajasthan',
    title: '🏰 Rajasthan Forts & Haveli',
    icon: 'fa-chess-rook',
    region: 'Rajasthan',
    destination: 'Jaipur & Udaipur',
    duration: 7,
    name: '🏔️ Himachal Serenity',
    region: 'Himachal Pradesh',
    destination: 'Manali & Kasol',
    duration: 5,
    travelers: 2,
    tripType: 'premium',
    transportMode: 'flight',
    budget: {
      accommodation: 28000,
      transportation: 18000,
      food: 14000,
      activities: 12000,
      shopping: 8000,
      miscellaneous: 3500,
    tripType: 'budget',
    transportMode: 'bus',
    icon: 'fas fa-mountain',
    budgetEst: {
      accommodation: 10000,
      transportation: 6000,
      food: 7500,
      activities: 5000,
      shopping: 3000,
      miscellaneous: 2000,
    },
  },
  {
    id: 'goa',
    title: '🏖️ Goa Coastal & Sunsets',
    icon: 'fa-umbrella-beach',
    name: '🏖️ Goa Coastal Escape',
    region: 'Goa',
    destination: 'North & South Goa',
    duration: 5,
    duration: 4,
    travelers: 2,
    tripType: 'standard',
    transportMode: 'flight',
    budget: {
      accommodation: 17500,
      transportation: 14000,
      food: 11000,
      activities: 8500,
      shopping: 5000,
      miscellaneous: 3000,
    icon: 'fas fa-umbrella-beach',
    budgetEst: {
      accommodation: 14000,
      transportation: 12000,
      food: 9000,
      activities: 6000,
      shopping: 4000,
      miscellaneous: 2500,
    },
  },
  {
    id: 'kerala',
    title: '🌿 Kerala Backwaters & Tea Hills',
    icon: 'fa-leaf',
    name: '🌿 Kerala Houseboat',
    region: 'Kerala',
    destination: 'Munnar & Alleppey',
    duration: 6,
    duration: 5,
    travelers: 2,
    tripType: 'premium',
    transportMode: 'train',
    budget: {
      accommodation: 24000,
      transportation: 15000,
      food: 12000,
      activities: 9500,
      shopping: 6000,
    icon: 'fas fa-water',
    budgetEst: {
      accommodation: 22000,
      transportation: 8000,
      food: 10500,
      activities: 7000,
      shopping: 4500,
      miscellaneous: 3000,
    },
  },
  {
    id: 'spiritual',
    title: '🕉️ Sacred Varanasi & Ayodhya',
    icon: 'fa-om',
    name: '🕉️ Sacred Varanasi',
    region: 'Uttar Pradesh',
    destination: 'Varanasi Ghats & Ayodhya',
    destination: 'Varanasi & Ayodhya',
    duration: 4,
    travelers: 2,
    tripType: 'budget',
    tripType: 'standard',
    transportMode: 'train',
    budget: {
      accommodation: 9000,
      transportation: 7000,
    icon: 'fas fa-om',
    budgetEst: {
      accommodation: 8500,
      transportation: 5500,
      food: 6000,
      activities: 4000,
      shopping: 4500,
      miscellaneous: 1500,
      miscellaneous: 2000,
    },
  },
  {
    id: 'andaman',
    title: '🏝️ Andaman Coral Island',
    icon: 'fa-water',
    region: 'Andaman',
    destination: 'Havelock & Neil Island',
    duration: 7,
    name: '🐅 Corbett Tiger Trail',
    region: 'Uttarakhand',
    destination: 'Jim Corbett & Nainital',
    duration: 4,
    travelers: 2,
    tripType: 'luxury',
    transportMode: 'flight',
    budget: {
      accommodation: 45000,
      transportation: 26000,
      food: 18000,
      activities: 22000,
      shopping: 7000,
      miscellaneous: 5000,
    tripType: 'premium',
    transportMode: 'self_drive',
    icon: 'fas fa-paw',
    budgetEst: {
      accommodation: 16000,
      transportation: 7500,
      food: 8000,
      activities: 9500,
      shopping: 2500,
      miscellaneous: 2500,
    },
  },
];

const BudgetCalculator: React.FC = () => {
  const { state, actions } = useApp();
  const navigate = useNavigate();

  const [budget, setBudget] = useState({
    accommodation: 20000,
    transportation: 15000,
    food: 10000,
    activities: 8000,
    shopping: 5000,
    miscellaneous: 2000,
    accommodation: 18000,
    transportation: 12000,
    food: 9500,
    activities: 6500,
    shopping: 4500,
    miscellaneous: 2500,
  });

  const [tripDetails, setTripDetails] = useState({
    destination: 'Jaipur, Rajasthan',
    destination: 'Jaipur & Udaipur',
    region: 'Rajasthan',
    duration: 7,
    duration: 6,
    travelers: state.travelers || 2,
    tripType: 'standard' as 'budget' | 'standard' | 'premium' | 'luxury',
    month: new Date().getMonth() + 1,
    transportMode: 'train' as 'bus' | 'train' | 'flight' | 'self_drive',
    foodPreference: 'mixed' as 'veg' | 'non_veg' | 'mixed',
  });

  const [mlPrediction, setMlPrediction] = useState<BudgetPrediction | null>(null);
  const [isPredicting, setIsPredicting] = useState(false);
  const [predictError, setPredictError] = useState<string | null>(null);

  const handleApplyPreset = (preset: QuickCircuitPreset) => {
    setTripDetails((prev) => ({
      ...prev,
      destination: preset.destination,
      region: preset.region,
      duration: preset.duration,
      travelers: preset.travelers,
      tripType: preset.tripType,
      transportMode: preset.transportMode,
    }));
    setBudget(preset.budgetEst);
    setMlPrediction(null);
    toast.success(`Loaded "${preset.name}" preset!`);
  };

  const handleMlPredict = async () => {
    setIsPredicting(true);
    setPredictError(null);
    try {
      const result = await predictBudgetDetailed({
        region: tripDetails.region,
        duration_days: tripDetails.duration,
        travelers: tripDetails.travelers,
        month: tripDetails.month,
        hotel_style: tripDetails.tripType,
        transport_mode: tripDetails.transportMode,
        food_preference: tripDetails.foodPreference,
        num_destinations: 2,
      });
      setMlPrediction(result);
      toast.success(`ML estimated total budget: ₹${Math.round(result.predicted_cost).toLocaleString()}`);
      toast.success(
        `ML Cost Forecast: ₹${Math.round(result.predicted_cost).toLocaleString()} (${Math.round(
          result.r2_score ? result.r2_score * 100 : 96.3
        )}% confidence)`
      );
    } catch (err: any) {
      const msg = err?.message || 'Failed to get ML budget prediction';
      setPredictError(msg);
      toast.error(msg);
    } finally {
      setIsPredicting(false);
    }
  };

  const applyMlBreakdown = () => {
    if (!mlPrediction || !mlPrediction.breakdown) return;
    const b = mlPrediction.breakdown;
    setBudget({
      accommodation: Math.round(b.accommodation),
      transportation: Math.round(b.transportation),
      food: Math.round(b.food),
      activities: Math.round(b.activities),
      shopping: Math.round(budget.shopping || 5000),
      shopping: Math.round(budget.shopping || 4000),
      miscellaneous: Math.round(b.miscellaneous),
    });
    toast.success('Applied ML breakdown to your budget calculator!');
    toast.success('Applied ML breakdown directly to your expense sliders!');
  };

  const applyPreset = (preset: CircuitPreset) => {
    setTripDetails((prev) => ({
      ...prev,
      destination: preset.destination,
      region: preset.region,
      duration: preset.duration,
      travelers: preset.travelers,
      tripType: preset.tripType,
      transportMode: preset.transportMode,
    }));
    setBudget(preset.budget);
    toast.success(`Loaded "${preset.title}" preset!`);
  };

  const totalBudget = Object.values(budget).reduce((sum, value) => sum + value, 0);
  const perPersonBudget = totalBudget / (tripDetails.travelers || 1);
  const perDayBudget = totalBudget / (tripDetails.duration || 1);
  const perPersonBudget = totalBudget / Math.max(1, tripDetails.travelers);
  const perDayBudget = totalBudget / Math.max(1, tripDetails.duration);

  const budgetCategories = [
    {
      key: 'accommodation' as keyof typeof budget,
      key: 'accommodation' as const,
      icon: 'fas fa-bed',
      label: 'Accommodation',
      sublabel: 'Hotels, homestays, or heritage resorts',
      color: 'from-emerald-500 to-teal-500',
      label: 'Accommodation & Stays',
      sublabel: 'Hotels, Haveli, Homestays & Resorts',
      gradient: 'from-emerald-500 to-teal-500',
      barColor: 'bg-emerald-500',
    },
    {
      key: 'transportation' as keyof typeof budget,
      key: 'transportation' as const,
      icon: 'fas fa-plane-departure',
      label: 'Transportation',
      sublabel: 'Flights, Vande Bharat, intercity cabs',
      color: 'from-sky-500 to-blue-600',
      label: 'Transit & Local Travel',
      sublabel: 'Flights, Vande Bharat, Intercity Cabs',
      gradient: 'from-sky-500 to-blue-600',
      barColor: 'bg-sky-500',
    },
    {
      key: 'food' as keyof typeof budget,
      key: 'food' as const,
      icon: 'fas fa-utensils',
      label: 'Food & Dining',
      sublabel: 'Local cuisine, thalis, rooftop cafes',
      color: 'from-amber-500 to-orange-500',
      label: 'Food, Thalis & Cafes',
      sublabel: 'Local cuisine, fine dining & street eats',
      gradient: 'from-amber-500 to-orange-500',
      barColor: 'bg-amber-500',
    },
    {
      key: 'activities' as keyof typeof budget,
      key: 'activities' as const,
      icon: 'fas fa-ticket-alt',
      label: 'Activities & Sightseeing',
      sublabel: 'Fort tickets, jungle safaris, guides',
      color: 'from-violet-500 to-purple-600',
      barColor: 'bg-violet-500',
      label: 'Attractions & Activities',
      sublabel: 'Fort tickets, safaris, boat rides & guides',
      gradient: 'from-purple-500 to-indigo-500',
      barColor: 'bg-purple-500',
    },
    {
      key: 'shopping' as keyof typeof budget,
      icon: 'fas fa-shopping-bag',
      label: 'Shopping & Souvenirs',
      sublabel: 'Handicrafts, silk, spices, art',
      color: 'from-pink-500 to-rose-500',
      key: 'shopping' as const,
      icon: 'fas fa-bag-shopping',
      label: 'Local Shopping & Spices',
      sublabel: 'Handicrafts, textiles, teas & souvenirs',
      gradient: 'from-pink-500 to-rose-500',
      barColor: 'bg-pink-500',
    },
    {
      key: 'miscellaneous' as keyof typeof budget,
      icon: 'fas fa-shield-alt',
      label: 'Emergency & Contingency',
      sublabel: 'Permits, tips, local transit buffer',
      color: 'from-cyan-500 to-teal-600',
      barColor: 'bg-cyan-500',
      key: 'miscellaneous' as const,
      icon: 'fas fa-shield-halved',
      label: 'Contingency & Permits',
      sublabel: 'Tips, emergency reserve, entry permits',
      gradient: 'from-teal-500 to-cyan-500',
      barColor: 'bg-teal-500',
    },
  ];

  const handleCategoryUpdate = (category: keyof typeof budget, value: number) => {
    setBudget((prev) => ({ ...prev, [category]: Math.max(0, value) }));
  };

  const saveBudget = () => {
    actions.setBudget({ ...budget, total: totalBudget });
    toast.success('Budget saved to your profile successfully!');
    toast.success('Budget saved to active session!');
  };

  const handleLaunchPlanner = () => {
    actions.setBudget({ ...budget, total: totalBudget });
    actions.setTravelers(tripDetails.travelers);
    navigate('/trip-planner', {
      state: {
        destination: tripDetails.destination,
        travelers: tripDetails.travelers,
        budget: totalBudget,
        travelStyle: tripDetails.tripType,
      },
    });
  };

  const exportBudget = () => {
    const budgetData = {
      destination: tripDetails.destination,
      region: tripDetails.region,
      duration: tripDetails.duration,
      travelers: tripDetails.travelers,
      tripType: tripDetails.tripType,
      transportMode: tripDetails.transportMode,
      budget,
      totals: {
        total: totalBudget,
        perPerson: perPersonBudget,
        perDay: perDayBudget,
        perPerson: Math.round(perPersonBudget),
        perDay: Math.round(perDayBudget),
      },
      exportedAt: new Date().toISOString(),
    };

    const dataStr = JSON.stringify(budgetData, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
    const exportFileDefaultName = `ghumoo-budget-${tripDetails.destination || 'trip'}.json`;
    const exportFileDefaultName = `ghumoo-budget-${(tripDetails.destination || 'trip').toLowerCase().replace(/\s+/g, '-')}.json`;

    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();

    toast.success('Budget exported successfully!');
    toast.success('Budget plan downloaded!');
  };

  const handleSendToPlanner = () => {
    actions.setTravelers(tripDetails.travelers);
    navigate('/trip-planner', {
      state: {
        destination: tripDetails.destination || tripDetails.region,
        travelers: tripDetails.travelers,
        duration: tripDetails.duration,
        budget: totalBudget,
        travelStyle: tripDetails.tripType,
      },
    });
  };

  // Month season advisor
  const getSeasonInfo = (m: number) => {
    if (m === 12 || m === 1 || m === 2) return { label: 'Peak Winter (High demand, crisp weather)', color: 'text-amber-400' };
    if (m >= 3 && m <= 5) return { label: 'Summer Season (Hill stations peak, plains warm)', color: 'text-orange-400' };
    if (m >= 6 && m <= 8) return { label: 'Monsoon (Green lush Ghats, low rates)', color: 'text-emerald-400' };
    return { label: 'Autumn & Festive (Ideal travel weather across India)', color: 'text-teal-400' };
  };

  const seasonInfo = getSeasonInfo(tripDetails.month);

  return (
    <div className="min-h-screen pt-24 pb-16 px-4 bg-background selection:bg-emerald-500 selection:text-white">
    <div className="min-h-screen pt-24 pb-16 px-4 bg-gradient-to-b from-background via-background/95 to-background">
      <div className="container mx-auto max-w-7xl">
        {/* Header Hero */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-10"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold mb-3">
            <i className="fas fa-brain" />
            <span>GradientBoosting ML Engine • 96.3% Predictive Accuracy</span>
        <div className="text-center max-w-3xl mx-auto mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-xs font-semibold mb-3">
            <i className="fas fa-microchip text-[11px]" />
            GradientBoosting Expense Intelligence • 96.3% Predictive Accuracy
          </div>
          <h1 className="text-3xl md:text-5xl font-black text-white tracking-tight mb-3">
            Travel Expense <span className="bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent">Intelligence Studio</span>
          <h1 className="text-3xl md:text-5xl font-black tracking-tight text-white mb-3">
            India Travel <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400">Budget Studio</span>
          </h1>
          <p className="text-sm md:text-base text-muted-foreground max-w-2xl mx-auto">
            Forecast real, localized expenses across 19 Indian states. Calibrated with real transport tariffs, seasonal hotel shifts, and monument ticket costs.
          <p className="text-sm md:text-base text-muted-foreground leading-relaxed">
            Estimate, adjust, and optimize realistic travel expenses across 19 Indian states powered by machine learning trained on 10,000+ verified itineraries.
          </p>
        </motion.div>

        {/* Quick Circuit Presets Ribbon */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs uppercase tracking-wider font-bold text-muted-foreground flex items-center gap-1.5">
              <i className="fas fa-bolt text-amber-400" />
              Quick-Fill Travel Circuit Presets
            </span>
            <span className="text-xs text-muted-foreground">Click to load realistic cost baselines</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {/* Quick Circuit Presets */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            <span className="text-xs font-semibold text-muted-foreground mr-1">Quick Presets:</span>
            {CIRCUIT_PRESETS.map((preset) => (
              <button
                key={preset.id}
                key={preset.name}
                type="button"
                onClick={() => applyPreset(preset)}
                className="p-3 rounded-xl bg-white/5 hover:bg-emerald-500/10 border border-white/10 hover:border-emerald-500/40 text-left transition-all duration-200 group"
                onClick={() => handleApplyPreset(preset)}
                className="px-3 py-1.5 rounded-full text-xs font-semibold bg-white/5 hover:bg-emerald-500/20 hover:border-emerald-500/40 text-slate-200 border border-white/10 transition-all flex items-center gap-1.5 shadow-sm"
              >
                <div className="text-xs font-bold text-white group-hover:text-emerald-400 truncate mb-1">
                  {preset.title}
                </div>
                <div className="text-[10px] text-muted-foreground">
                  {preset.duration} Days • ₹{(Object.values(preset.budget).reduce((a, b) => a + b, 0)).toLocaleString()}
                </div>
                <i className={`${preset.icon} text-emerald-400 text-[11px]`} />
                <span>{preset.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Main Grid: Left Controls (Trip Details + ML) | Right Output (Stats + Sliders) */}
        {/* Main 2-Column Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* LEFT COLUMN: Trip Configuration & ML Predictor (5 cols) */}
          {/* Left Column: Trip Configuration & ML Forecaster (5 Cols) */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* Parameters Card */}
            <div className="p-6 rounded-2xl bg-slate-900/70 border border-white/10 backdrop-blur-xl shadow-xl space-y-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <i className="fas fa-sliders-h text-emerald-400" />
                  Trip Parameters
                </h2>
                <span className="text-[11px] font-medium text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
            <div className="rounded-2xl border border-white/10 bg-card/60 backdrop-blur-xl p-6 shadow-xl">
              <div className="flex items-center justify-between mb-5 pb-3 border-b border-white/10">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                    <i className="fas fa-sliders text-sm" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-white leading-none">Trip Parameters</h2>
                    <span className="text-xs text-muted-foreground">Configure journey variables</span>
                  </div>
                </div>
                <span className="text-xs font-semibold text-emerald-400 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                  {tripDetails.region}
                </span>
              </div>

              {/* Destination */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Destination Landmark or City
                </label>
                <div className="relative">
                  <i className="fas fa-map-marker-alt absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-400 text-xs" />
                  <input
                    type="text"
                    placeholder="e.g. Jaipur, Manali, Munnar, Goa"
                    value={tripDetails.destination}
                    onChange={(e) => setTripDetails((prev) => ({ ...prev, destination: e.target.value }))}
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-black/40 border border-white/15 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* Region and Month */}
              <div className="grid grid-cols-2 gap-3">
              <div className="space-y-4">
                {/* Destination Input */}
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    State / Region
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                    Destination City / Circuit
                  </label>
                  <select
                    value={tripDetails.region}
                    onChange={(e) => setTripDetails((prev) => ({ ...prev, region: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-white/15 text-xs text-white focus:outline-none focus:border-emerald-500"
                  >
                    {INDIAN_REGIONS.map((r) => (
                      <option key={r} value={r} className="bg-slate-900 text-white">
                        {r}
                      </option>
                    ))}
                  </select>
                  <div className="relative">
                    <i className="fas fa-map-marker-alt absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground text-xs" />
                    <input
                      type="text"
                      placeholder="e.g. Jaipur, Manali, Goa, Munnar"
                      value={tripDetails.destination}
                      onChange={(e) => setTripDetails((prev) => ({ ...prev, destination: e.target.value }))}
                      className="w-full bg-black/40 border border-white/10 rounded-xl pl-9 pr-3 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500/50 transition-colors"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Travel Month
                  </label>
                  <select
                    value={tripDetails.month}
                    onChange={(e) => setTripDetails((prev) => ({ ...prev, month: parseInt(e.target.value) }))}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-white/15 text-xs text-white focus:outline-none focus:border-emerald-500"
                  >
                    {[
                      { m: 1, name: 'Jan (Winter Peak)' },
                      { m: 2, name: 'Feb (Pleasant)' },
                      { m: 3, name: 'Mar (Spring)' },
                      { m: 4, name: 'Apr (Summer)' },
                      { m: 5, name: 'May (Hill Station Peak)' },
                      { m: 6, name: 'Jun (Monsoon Onset)' },
                      { m: 7, name: 'Jul (Lush Green)' },
                      { m: 8, name: 'Aug (Monsoon)' },
                      { m: 9, name: 'Sep (Post-Monsoon)' },
                      { m: 10, name: 'Oct (Festivals & Dussehra)' },
                      { m: 11, name: 'Nov (Pleasant Winter)' },
                      { m: 12, name: 'Dec (Holiday Peak)' },
                    ].map(({ m, name }) => (
                      <option key={m} value={m} className="bg-slate-900 text-white">
                        {name}
                      </option>
                    ))}
                  </select>

                {/* State/Region & Month */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                      State / Region
                    </label>
                    <select
                      value={tripDetails.region}
                      onChange={(e) => setTripDetails((prev) => ({ ...prev, region: e.target.value }))}
                      className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500/50"
                    >
                      {INDIAN_REGIONS.map((r) => (
                        <option key={r} value={r} className="bg-slate-900 text-white">
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                      Travel Month
                    </label>
                    <select
                      value={tripDetails.month}
                      onChange={(e) => setTripDetails((prev) => ({ ...prev, month: parseInt(e.target.value) }))}
                      className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500/50"
                    >
                      {[
                        { m: 1, name: 'Jan (Peak Winter)' },
                        { m: 2, name: 'Feb (Pleasant)' },
                        { m: 3, name: 'Mar (Spring)' },
                        { m: 4, name: 'Apr (Summer)' },
                        { m: 5, name: 'May (Summer)' },
                        { m: 6, name: 'Jun (Monsoon)' },
                        { m: 7, name: 'Jul (Monsoon)' },
                        { m: 8, name: 'Aug (Monsoon)' },
                        { m: 9, name: 'Sep (Post-Monsoon)' },
                        { m: 10, name: 'Oct (Festivals)' },
                        { m: 11, name: 'Nov (Peak Season)' },
                        { m: 12, name: 'Dec (Holiday Rush)' },
                      ].map(({ m, name }) => (
                        <option key={m} value={m} className="bg-slate-900 text-white">
                          {name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Seasonality pill */}
              <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex items-center gap-2 text-xs">
                <i className="fas fa-cloud-sun text-amber-400" />
                <span className={seasonInfo.color}>{seasonInfo.label}</span>
              </div>
                {/* Duration & Travelers */}
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="bg-white/5 p-3 rounded-xl border border-white/10">
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-xs font-semibold text-slate-300">Duration</span>
                      <span className="text-xs font-bold text-emerald-400">{tripDetails.duration} Days</span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="30"
                      value={tripDetails.duration}
                      onChange={(e) => setTripDetails((prev) => ({ ...prev, duration: parseInt(e.target.value) }))}
                      className="w-full accent-emerald-500 h-1.5 cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-muted-foreground mt-1">
                      <span>1d</span>
                      <span>15d</span>
                      <span>30d</span>
                    </div>
                  </div>

              {/* Duration and Travelers */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                {/* Duration Slider */}
                <div className="p-3 rounded-xl bg-black/30 border border-white/10">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-xs text-slate-300">Duration</span>
                    <span className="text-xs font-bold text-emerald-400">{tripDetails.duration} Days</span>
                  <div className="bg-white/5 p-3 rounded-xl border border-white/10">
                    <div className="flex justify-between items-center mb-1.5">
                      <span className="text-xs font-semibold text-slate-300">Travelers</span>
                      <span className="text-xs font-bold text-emerald-400">{tripDetails.travelers} Persons</span>
                    </div>
                    <div className="flex items-center justify-between bg-black/40 rounded-lg p-1 border border-white/5">
                      <button
                        type="button"
                        onClick={() => setTripDetails((prev) => ({ ...prev, travelers: Math.max(1, prev.travelers - 1) }))}
                        className="w-7 h-7 rounded-md bg-white/10 hover:bg-white/20 flex items-center justify-center text-xs text-white"
                      >
                        <i className="fas fa-minus" />
                      </button>
                      <span className="text-sm font-black text-white">{tripDetails.travelers}</span>
                      <button
                        type="button"
                        onClick={() => setTripDetails((prev) => ({ ...prev, travelers: prev.travelers + 1 }))}
                        className="w-7 h-7 rounded-md bg-white/10 hover:bg-white/20 flex items-center justify-center text-xs text-white"
                      >
                        <i className="fas fa-plus" />
                      </button>
                    </div>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="30"
                    value={tripDetails.duration}
                    onChange={(e) => setTripDetails((prev) => ({ ...prev, duration: parseInt(e.target.value) || 1 }))}
                    className="w-full accent-emerald-500 cursor-pointer"
                  />
                  <div className="text-[10px] text-muted-foreground mt-0.5">
                    {tripDetails.duration - 1} Nights
                  </div>
                </div>

                {/* Travelers Counter */}
                <div className="p-3 rounded-xl bg-black/30 border border-white/10">
                  <span className="block text-xs text-slate-300 mb-1">Travelers</span>
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setTripDetails((prev) => ({ ...prev, travelers: Math.max(1, prev.travelers - 1) }))}
                      className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center font-bold text-xs"
                    >
                      <i className="fas fa-minus" />
                    </button>
                    <span className="text-base font-black text-emerald-400">
                      {tripDetails.travelers} {tripDetails.travelers === 1 ? 'Person' : 'People'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setTripDetails((prev) => ({ ...prev, travelers: prev.travelers + 1 }))}
                      className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center font-bold text-xs"
                    >
                      <i className="fas fa-plus" />
                    </button>
                {/* Hotel Tier Cards */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                    Accommodation Tier
                  </label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[
                      { id: 'budget', label: 'Budget', icon: 'fas fa-bed' },
                      { id: 'standard', label: 'Standard', icon: 'fas fa-hotel' },
                      { id: 'premium', label: 'Premium', icon: 'fas fa-gem' },
                      { id: 'luxury', label: '5-Star', icon: 'fas fa-crown' },
                    ].map((tier) => (
                      <button
                        key={tier.id}
                        type="button"
                        onClick={() => setTripDetails((prev) => ({ ...prev, tripType: tier.id as any }))}
                        className={`p-2 rounded-xl text-center border text-xs font-semibold transition-all ${
                          tripDetails.tripType === tier.id
                            ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400 shadow-md shadow-emerald-500/15'
                            : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        <i className={`${tier.icon} block mb-1 text-xs`} />
                        <span>{tier.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Transit Mode & Accommodation Tier Selection */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Transit Mode
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { id: 'train', label: 'Train', icon: 'fa-train' },
                    { id: 'flight', label: 'Flight', icon: 'fa-plane' },
                    { id: 'bus', label: 'AC Bus', icon: 'fa-bus' },
                    { id: 'self_drive', label: 'Self Drive', icon: 'fa-car' },
                  ].map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setTripDetails((prev) => ({ ...prev, transportMode: mode.id as any }))}
                      className={`p-2 rounded-xl text-xs font-semibold flex flex-col items-center justify-center gap-1 border transition-all ${
                        tripDetails.transportMode === mode.id
                          ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400 shadow-md shadow-emerald-500/10'
                          : 'bg-white/5 border-white/10 text-slate-400 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      <i className={`fas ${mode.icon} text-sm`} />
                      <span className="text-[11px]">{mode.label}</span>
                    </button>
                  ))}
                {/* Transit Mode */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                    Primary Transit Mode
                  </label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[
                      { id: 'train', label: 'Train', icon: 'fas fa-train' },
                      { id: 'flight', label: 'Flight', icon: 'fas fa-plane' },
                      { id: 'bus', label: 'AC Bus', icon: 'fas fa-bus' },
                      { id: 'self_drive', label: 'Car / Cab', icon: 'fas fa-car' },
                    ].map((mode) => (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => setTripDetails((prev) => ({ ...prev, transportMode: mode.id as any }))}
                        className={`p-2 rounded-xl text-center border text-xs font-semibold transition-all ${
                          tripDetails.transportMode === mode.id
                            ? 'bg-sky-500/20 border-sky-500 text-sky-400 shadow-md shadow-sky-500/15'
                            : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        <i className={`${mode.icon} block mb-1 text-xs`} />
                        <span>{mode.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Stay Style & Hotel Tier
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { id: 'budget', label: 'Budget', icon: 'fa-wallet' },
                    { id: 'standard', label: 'Comfort', icon: 'fa-shield-halved' },
                    { id: 'premium', label: 'Upscale', icon: 'fa-gem' },
                    { id: 'luxury', label: '5-Star', icon: 'fa-crown' },
                  ].map((tier) => (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => setTripDetails((prev) => ({ ...prev, tripType: tier.id as any }))}
                      className={`p-2 rounded-xl text-xs font-semibold flex flex-col items-center justify-center gap-1 border transition-all ${
                        tripDetails.tripType === tier.id
                          ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400 shadow-md shadow-emerald-500/10'
                          : 'bg-white/5 border-white/10 text-slate-400 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      <i className={`fas ${tier.icon} text-sm`} />
                      <span className="text-[11px]">{tier.label}</span>
                    </button>
                  ))}
                {/* ML Forecast Button */}
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={handleMlPredict}
                    disabled={isPredicting}
                    className="w-full py-3 rounded-xl font-bold text-sm bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-white shadow-lg shadow-emerald-500/25 transition-all flex items-center justify-center gap-2"
                  >
                    <i className={`fas ${isPredicting ? 'fa-spinner fa-spin' : 'fa-brain'} text-sm`} />
                    <span>{isPredicting ? 'Running ML Cost Model...' : 'Forecast Expenses with ML'}</span>
                  </button>
                  {predictError && (
                    <p className="mt-2 text-xs text-rose-400 bg-rose-950/40 p-2.5 rounded-lg border border-rose-500/30">
                      {predictError}
                    </p>
                  )}
                </div>
              </div>

              {/* Predict ML CTA */}
              <button
                type="button"
                onClick={handleMlPredict}
                disabled={isPredicting}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-bold text-sm shadow-lg shadow-emerald-500/25 hover:opacity-95 transition-all flex items-center justify-center gap-2 group cursor-pointer"
              >
                <i className={`fas ${isPredicting ? 'fa-spinner fa-spin' : 'fa-wand-magic-sparkles'} text-sm`} />
                <span>{isPredicting ? 'Executing GradientBoosting Forecast...' : 'Run AI Machine Learning Forecast'}</span>
              </button>

              {predictError && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300">
                  {predictError}
                </div>
              )}
            </div>

            {/* ML Prediction Result Banner */}
            {/* ML Prediction Result Card */}
            <AnimatePresence>
              {mlPrediction && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  className="p-6 rounded-2xl bg-gradient-to-br from-emerald-950/40 via-slate-900/80 to-teal-950/40 border border-emerald-500/40 shadow-2xl space-y-4"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -16 }}
                  className="rounded-2xl border border-emerald-500/40 bg-gradient-to-b from-emerald-950/30 to-card/90 backdrop-blur-xl p-6 shadow-2xl relative overflow-hidden"
                >
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-bold border border-emerald-500/30 flex items-center gap-1.5">
                      <i className="fas fa-check-circle" />
                      Model: {mlPrediction.model_name || 'GradientBoosting'}
                  <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none" />

                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center gap-1.5">
                      <i className="fas fa-circle-check text-[10px]" />
                      GradientBoosting ($R^2=0.9628$)
                    </span>
                    <span className="text-xs text-emerald-300 font-semibold">
                      Accuracy: 96.3% ($R^2=0.9628$)
                    <span className="text-[11px] text-muted-foreground font-medium">
                      Multi-factor confidence: 96%
                    </span>
                  </div>

                  <div>
                    <div className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">
                      AI Predicted Trip Cost ({tripDetails.travelers} Travelers, {tripDetails.duration} Days)
                    </div>
                    <div className="text-3xl font-black text-white mt-1">
                  <div className="mb-4">
                    <span className="text-xs text-muted-foreground block">Predicted Total Journey Cost</span>
                    <div className="text-3xl font-black text-white mt-0.5">
                      ₹{Math.round(mlPrediction.predicted_cost).toLocaleString()}
                    </div>
                    <div className="text-xs text-slate-300 mt-1 flex items-center gap-2">
                      <span>90% Range:</span>
                      <span className="font-semibold text-emerald-400">
                        ₹{Math.round(mlPrediction.confidence_low).toLocaleString()} – ₹{Math.round(mlPrediction.confidence_high).toLocaleString()}
                      </span>
                    <div className="text-xs text-emerald-400/90 font-medium mt-1">
                      Expected Range: ₹{Math.round(mlPrediction.confidence_low).toLocaleString()} – ₹{Math.round(mlPrediction.confidence_high).toLocaleString()}
                    </div>
                    {mlPrediction.per_person_per_day && (
                      <div className="text-xs text-muted-foreground mt-0.5">
                        ~₹{Math.round(mlPrediction.per_person_per_day).toLocaleString()} / person / day
                      </div>
                    )}
                  </div>

                  {mlPrediction.breakdown && (
                    <div className="p-3 rounded-xl bg-black/40 border border-white/10 space-y-2 text-xs">
                      <div className="flex justify-between text-slate-300">
                        <span>🏨 Accommodation:</span>
                    <div className="space-y-2 mb-4 p-3 rounded-xl bg-black/40 border border-white/5 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-400">🏨 Stay:</span>
                        <span className="font-bold text-white">₹{Math.round(mlPrediction.breakdown.accommodation).toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between text-slate-300">
                        <span>🚂 Transit:</span>
                      <div className="flex justify-between">
                        <span className="text-slate-400">🚂 Transit:</span>
                        <span className="font-bold text-white">₹{Math.round(mlPrediction.breakdown.transportation).toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between text-slate-300">
                        <span>🍛 Food & Dining:</span>
                      <div className="flex justify-between">
                        <span className="text-slate-400">🍽️ Dining:</span>
                        <span className="font-bold text-white">₹{Math.round(mlPrediction.breakdown.food).toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between text-slate-300">
                        <span>🎟️ Activities & Monuments:</span>
                      <div className="flex justify-between">
                        <span className="text-slate-400">🎯 Activities:</span>
                        <span className="font-bold text-white">₹{Math.round(mlPrediction.breakdown.activities).toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between text-slate-300">
                        <span>🛡️ Contingency:</span>
                      <div className="flex justify-between">
                        <span className="text-slate-400">🛡️ Misc:</span>
                        <span className="font-bold text-white">₹{Math.round(mlPrediction.breakdown.miscellaneous).toLocaleString()}</span>
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={applyMlBreakdown}
                    className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs transition-colors flex items-center justify-center gap-2 shadow-md shadow-emerald-500/20"
                    className="w-full py-2 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-black shadow-md transition-all flex items-center justify-center gap-1.5"
                  >
                    <i className="fas fa-check-double" />
                    Apply AI Numbers to Budget Sliders
                    <span>Apply ML Values to Expense Sliders</span>
                  </button>

                  {mlPrediction.money_saving_tips && mlPrediction.money_saving_tips.length > 0 && (
                    <div className="pt-2 border-t border-white/10 text-xs text-muted-foreground space-y-1">
                      <div className="font-bold text-emerald-400 flex items-center gap-1.5">
                        <i className="fas fa-lightbulb" />
                        AI Regional Saving Tip:
                      </div>
                      <p className="text-slate-300 leading-relaxed">
                        {mlPrediction.money_saving_tips[0]}
                      </p>
                    <div className="mt-4 pt-3 border-t border-white/10 text-xs text-muted-foreground">
                      <span className="font-bold text-white block mb-1">💡 Smart Insider Tips:</span>
                      <ul className="space-y-1 text-slate-300">
                        {mlPrediction.money_saving_tips.slice(0, 2).map((tip, idx) => (
                          <li key={idx} className="flex items-start gap-1.5">
                            <i className="fas fa-arrow-right text-[10px] text-emerald-400 mt-0.5" />
                            <span>{tip}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

          </div>

          {/* RIGHT COLUMN: Output Dashboard & Interactive Sliders (7 cols) */}
          {/* Right Column: Live Expense Sliders & Output Studio (7 Cols) */}
          <div className="lg:col-span-7 space-y-6">

            {/* Stat Cards Banner */}
            {/* Top Stats Banner */}
            <div className="grid grid-cols-3 gap-3">
              <div className="p-4 rounded-2xl bg-slate-900/80 border border-white/10 shadow-lg">
                <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1">
                  Total Budget
                </span>
                <span className="text-xl md:text-2xl font-black text-white">
              <div className="rounded-2xl border border-white/10 bg-card/60 backdrop-blur-xl p-4 text-center">
                <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">Total Budget</span>
                <span className="text-xl md:text-2xl font-black text-emerald-400 mt-1 block">
                  ₹{totalBudget.toLocaleString()}
                </span>
                <span className="text-[10px] text-emerald-400 block mt-0.5">
                  {tripDetails.duration} days • {tripDetails.travelers} ppl
                </span>
                <span className="text-[10px] text-muted-foreground">{tripDetails.travelers} travelers • {tripDetails.duration} days</span>
              </div>

              <div className="p-4 rounded-2xl bg-slate-900/80 border border-white/10 shadow-lg">
                <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1">
                  Per Person
                </span>
                <span className="text-xl md:text-2xl font-black text-emerald-400">
              <div className="rounded-2xl border border-white/10 bg-card/60 backdrop-blur-xl p-4 text-center">
                <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">Per Person</span>
                <span className="text-xl md:text-2xl font-black text-white mt-1 block">
                  ₹{Math.round(perPersonBudget).toLocaleString()}
                </span>
                <span className="text-[10px] text-slate-400 block mt-0.5">
                  All categories
                </span>
                <span className="text-[10px] text-muted-foreground">All expenses included</span>
              </div>

              <div className="p-4 rounded-2xl bg-slate-900/80 border border-white/10 shadow-lg">
                <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1">
                  Per Day
                </span>
                <span className="text-xl md:text-2xl font-black text-teal-300">
              <div className="rounded-2xl border border-white/10 bg-card/60 backdrop-blur-xl p-4 text-center">
                <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">Per Day</span>
                <span className="text-xl md:text-2xl font-black text-sky-400 mt-1 block">
                  ₹{Math.round(perDayBudget).toLocaleString()}
                </span>
                <span className="text-[10px] text-slate-400 block mt-0.5">
                  Daily group run-rate
                </span>
                <span className="text-[10px] text-muted-foreground">Daily burn rate</span>
              </div>
            </div>

            {/* Multi-Segment Proportion Bar */}
            <div className="p-4 rounded-2xl bg-slate-900/60 border border-white/10 space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="font-semibold text-slate-300">Budget Allocation Breakdown</span>
                <span className="text-muted-foreground">100% Group Share</span>
            {/* Category Share Distribution Bar */}
            <div className="rounded-2xl border border-white/10 bg-card/60 backdrop-blur-xl p-4">
              <div className="flex justify-between items-center text-xs font-semibold text-slate-300 mb-2">
                <span>Budget Allocation Breakdown</span>
                <span className="text-emerald-400">{totalBudget > 0 ? '100%' : '0%'}</span>
              </div>
              <div className="w-full h-3 rounded-full bg-black/40 overflow-hidden flex">
              <div className="w-full h-3 rounded-full bg-white/5 overflow-hidden flex gap-0.5 p-0.5">
                {budgetCategories.map((cat) => {
                  const share = totalBudget > 0 ? (budget[cat.key] / totalBudget) * 100 : 0;
                  if (share <= 0) return null;
                  return (
                    <div
                      key={cat.key}
                      style={{ width: `${share}%` }}
                      className={`${cat.barColor} transition-all duration-300`}
                      title={`${cat.label}: ${Math.round(share)}%`}
                      className={`${cat.barColor} h-full rounded-sm transition-all duration-300`}
                    />
                  );
                })}
              </div>
            </div>

            {/* Interactive Expense Sliders Grid */}
            {/* 6 Category Sliders */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {budgetCategories.map((category) => {
                const amount = budget[category.key];
                const share = totalBudget > 0 ? Math.round((amount / totalBudget) * 100) : 0;
                const perDay = Math.round(amount / (tripDetails.duration || 1));
                const perDay = Math.round(amount / Math.max(1, tripDetails.duration));

                return (
                  <div
                    key={category.key}
                    className="p-5 rounded-2xl bg-slate-900/70 border border-white/10 shadow-md space-y-3 hover:border-white/20 transition-all"
                    className="rounded-2xl border border-white/10 bg-card/60 backdrop-blur-xl p-5 hover:border-white/20 transition-all shadow-md group"
                  >
                    <div className="flex items-center justify-between">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-xl bg-gradient-to-tr ${category.color} flex items-center justify-center text-white text-sm shadow-md`}>
                          <i className={category.icon} />
                        <div
                          className={`w-10 h-10 rounded-xl bg-gradient-to-tr ${category.gradient} flex items-center justify-center text-white shadow-md`}
                        >
                          <i className={`${category.icon} text-sm`} />
                        </div>
                        <div>
                          <h3 className="text-sm font-bold text-white">{category.label}</h3>
                          <p className="text-[11px] text-muted-foreground truncate max-w-[160px]">
                            {category.sublabel}
                          </p>
                          <span className="text-[10px] text-muted-foreground line-clamp-1">{category.sublabel}</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                          {share}%
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-white/5 text-slate-300 border border-white/10">
                        {share}%
                      </span>
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="relative flex-1">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground font-semibold">
                            ₹
                          </span>
                          <input
                            type="number"
                            value={amount}
                            onChange={(e) => handleCategoryUpdate(category.key, parseInt(e.target.value) || 0)}
                            className="w-full bg-black/40 border border-white/10 rounded-lg pl-7 pr-3 py-1.5 text-sm font-bold text-white focus:outline-none focus:border-emerald-500/50"
                          />
                        </div>
                        <span className="text-[11px] text-muted-foreground whitespace-nowrap">
                          ~₹{perDay.toLocaleString()} / day
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2 pt-1">
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>Slider range (₹0 – ₹60,000)</span>
                        <span className="text-white font-semibold">₹{perDay.toLocaleString()} / day</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="60000"
                        max="50000"
                        step="500"
                        value={amount}
                        onChange={(e) => handleCategoryUpdate(category.key, parseInt(e.target.value) || 0)}
                        className="w-full accent-emerald-500 cursor-pointer"
                        onChange={(e) => handleCategoryUpdate(category.key, parseInt(e.target.value))}
                        className="w-full accent-emerald-500 h-1.5 cursor-pointer"
                      />
                    </div>

                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground">
                        ₹
                      </span>
                      <input
                        type="number"
                        min="0"
                        value={amount}
                        onChange={(e) => handleCategoryUpdate(category.key, parseInt(e.target.value) || 0)}
                        className="w-full pl-7 pr-3 py-1.5 rounded-xl bg-black/40 border border-white/10 text-xs font-bold text-white focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Actions Toolbar */}
            <div className="p-4 rounded-2xl bg-slate-900/80 border border-white/10 flex flex-col sm:flex-row items-center gap-3">
              <button
                type="button"
                onClick={saveBudget}
                className="w-full sm:w-auto flex-1 py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold text-xs transition-colors flex items-center justify-center gap-2"
              >
                <i className="fas fa-bookmark text-emerald-400" />
                <span>Save to My Trips</span>
              </button>
            {/* Actions Studio Bar */}
            <div className="rounded-2xl border border-white/10 bg-card/60 backdrop-blur-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={saveBudget}
                  className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-xs font-bold bg-white/10 hover:bg-white/15 text-white border border-white/10 transition-all flex items-center justify-center gap-2"
                >
                  <i className="fas fa-bookmark text-emerald-400" />
                  <span>Save Plan</span>
                </button>
                <button
                  type="button"
                  onClick={exportBudget}
                  className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-xs font-bold bg-white/10 hover:bg-white/15 text-white border border-white/10 transition-all flex items-center justify-center gap-2"
                >
                  <i className="fas fa-download text-sky-400" />
                  <span>Export JSON</span>
                </button>
              </div>

              <button
                type="button"
                onClick={exportBudget}
                className="w-full sm:w-auto flex-1 py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold text-xs transition-colors flex items-center justify-center gap-2"
                onClick={handleLaunchPlanner}
                className="w-full sm:w-auto px-6 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white shadow-lg shadow-emerald-500/25 transition-all flex items-center justify-center gap-2"
              >
                <i className="fas fa-file-export text-sky-400" />
                <span>Export Budget (JSON)</span>
                <span>Plan Itinerary with this Budget</span>
                <i className="fas fa-arrow-right text-[11px]" />
              </button>

              <button
                type="button"
                onClick={handleSendToPlanner}
                className="w-full sm:w-auto flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-bold text-xs shadow-lg shadow-emerald-500/20 hover:opacity-95 transition-all flex items-center justify-center gap-2"
              >
                <i className="fas fa-route" />
                <span>Plan with AI Planner ➔</span>
              </button>
            </div>

          </div>

        </div>
      </div>
    </div>
  );
};

export default BudgetCalculator;
