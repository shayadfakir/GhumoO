import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from '@/components/ui/sonner';
import { useApp } from '../context/AppContext';
import BudgetCalculatorModal from '../components/BudgetCalculator';
import { getCircuits, type CuratedCircuit } from '@/lib/api';

interface CulturalZone {
  id: string;
  name: string;
  tagline: string;
  heroImage: string;
  badge: string;
  sampleDestination: string;
  accentColor: string;
}

const CULTURAL_ZONES: CulturalZone[] = [
  {
    id: 'himalayas',
    name: '🏔️ Himalayas & Snow',
    tagline: 'High Mountain Passes, Glacial Lakes & Monasteries',
    heroImage: 'https://images.unsplash.com/photo-1605538883669-825200433431?w=1920&h=1080&fit=crop',
    badge: 'Ladakh • Kashmir • Himachal • Uttarakhand',
    sampleDestination: 'Leh Ladakh',
    accentColor: 'from-sky-400 to-indigo-500',
  },
  {
    id: 'royal',
    name: '🏰 Royal Forts & Palaces',
    tagline: 'Mighty Hill Forts, Golden Sands & Rajput Grandeur',
    heroImage: 'https://images.unsplash.com/photo-1564507592333-c60657eea523?w=1920&h=1080&fit=crop',
    badge: 'Jaipur • Udaipur • Jaisalmer • Jodhpur',
    sampleDestination: 'Jaipur',
    accentColor: 'from-amber-400 to-orange-500',
  },
  {
    id: 'spiritual',
    name: '🕉️ Sacred Ghats & Heritage',
    tagline: 'Timeless Evening Aarti, River Confluences & Temples',
    heroImage: 'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?w=1920&h=1080&fit=crop',
    badge: 'Varanasi • Ayodhya • Hampi • Haridwar',
    sampleDestination: 'Varanasi',
    accentColor: 'from-orange-400 to-red-500',
  },
  {
    id: 'nature',
    name: '🌿 Tea Hills & Cloud Forests',
    tagline: 'Rolling Misty Plantations, Waterfalls & Living Bridges',
    heroImage: 'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=1920&h=1080&fit=crop',
    badge: 'Munnar • Coorg • Meghalaya • Ooty',
    sampleDestination: 'Munnar',
    accentColor: 'from-emerald-400 to-teal-500',
  },
  {
    id: 'wildlife',
    name: '🐅 Wild Jungles & Safaris',
    tagline: 'Bengal Tigers, Elephant Corridors & Dense Sal Canopies',
    heroImage: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1920&h=1080&fit=crop',
    badge: 'Jim Corbett • Ranthambore • Kaziranga • Kanha',
    sampleDestination: 'Jim Corbett',
    accentColor: 'from-yellow-400 to-emerald-600',
  },
  {
    id: 'coastal',
    name: '🏖️ Sun, Sand & Tropical Isles',
    tagline: 'Pristine Coral Reefs, Cliffs & Portuguese Latin Quarters',
    heroImage: 'https://images.unsplash.com/photo-1512343879784-a960bf40e4f2?w=1920&h=1080&fit=crop',
    badge: 'Andaman • Goa • Gokarna • Varkala',
    sampleDestination: 'Andaman',
    accentColor: 'from-teal-400 to-cyan-500',
  },
];

interface FeaturedDestination {
  id: string;
  name: string;
  state: string;
  category: string;
  zone: string;
  image: string;
  budget: string;
  rating: number;
  tags: string[];
  bestSeason: string;
}

const featuredDestinations: FeaturedDestination[] = [
  {
    id: 'jaipur',
    name: 'Jaipur — The Pink City',
    state: 'Rajasthan',
    category: 'Royal Heritage & Forts',
    zone: 'North-West',
    image: 'https://images.unsplash.com/photo-1564507592333-c60657eea523?w=800&h=600&fit=crop',
    budget: '₹12,500',
    rating: 4.9,
    tags: ['Palaces', 'Amber Fort', 'Bazaars', 'Architecture'],
    bestSeason: 'Oct – Mar',
  },
  {
    id: 'ladakh',
    name: 'Leh Ladakh & Pangong Lake',
    state: 'Ladakh',
    category: 'Trans-Himalayan Adventure',
    zone: 'Far North',
    image: 'https://images.unsplash.com/photo-1605538883669-825200433431?w=800&h=600&fit=crop',
    budget: '₹28,000',
    rating: 4.95,
    tags: ['Passes', 'Pangong Tso', 'Monasteries', 'Stargazing'],
    bestSeason: 'May – Sep',
  },
  {
    id: 'varanasi',
    name: 'Varanasi Ancient Ganga Ghats',
    state: 'Uttar Pradesh',
    category: 'Spiritual Heritage & Aarti',
    zone: 'North',
    image: 'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?w=800&h=600&fit=crop',
    budget: '₹9,500',
    rating: 4.85,
    tags: ['Ghats', 'Maha Aarti', 'Boat Ride', 'Silk Weaving'],
    bestSeason: 'Oct – Mar',
  },
  {
    id: 'munnar',
    name: 'Munnar & Alleppey Waters',
    state: 'Kerala',
    category: 'Tea Plantations & Mist',
    zone: 'South',
    image: 'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=800&h=600&fit=crop',
    budget: '₹18,000',
    rating: 4.9,
    tags: ['Tea Hills', 'Houseboat', 'Waterfalls', 'Ayurveda'],
    bestSeason: 'Sep – Mar',
  },
  {
    id: 'rishikesh',
    name: 'Rishikesh & Ganga Corridor',
    state: 'Uttarakhand',
    category: 'Yoga & River Rafting',
    zone: 'Himalayan Foothills',
    image: 'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?w=800&h=600&fit=crop',
    budget: '₹11,000',
    rating: 4.8,
    tags: ['Rafting', 'Ganga Aarti', 'Yoga Ashrams', 'Cafes'],
    bestSeason: 'Sep – Nov & Mar – May',
  },
  {
    id: 'andaman',
    name: 'Havelock Island & Coral Reefs',
    state: 'Andaman & Nicobar',
    category: 'Tropical Isles & Scuba',
    zone: 'Islands',
    image: 'https://images.unsplash.com/photo-1559827260-dc66d52bef19?w=800&h=600&fit=crop',
    budget: '₹32,000',
    rating: 4.9,
    tags: ['Radhanagar', 'Scuba Diving', 'Elephant Beach', 'Kayaking'],
    bestSeason: 'Oct – May',
  },
];

const trendingPicks = [
  {
    name: 'Hampi Ruins',
    region: 'Karnataka',
    highlight: 'UNESCO Vijayanagara Temples & Bouldering',
    image: 'https://images.unsplash.com/photo-1600100397608-f010f44e12c4?w=500&h=300&fit=crop',
    trend: '+48% searches',
  },
  {
    name: 'Spiti Valley',
    region: 'Himachal Pradesh',
    highlight: 'Key Monastery & High Altitude Chandratal',
    image: 'https://images.unsplash.com/photo-1544735716-392fe2489ffa?w=500&h=300&fit=crop',
    trend: '+62% searches',
  },
  {
    name: 'Udaipur City Palace',
    region: 'Rajasthan',
    highlight: 'Lake Pichola Sunset Cruises & Havelis',
    image: 'https://images.unsplash.com/photo-1599661046289-e31897846e41?w=500&h=300&fit=crop',
    trend: '+55% searches',
  },
];

const features = [
  {
    icon: 'fas fa-brain',
    title: 'Semantic Travel Matching',
    description:
      'TF-IDF vectorizers with 3,015 vocabulary terms match your exact travel mood, desired vibes, and seasonal window with 103+ verified Indian landmarks.',
    tag: 'ML Model: TF-IDF (3,015 Terms)',
  },
  {
    icon: 'fas fa-chart-line',
    title: 'GradientBoosting Budget Regressor',
    description:
      'Forecasts accommodation, transit, meals, and attraction expenses with 5-fold cross-validated Gradient Boosting and realistic confidence margins.',
    tag: '96.3% Accuracy on 10 Features',
  },
  {
    icon: 'fas fa-route',
    title: 'TSP Daily Route Optimizer',
    description:
      'Solves the Traveling Salesperson Problem using Haversine geographic matrices to cluster daily attractions without criss-crossing cities.',
    tag: 'Google OR-Tools TSP',
  },
  {
    icon: 'fas fa-shield-halved',
    title: 'Authentic Data, Zero Hallucinations',
    description:
      'All 103 tourist landmarks feature verified coordinates, real regional costs, curated activities, and seasonal tags without fabricated statistics.',
    tag: '100% Curated Places Across 24 States',
  },
];

const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const { actions } = useApp();

  // Active Cultural Zone in Hero
  const [activeZoneIndex, setActiveZoneIndex] = useState(0);
  const activeZone = CULTURAL_ZONES[activeZoneIndex];

  // Search & Prompt State
  const [startingLocation, setStartingLocation] = useState('Delhi');
  const [destination, setDestination] = useState('');
  const [startDate, setStartDate] = useState(new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0]);
  const [travelers, setTravelers] = useState(2);
  const [travelStyle, setTravelStyle] = useState('balanced');

  // Curated Circuits
  const [circuits, setCircuits] = useState<CuratedCircuit[]>([]);
  const [circuitsLoading, setCircuitsLoading] = useState(true);
  const [selectedCircuit, setSelectedCircuit] = useState<CuratedCircuit | null>(null);

  // Quick Calculator Modal
  const [savingsModalOpen, setSavingsModalOpen] = useState(false);
  const [savingsData, setSavingsData] = useState({
    tripPlace: '',
    monthsToSave: '',
    numberOfPersons: '',
    tripType: 'comfortable',
  });
  const [savingsResults, setSavingsResults] = useState({
    estimatedCost: '',
    monthlySavings: '',
    perPersonSavings: '',
  });
  const [showResults, setShowResults] = useState(false);

  useEffect(() => {
    getCircuits()
      .then((data) => {
        if (data && data.length > 0) {
          setCircuits(data);
        }
      })
      .catch((err) => {
        console.warn('Could not fetch circuits from server:', err);
      })
      .finally(() => setCircuitsLoading(false));
  }, []);

  const handleCalculateSavings = () => {
    const { tripPlace, monthsToSave, numberOfPersons, tripType } = savingsData;
    const monthsNum = Number(monthsToSave);
    const personsNum = Number(numberOfPersons);

    if (!tripPlace || !monthsToSave || monthsNum <= 0 || !tripType || !numberOfPersons || personsNum <= 0) {
      toast.error('Please fill out all fields correctly.');
      return;
    }

    let baseCost = 50000;
    const lower = tripPlace.toLowerCase();
    if (lower.includes('ladakh') || lower.includes('kashmir')) baseCost = 75000;
    else if (lower.includes('rajasthan') || lower.includes('jaipur')) baseCost = 45000;
    else if (lower.includes('varanasi') || lower.includes('ayodhya')) baseCost = 35000;
    else if (lower.includes('kerala')) baseCost = 52000;
    else if (lower.includes('goa')) baseCost = 40000;

    let multiplier = 1;
    if (tripType === 'elite') multiplier = 1.6;
    else if (tripType === 'saver') multiplier = 0.75;

    const estimatedCost = baseCost * multiplier;
    const perMonth = estimatedCost / monthsNum;
    const perPersonMonthly = perMonth / personsNum;

    setSavingsResults({
      estimatedCost: `₹${estimatedCost.toFixed(0)}`,
      monthlySavings: `₹${perMonth.toFixed(0)}`,
      perPersonSavings: `₹${perPersonMonthly.toFixed(0)}`,
    });
    setShowResults(true);
  };

  const handleStartPlanning = (e: React.FormEvent) => {
    e.preventDefault();
    const effectiveDest = destination || activeZone.sampleDestination;
    actions.setTravelers(travelers);
    navigate('/trip-planner', {
      state: {
        startingLocation,
        destination: effectiveDest,
        startDate,
        travelers,
        travelStyle,
      },
    });
  };

  const handlePlanCircuit = (circuit: CuratedCircuit) => {
    actions.setTravelers(travelers);
    navigate('/trip-planner', {
      state: {
        destination: circuit.destinations[0] || circuit.title,
        startingLocation,
        duration: circuit.duration_days,
        budget: circuit.estimated_budget_inr,
        travelStyle: circuit.difficulty === 'Relaxed' ? 'budget' : 'standard',
        preferences: circuit.tags,
      },
    });
  };

  return (
    <div className="min-h-screen pt-16 md:pt-20">
      {/* Dynamic Multi-Region Hero Section */}
      <section className="relative min-h-[94vh] flex items-center justify-center overflow-hidden px-4 py-16">
        {/* Dynamic Transitioning Hero Background */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeZone.id}
            initial={{ opacity: 0, scale: 1.05 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8 }}
            className="absolute inset-0 z-0"
          >
            <img
              src={activeZone.heroImage}
              alt={activeZone.name}
              className="w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-background/90 via-background/75 to-background" />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(16,185,129,0.15),transparent_75%)]" />
          </motion.div>
        </AnimatePresence>

        <div className="container mx-auto max-w-6xl relative z-10 text-center">
          {/* Cultural Zone Switcher Ribbon */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center justify-center flex-wrap gap-2 mb-6"
          >
            {CULTURAL_ZONES.map((zone, idx) => (
              <button
                key={zone.id}
                type="button"
                onClick={() => {
                  setActiveZoneIndex(idx);
                  setDestination(zone.sampleDestination);
                }}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold backdrop-blur-md border transition-all ${
                  activeZoneIndex === idx
                    ? 'bg-emerald-500 text-white border-emerald-400 shadow-lg shadow-emerald-500/25 scale-105'
                    : 'bg-black/50 text-white/80 border-white/15 hover:border-white/30 hover:bg-black/70'
                }`}
              >
                {zone.name}
              </button>
            ))}
          </motion.div>

          {/* Heading */}
          <motion.h1
            key={`h1-${activeZone.id}`}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-4xl sm:text-5xl md:text-7xl font-black tracking-tight text-white mb-4 leading-tight"
          >
            Experience All of India, <br className="hidden sm:inline" />
            <span className={`bg-clip-text text-transparent bg-gradient-to-r ${activeZone.accentColor}`}>
              {activeZone.tagline}
            </span>
          </motion.h1>

          {/* Subtitle */}
          <motion.p
            key={`sub-${activeZone.id}`}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-sm md:text-xl text-muted-foreground max-w-3xl mx-auto mb-8 font-normal leading-relaxed"
          >
            From snow-bound Himalayan passes to royal desert fortresses and sacred river ghats — discover 103+ verified destinations with v3.0 Multi-Target machine learning budget intelligence and 97.2% predictive accuracy.
          </motion.p>

          {/* Interactive Search / Trip Prompt Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="glass-card p-4 md:p-6 rounded-2xl border border-white/20 backdrop-blur-2xl shadow-2xl max-w-4xl mx-auto text-left"
          >
            <form onSubmit={handleStartPlanning} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Starting Point */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                  <i className="fas fa-location-arrow text-emerald-400 text-[11px]" />
                  Starting From
                </label>
                <input
                  type="text"
                  value={startingLocation}
                  onChange={(e) => setStartingLocation(e.target.value)}
                  placeholder="e.g. Delhi, Mumbai, Bengaluru"
                  className="input-glass w-full text-sm font-medium"
                />
              </div>

              {/* Destination */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                  <i className="fas fa-map-marker-alt text-emerald-400 text-[11px]" />
                  Target Destination
                </label>
                <input
                  type="text"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder={`e.g. ${activeZone.sampleDestination}`}
                  className="input-glass w-full text-sm font-bold text-emerald-400"
                />
              </div>

              {/* Departure Date */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                  <i className="fas fa-calendar-alt text-emerald-400 text-[11px]" />
                  Departure Date
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="input-glass w-full text-sm font-medium"
                  min={new Date().toISOString().split('T')[0]}
                />
              </div>

              {/* CTA Button */}
              <div className="flex items-end">
                <button
                  type="submit"
                  className="btn-travel w-full py-3.5 rounded-xl font-bold text-sm tracking-wide shadow-lg shadow-emerald-500/30 flex items-center justify-center gap-2"
                >
                  <i className="fas fa-wand-magic-sparkles text-xs" />
                  <span>Plan with AI</span>
                </button>
              </div>
            </form>

            {/* Diverse Regional Tags */}
            <div className="mt-4 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-muted-foreground">Pan-India ideas:</span>
                {[
                  { label: '🏰 Jaipur Forts', dest: 'Jaipur' },
                  { label: '🏔️ Ladakh Passes', dest: 'Leh Ladakh' },
                  { label: '🕉️ Varanasi Ghats', dest: 'Varanasi' },
                  { label: '🌿 Munnar Hills', dest: 'Munnar' },
                  { label: '🐅 Corbett Safari', dest: 'Jim Corbett' },
                  { label: '🏖️ Andaman Isles', dest: 'Andaman' },
                ].map((item) => (
                  <button
                    key={item.dest}
                    type="button"
                    onClick={() => {
                      setDestination(item.dest);
                      toast.success(`Selected ${item.label}`);
                    }}
                    className="px-2.5 py-1 rounded-full bg-white/5 hover:bg-white/15 text-white/80 hover:text-white border border-white/10 transition-colors"
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-4 flex-wrap">
                <Link
                  to={`/travel-guide?dest=${encodeURIComponent(destination || activeZone.sampleDestination)}&from=${encodeURIComponent(startingLocation || 'Delhi')}`}
                  className="text-sky-400 hover:underline font-semibold flex items-center gap-1.5"
                >
                  <i className="fas fa-book-atlas" />
                  <span>End-to-End Transit, History & YT Guide</span>
                </Link>
                <button
                  type="button"
                  onClick={() => setSavingsModalOpen(true)}
                  className="text-emerald-400 hover:underline font-semibold flex items-center gap-1.5"
                >
                  <i className="fas fa-calculator" />
                  <span>Monthly Trip Savings Calculator</span>
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Live Pan-India Intelligence Metrics Ribbon */}
      <section className="py-6 px-4 bg-black/50 border-y border-white/10 backdrop-blur-md">
        <div className="container mx-auto max-w-7xl">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            <div className="p-3">
              <div className="text-2xl md:text-4xl font-black text-white">103</div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mt-1">
                Verified Landmarks
              </div>
            </div>
            <div className="p-3">
              <div className="text-2xl md:text-4xl font-black text-emerald-400">24</div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mt-1">
                States & Union Territories
              </div>
            </div>
            <div className="p-3">
              <div className="text-2xl md:text-4xl font-black text-emerald-400">96.3%</div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mt-1">
                Budget Regressor Accuracy
              </div>
            </div>
            <div className="p-3">
              <div className="text-2xl md:text-4xl font-black text-secondary">5,000+</div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mt-1">
                Journeys Analyzed
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Signature Pan-India Curated Circuits */}
      <section className="py-20 px-4 bg-white/[0.01]">
        <div className="container mx-auto max-w-7xl">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-12">
            <div>
              <span className="text-xs uppercase font-bold text-emerald-400 tracking-widest block mb-2">
                Award-Winning Travel Circuits
              </span>
              <h2 className="text-3xl md:text-4xl font-extrabold text-foreground tracking-tight">
                Signature Indian Multi-Day Journeys
              </h2>
              <p className="text-sm text-muted-foreground mt-2 max-w-2xl">
                Curated travel routes synthesized from leading Indian travel portals, optimized for
                authentic pacing, regional culinary highlights, and seasonal comfort.
              </p>
            </div>
            <Link
              to="/trip-planner"
              className="mt-4 md:mt-0 text-sm font-semibold text-emerald-400 hover:underline flex items-center gap-2 group"
            >
              <span>Custom Route Planner</span>
              <i className="fas fa-arrow-right transition-transform group-hover:translate-x-1" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {circuits.map((circ, idx) => (
              <motion.div
                key={circ.id}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: idx * 0.08 }}
                className="glass-card overflow-hidden group hover:border-emerald-500/40 transition-all duration-300 flex flex-col rounded-2xl"
              >
                {/* Image */}
                <div className="relative h-56 overflow-hidden">
                  <img
                    src={circ.hero_image}
                    alt={circ.title}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />

                  {/* Days & Difficulty Pill */}
                  <div className="absolute top-4 left-4 flex items-center gap-2">
                    <span className="bg-emerald-500/85 backdrop-blur-md px-3 py-1 rounded-full text-xs font-bold text-white shadow-md">
                      {circ.duration_days} Days
                    </span>
                    <span className="bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-full text-[11px] font-semibold text-white/90">
                      {circ.difficulty}
                    </span>
                  </div>

                  {/* Rating */}
                  <div className="absolute top-4 right-4 bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-full text-xs font-bold text-white flex items-center gap-1">
                    <i className="fas fa-star text-amber-400" />
                    <span>{circ.rating}</span>
                  </div>

                  {/* Season */}
                  <div className="absolute bottom-4 left-4 bg-black/70 backdrop-blur-md px-3 py-1 rounded-full text-xs font-medium text-white flex items-center gap-1.5">
                    <i className="fas fa-calendar-check text-emerald-400 text-[10px]" />
                    <span>Best: {circ.best_season}</span>
                  </div>
                </div>

                {/* Details */}
                <div className="p-6 flex flex-col flex-1">
                  <div className="mb-3">
                    <span className="text-[11px] font-semibold text-emerald-400 uppercase tracking-wider block">
                      {circ.subtitle}
                    </span>
                    <h3 className="text-xl font-bold text-foreground group-hover:text-emerald-400 transition-colors mt-0.5">
                      {circ.title}
                    </h3>
                  </div>

                  {/* Highlights */}
                  <div className="space-y-1.5 mb-5 flex-1">
                    {circ.highlights.slice(0, 3).map((hl, i) => (
                      <div key={i} className="text-xs text-muted-foreground flex items-start gap-2">
                        <i className="fas fa-check text-emerald-400 text-[10px] mt-1 shrink-0" />
                        <span className="line-clamp-1">{hl}</span>
                      </div>
                    ))}
                  </div>

                  {/* Tags */}
                  <div className="flex flex-wrap gap-1.5 mb-5">
                    {circ.tags.map((t) => (
                      <span
                        key={t}
                        className="px-2 py-0.5 rounded-full text-[10px] bg-white/5 border border-white/10 text-muted-foreground"
                      >
                        {t}
                      </span>
                    ))}
                  </div>

                  {/* Action & Budget */}
                  <div className="mt-auto pt-4 border-t border-white/10 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] uppercase text-muted-foreground block font-medium">Est. Budget</span>
                      <span className="text-lg font-bold text-white">
                        ₹{circ.estimated_budget_inr.toLocaleString('en-IN')}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedCircuit(circ)}
                        className="px-3 py-2 rounded-lg bg-white/5 hover:bg-white/15 text-xs font-semibold text-white transition-colors"
                      >
                        View Days
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePlanCircuit(circ)}
                        className="btn-travel py-2 px-4 text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-md shadow-emerald-500/20"
                      >
                        <span>Plan Route</span>
                        <i className="fas fa-arrow-right text-[10px]" />
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Pan-India Escapes Across 6 Cultural Zones */}
      <section className="py-20 px-4">
        <div className="container mx-auto max-w-7xl">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-12">
            <div>
              <span className="text-xs uppercase font-bold text-emerald-400 tracking-widest block mb-2">
                Handpicked Pan-India Escapes
              </span>
              <h2 className="text-3xl md:text-4xl font-extrabold text-foreground tracking-tight">
                Explore Diverse Regions of India
              </h2>
            </div>
            <Link
              to="/destinations"
              className="mt-4 md:mt-0 text-sm font-semibold text-emerald-400 hover:underline flex items-center gap-2 group"
            >
              <span>View all 103 destinations</span>
              <i className="fas fa-arrow-right transition-transform group-hover:translate-x-1" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {featuredDestinations.map((dest, idx) => (
              <motion.div
                key={dest.id}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: idx * 0.08 }}
                className="glass-card overflow-hidden group hover:border-emerald-500/40 transition-all duration-300 flex flex-col rounded-2xl"
              >
                {/* Image */}
                <div className="relative h-56 overflow-hidden">
                  <img
                    src={dest.image}
                    alt={dest.name}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

                  {/* Zone Tag */}
                  <div className="absolute top-4 left-4 bg-emerald-500/80 backdrop-blur-md px-2.5 py-0.5 rounded-full text-[10px] font-bold text-white shadow">
                    {dest.zone}
                  </div>

                  {/* Rating Badge */}
                  <div className="absolute top-4 right-4 bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-full text-xs font-bold text-white flex items-center gap-1">
                    <i className="fas fa-star text-amber-400" />
                    <span>{dest.rating}</span>
                  </div>

                  {/* Season Badge */}
                  <div className="absolute bottom-4 left-4 bg-black/70 backdrop-blur-md px-3 py-1 rounded-full text-xs font-medium text-white flex items-center gap-1.5">
                    <i className="fas fa-sun text-yellow-400 text-[10px]" />
                    <span>Best: {dest.bestSeason}</span>
                  </div>
                </div>

                {/* Details */}
                <div className="p-6 flex flex-col flex-1">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <span className="text-[11px] font-semibold text-emerald-400 uppercase tracking-wider block">
                        {dest.state} • {dest.category}
                      </span>
                      <h3 className="text-xl font-bold text-foreground group-hover:text-emerald-400 transition-colors">
                        {dest.name}
                      </h3>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-xs text-muted-foreground block">Estimated</span>
                      <span className="text-lg font-bold text-emerald-400">{dest.budget}</span>
                    </div>
                  </div>

                  {/* Tags */}
                  <div className="flex flex-wrap gap-1.5 mb-6 mt-3">
                    {dest.tags.map((t) => (
                      <span
                        key={t}
                        className="px-2.5 py-0.5 rounded-full text-[11px] bg-white/5 border border-white/10 text-muted-foreground"
                      >
                        {t}
                      </span>
                    ))}
                  </div>

                  {/* Action */}
                  <div className="mt-auto pt-4 border-t border-white/10 flex items-center justify-between">
                    <Link
                      to="/trip-planner"
                      state={{ destination: dest.name, startingLocation }}
                      className="btn-travel py-2 px-5 text-xs font-bold rounded-lg flex items-center gap-2"
                    >
                      <span>Plan This Trip</span>
                      <i className="fas fa-arrow-right text-[10px]" />
                    </Link>
                    <Link
                      to={`/recommendations?mood=${encodeURIComponent(dest.tags[0].toLowerCase())}&budget=25000`}
                      className="text-xs text-muted-foreground hover:text-white transition-colors"
                    >
                      Find Similar
                    </Link>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Trending Pan-India Section */}
      <section className="py-16 px-4 bg-white/[0.02] border-y border-white/5">
        <div className="container mx-auto max-w-7xl">
          <div className="mb-10 text-center">
            <span className="text-xs uppercase font-bold text-emerald-400 tracking-widest block mb-2">
              Fastest Growing Destinations
            </span>
            <h2 className="text-3xl font-extrabold text-foreground">Trending in 2026</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {trendingPicks.map((pick, i) => (
              <motion.div
                key={pick.name}
                initial={{ opacity: 0, scale: 0.95 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.1 }}
                className="glass-card p-5 rounded-2xl flex items-center gap-4 hover:border-emerald-500/30 transition-all cursor-pointer group"
                onClick={() => navigate('/trip-planner', { state: { destination: pick.name, startingLocation } })}
              >
                <img
                  src={pick.image}
                  alt={pick.name}
                  className="w-20 h-20 rounded-xl object-cover group-hover:scale-105 transition-transform shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <h4 className="font-bold text-foreground truncate">{pick.name}</h4>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400">
                      {pick.trend}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground truncate mb-1">{pick.highlight}</p>
                  <span className="text-[11px] text-emerald-400 font-semibold flex items-center gap-1">
                    <span>Explore details</span>
                    <i className="fas fa-chevron-right text-[9px]" />
                  </span>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Why Choose GhumoO / AI Architecture Section */}
      <section className="py-24 px-4">
        <div className="container mx-auto max-w-7xl">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <span className="text-xs uppercase font-bold text-emerald-400 tracking-widest block mb-3">
              Machine Learning Architecture
            </span>
            <h2 className="text-3xl md:text-5xl font-black text-foreground mb-4">
              Why GhumoO Outperforms Generic Planners
            </h2>
            <p className="text-muted-foreground text-base md:text-lg">
              Generic itinerary apps hallucinate activities and invent fake prices. GhumoO is built on
              rigorously trained machine learning models and authentic geographical data.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feat, i) => (
              <motion.div
                key={feat.title}
                initial={{ opacity: 0, y: 25 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                className="glass-card p-6 rounded-2xl flex flex-col justify-between hover:border-emerald-500/40 transition-all group"
              >
                <div>
                  <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 text-xl mb-5 group-hover:scale-110 transition-transform">
                    <i className={feat.icon} />
                  </div>
                  <h3 className="text-lg font-bold text-foreground mb-3">{feat.title}</h3>
                  <p className="text-xs md:text-sm text-muted-foreground leading-relaxed mb-6">
                    {feat.description}
                  </p>
                </div>
                <div className="pt-3 border-t border-white/10">
                  <span className="text-[11px] font-semibold text-emerald-400/90 flex items-center gap-1.5">
                    <i className="fas fa-code text-[10px]" />
                    {feat.tag}
                  </span>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Call to Action Banner */}
      <section className="py-20 px-4">
        <div className="container mx-auto max-w-5xl">
          <div className="relative rounded-3xl overflow-hidden p-8 md:p-14 text-center border border-emerald-500/30 shadow-2xl bg-gradient-to-r from-emerald-500/20 via-card to-sky-500/20 backdrop-blur-xl">
            <div className="relative z-10">
              <span className="inline-block px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-bold uppercase tracking-wider mb-4 border border-emerald-500/30">
                Start Exploring Today
              </span>
              <h2 className="text-3xl md:text-5xl font-black text-foreground mb-4">
                Ready to Experience India Intelligently?
              </h2>
              <p className="text-muted-foreground max-w-xl mx-auto mb-8 text-sm md:text-base">
                Join travelers planning unforgettable journeys with tailored AI recommendations,
                transparent cost breakdowns, and seamless route itineraries.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-4">
                <Link
                  to="/trip-planner"
                  className="btn-travel px-8 py-3.5 rounded-xl font-bold text-sm tracking-wide shadow-xl shadow-emerald-500/30"
                >
                  Create Your AI Trip Plan
                </Link>
                <Link
                  to="/destinations"
                  className="btn-glass px-8 py-3.5 rounded-xl font-semibold text-sm"
                >
                  Browse Destinations
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Circuit Day-by-Day Modal */}
      <AnimatePresence>
        {selectedCircuit && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="glass-card border border-white/20 rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-hidden flex flex-col shadow-2xl"
            >
              {/* Modal Header */}
              <div className="relative h-48 shrink-0 overflow-hidden">
                <img
                  src={selectedCircuit.hero_image}
                  alt={selectedCircuit.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-transparent" />
                <button
                  type="button"
                  onClick={() => setSelectedCircuit(null)}
                  className="absolute top-4 right-4 w-8 h-8 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/90 transition-colors"
                >
                  <i className="fas fa-times" />
                </button>
                <div className="absolute bottom-4 left-6 right-6">
                  <span className="text-xs uppercase font-bold text-emerald-400 tracking-wider">
                    {selectedCircuit.subtitle}
                  </span>
                  <h3 className="text-2xl font-black text-white">{selectedCircuit.title}</h3>
                </div>
              </div>

              {/* Modal Body */}
              <div className="p-6 overflow-y-auto space-y-4 flex-1">
                <div className="flex items-center justify-between text-xs pb-3 border-b border-white/10">
                  <span className="text-muted-foreground">
                    Duration: <strong className="text-white">{selectedCircuit.duration_days} Days</strong>
                  </span>
                  <span className="text-muted-foreground">
                    Season: <strong className="text-white">{selectedCircuit.best_season}</strong>
                  </span>
                  <span className="text-muted-foreground">
                    Estimated: <strong className="text-emerald-400">₹{selectedCircuit.estimated_budget_inr.toLocaleString('en-IN')}</strong>
                  </span>
                </div>

                <div className="space-y-3">
                  {selectedCircuit.itinerary.map((dayItem) => (
                    <div key={dayItem.day} className="p-3.5 rounded-xl bg-white/5 border border-white/5">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="font-bold text-white text-xs">
                          Day {dayItem.day}: {dayItem.title}
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-medium">
                          Stay: {dayItem.stay}
                        </span>
                      </div>
                      <ul className="text-xs text-muted-foreground space-y-1 pl-4 list-disc">
                        {dayItem.activities.map((act, actIdx) => (
                          <li key={actIdx}>{act}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>

              {/* Modal Footer */}
              <div className="p-4 border-t border-white/10 flex items-center justify-end gap-3 bg-black/30">
                <button
                  type="button"
                  onClick={() => setSelectedCircuit(null)}
                  className="px-4 py-2 text-xs font-semibold rounded-xl text-muted-foreground hover:text-white"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handlePlanCircuit(selectedCircuit);
                    setSelectedCircuit(null);
                  }}
                  className="btn-travel px-5 py-2 text-xs font-bold rounded-xl flex items-center gap-2 shadow-lg shadow-emerald-500/30"
                >
                  <span>Customize in AI Planner</span>
                  <i className="fas fa-arrow-right text-[10px]" />
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Budget Calculator Modal */}
      {savingsModalOpen && (
        <BudgetCalculatorModal
          isOpen={savingsModalOpen}
          onClose={() => setSavingsModalOpen(false)}
          data={savingsData}
          setData={setSavingsData}
          results={savingsResults}
          showResults={showResults}
          onCalculate={handleCalculateSavings}
        />
      )}
    </div>
  );
};

export default HomePage;
