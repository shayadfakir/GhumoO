import React, { useState, useEffect, useMemo } from 'react';
import { useLocation, Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useApp } from '../context/AppContext';
import { toast } from '@/components/ui/sonner';
import ItineraryMap from '@/components/ItineraryMap';
import { EndToEndTravelGuide } from '@/components/EndToEndTravelGuide';
import {
  generateItinerary,
  getItineraryById,
  updateItinerary,
  recalculateItineraryRoute,
  regenerateDayItinerary,
  getCatalog,
  recordInteraction,
  isLoggedIn,
  type FullItinerary,
  type FullDayItinerary,
  type FullItineraryStop,
  type CatalogPlace,
} from '@/lib/api';

const TripResults: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { actions } = useApp();

  const trip = location.state?.trip;
  const initialItinerary = location.state?.itinerary as FullItinerary | undefined;
  const itineraryIdFromState = location.state?.itineraryId as string | undefined;

  const [itinerary, setItinerary] = useState<FullItinerary | null>(initialItinerary || null);
  const [activeDay, setActiveDay] = useState(1);
  const [selectedStop, setSelectedStop] = useState<FullItineraryStop | null>(null);
  const [workspaceTab, setWorkspaceTab] = useState<'route' | 'guide'>('route');

  // Loading & Action states
  const [loading, setLoading] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isRegeneratingDay, setIsRegeneratingDay] = useState(false);
  const [isRecalculating, setIsRecalculating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Add Attraction Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [catalogPlaces, setCatalogPlaces] = useState<CatalogPlace[]>([]);
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogLoading, setCatalogLoading] = useState(false);

  // Resolve effective Itinerary ID
  const effectiveId = useMemo(() => {
    return itinerary?.itinerary_id || itinerary?.id || itineraryIdFromState;
  }, [itinerary, itineraryIdFromState]);

  // Load existing itinerary from backend if not passed in location state
  useEffect(() => {
    if (!itinerary && effectiveId) {
      setLoading(true);
      getItineraryById(effectiveId)
        .then((data) => setItinerary(data))
        .catch((err) => {
          console.warn('Could not load itinerary by ID:', err);
        })
        .finally(() => setLoading(false));
    }
  }, [effectiveId, itinerary]);

  // Load Catalog places for Add Attraction modal
  useEffect(() => {
    if (showAddModal && catalogPlaces.length === 0) {
      setCatalogLoading(true);
      getCatalog()
        .then((places) => setCatalogPlaces(places))
        .catch((err) => toast.error('Failed to load places catalog'))
        .finally(() => setCatalogLoading(false));
    }
  }, [showAddModal, catalogPlaces.length]);

  // Safe fallback trip info
  const destination = itinerary?.destination || trip?.destination || 'Goa';
  const travelers = itinerary?.travelers || trip?.travelers || 2;
  const totalBudget = itinerary?.total_budget || trip?.budget || 25000;
  const duration = itinerary?.duration_days || (itinerary?.days ? itinerary.days.length : 3);

  // Generate Itinerary on demand if none exists
  const handleGenerateOnDemand = async () => {
    setIsGenerating(true);
    try {
      const generated = await generateItinerary({
        destination,
        travelers,
        total_budget: totalBudget,
        duration_days: duration,
        starting_location: trip?.startingLocation || 'Mumbai',
        pace: trip?.pace || 'balanced',
        transport_mode: trip?.transportMode || 'car',
        travel_interests: trip?.preferences || ['Nature', 'Culture'],
      });
      setItinerary(generated);
      toast.success('Generated Google OR-Tools optimized itinerary!');
    } catch (err: any) {
      toast.error(err?.message || 'Itinerary generation failed');
    } finally {
      setIsGenerating(false);
    }
  };

  // Current day data
  const currentDayData = useMemo(() => {
    if (!itinerary || !itinerary.days || itinerary.days.length === 0) return null;
    return itinerary.days.find((d) => d.day_number === activeDay) || itinerary.days[0];
  }, [itinerary, activeDay]);

  const currentStops = useMemo(() => {
    return currentDayData?.attractions || [];
  }, [currentDayData]);

  // Toggle Attraction Lock (🔒 / 🔓)
  const handleToggleLock = (stopIndex: number) => {
    if (!itinerary) return;
    const updatedDays = itinerary.days.map((day) => {
      if (day.day_number !== activeDay) return day;
      const updatedAttractions = day.attractions.map((stop, sIdx) => {
        if (sIdx !== stopIndex) return stop;
        const newLockState = !stop.is_locked;
        toast.info(newLockState ? `🔒 "${stop.name}" locked to Day ${activeDay}` : `🔓 "${stop.name}" unlocked`);
        return { ...stop, is_locked: newLockState };
      });
      return { ...day, attractions: updatedAttractions };
    });

    setItinerary({ ...itinerary, days: updatedDays });
  };

  // Move Attraction Stop Up or Down
  const handleMoveStop = async (stopIndex: number, direction: 'up' | 'down') => {
    if (!itinerary || !currentDayData) return;
    const targetIndex = direction === 'up' ? stopIndex - 1 : stopIndex + 1;
    if (targetIndex < 0 || targetIndex >= currentStops.length) return;

    const newAttractions = [...currentStops];
    const [moved] = newAttractions.splice(stopIndex, 1);
    newAttractions.splice(targetIndex, 0, moved);

    const updatedDays = itinerary.days.map((day) => {
      if (day.day_number !== activeDay) return day;
      return { ...day, attractions: newAttractions };
    });

    const newItin = { ...itinerary, days: updatedDays };
    setItinerary(newItin);

    // Auto-recalculate route if we have an ID
    if (effectiveId) {
      setIsRecalculating(true);
      try {
        const recalculated = await recalculateItineraryRoute(effectiveId, updatedDays);
        setItinerary(recalculated);
        toast.success('Route & transit times updated!');
      } catch {
        // Fallback: keep local reorder
      } finally {
        setIsRecalculating(false);
      }
    }
  };

  // Remove Attraction from Day
  const handleRemoveStop = async (stopIndex: number) => {
    if (!itinerary || !currentDayData) return;
    const removedName = currentStops[stopIndex]?.name;
    const newAttractions = currentStops.filter((_, idx) => idx !== stopIndex);

    const updatedDays = itinerary.days.map((day) => {
      if (day.day_number !== activeDay) return day;
      return { ...day, attractions: newAttractions };
    });

    const newItin = { ...itinerary, days: updatedDays };
    setItinerary(newItin);
    toast.success(`Removed "${removedName}" from Day ${activeDay}`);

    if (effectiveId) {
      setIsRecalculating(true);
      try {
        const recalculated = await recalculateItineraryRoute(effectiveId, updatedDays);
        setItinerary(recalculated);
      } catch {
        // Keep local
      } finally {
        setIsRecalculating(false);
      }
    }
  };

  // Regenerate Single Day (keeps locked attractions)
  const handleRegenerateDay = async () => {
    if (!effectiveId) {
      toast.error('Please save your itinerary first to enable selective regeneration.');
      return;
    }
    setIsRegeneratingDay(true);
    try {
      const refreshed = await regenerateDayItinerary(effectiveId, activeDay);
      setItinerary(refreshed);
      toast.success(`Day ${activeDay} regenerated while preserving locked attractions!`);
    } catch (err: any) {
      toast.error(err?.message || 'Could not regenerate day');
    } finally {
      setIsRegeneratingDay(false);
    }
  };

  // Manual Recalculate Route
  const handleManualRecalculate = async () => {
    if (!itinerary) return;
    if (!effectiveId) {
      toast.info('Recalculation requires saved itinerary session.');
      return;
    }
    setIsRecalculating(true);
    try {
      const recalculated = await recalculateItineraryRoute(effectiveId, itinerary.days);
      setItinerary(recalculated);
      toast.success('Shortest path & transit times recalculated via OR-Tools!');
    } catch (err: any) {
      toast.error(err?.message || 'Recalculation failed');
    } finally {
      setIsRecalculating(false);
    }
  };

  // Save changes to database
  const handleSaveItinerary = async () => {
    if (!itinerary) return;
    if (!effectiveId) {
      toast.error('No itinerary ID found to update.');
      return;
    }
    setIsSaving(true);
    try {
      const saved = await updateItinerary(effectiveId, {
        days: itinerary.days,
        total_budget: itinerary.total_budget,
      });
      setItinerary(saved);
      toast.success('Itinerary changes saved successfully! 💾');
      if (isLoggedIn()) {
        recordInteraction({
          action: 'trip_create',
          destination: itinerary.destination,
          tags: [itinerary.pace, itinerary.transport_mode],
        }).catch(() => {});
      }
    } catch (err: any) {
      toast.error(err?.message || 'Failed to save itinerary');
    } finally {
      setIsSaving(false);
    }
  };

  // Add attraction from catalog
  const handleAddStopFromCatalog = async (place: CatalogPlace) => {
    if (!itinerary || !currentDayData) return;

    // Check if already in day
    if (currentStops.some((s) => s.name.toLowerCase() === place.name.toLowerCase())) {
      toast.error('This attraction is already added to Day ' + activeDay);
      return;
    }

    const newStop: FullItineraryStop = {
      slot: currentStops.length === 0 ? 'morning' : currentStops.length === 1 ? 'afternoon' : 'evening',
      time_slot: currentStops.length === 0 ? '09:30 AM - 11:30 AM' : '02:00 PM - 04:00 PM',
      place_id: place.id,
      name: place.name,
      category: (place.tags && place.tags[0]) || 'Sightseeing',
      description: place.description || `${place.name} in ${destination}`,
      lat: place.coordinates?.lat || 15.2993,
      lng: place.coordinates?.lng || 74.124,
      image: place.image || 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=600&fit=crop',
      visit_duration_hours: place.avg_time_mins ? Math.round((place.avg_time_mins / 60) * 10) / 10 : 2.0,
      distance_from_prev_km: 0,
      travel_time_minutes: 0,
      estimated_cost: place.avgCostPerPerson || 200,
      why_selected: ['User added custom attraction'],
      is_locked: true,
    };

    const newAttractions = [...currentStops, newStop];
    const updatedDays = itinerary.days.map((day) => {
      if (day.day_number !== activeDay) return day;
      return { ...day, attractions: newAttractions };
    });

    const newItin = { ...itinerary, days: updatedDays };
    setItinerary(newItin);
    setShowAddModal(false);
    toast.success(`Added "${place.name}" to Day ${activeDay}`);

    if (effectiveId) {
      setIsRecalculating(true);
      try {
        const recalculated = await recalculateItineraryRoute(effectiveId, updatedDays);
        setItinerary(recalculated);
      } catch {
        // Keep local
      } finally {
        setIsRecalculating(false);
      }
    }
  };

  // Filter catalog places
  const filteredCatalog = useMemo(() => {
    if (!catalogSearch.trim()) return catalogPlaces.slice(0, 20);
    const q = catalogSearch.toLowerCase();
    return catalogPlaces
      .filter((p) => p.name.toLowerCase().includes(q) || (p.tags && p.tags.some((t) => t.toLowerCase().includes(q))))
      .slice(0, 20);
  }, [catalogPlaces, catalogSearch]);

  const handleBookTrip = async () => {
    if (trip?.id) {
      try {
        await actions.updateTrip(trip.id, { status: 'booked' });
        toast.success('Trip marked as booked! 🎉');
      } catch (err: any) {
        toast.error(err?.message || 'Failed to update trip status');
      }
    } else {
      toast.success('Itinerary confirmed! Happy travels! 🎉');
    }
  };

  return (
    <div className="min-h-screen pt-20 pb-16 px-4">
      <div className="container mx-auto max-w-7xl">
        {/* Breadcrumb & Top Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
              <Link to="/my-trips" className="hover:text-primary transition-colors">My Trips</Link>
              <span>/</span>
              <span className="text-foreground font-semibold">{destination}</span>
              <span className="px-2 py-0.5 rounded-full bg-primary/20 text-primary text-[10px] font-bold uppercase tracking-wider ml-2">
                {itinerary?.pace || 'Balanced'} Pace
              </span>
            </div>
            <h1 className="text-3xl md:text-4xl font-extrabold text-foreground tracking-tight">
              {destination} Intelligent Travel Route
            </h1>
          </div>

          <div className="flex items-center flex-wrap gap-2">
            <button
              type="button"
              onClick={handleManualRecalculate}
              disabled={isRecalculating || !itinerary}
              className="btn-glass px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 hover:border-blue-500/50"
              title="Recalculate shortest path and transit durations"
            >
              <i className={`fas ${isRecalculating ? 'fa-spinner fa-spin' : 'fa-route'} text-blue-400`} />
              <span>{isRecalculating ? 'Routing...' : 'Recalculate Route'}</span>
            </button>

            <button
              type="button"
              onClick={handleSaveItinerary}
              disabled={isSaving || !itinerary}
              className="btn-glass px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 hover:border-emerald-500/50"
            >
              <i className={`fas ${isSaving ? 'fa-spinner fa-spin' : 'fa-floppy-disk'} text-emerald-400`} />
              <span>{isSaving ? 'Saving...' : 'Save Itinerary'}</span>
            </button>

            <button
              type="button"
              onClick={handleBookTrip}
              className="btn-travel px-5 py-2.5 rounded-xl text-xs font-bold shadow-md shadow-primary/25 flex items-center gap-2"
            >
              <i className="fas fa-check-circle" />
              <span>Confirm & Book</span>
            </button>
          </div>
        </div>

        {/* Stats Summary Bar */}
        <div className="glass-card p-5 rounded-2xl border border-white/10 shadow-xl mb-6 grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary text-base shrink-0">
              <i className="fas fa-calendar-alt" />
            </div>
            <div>
              <span className="text-[11px] text-muted-foreground block font-medium">Duration</span>
              <strong className="text-foreground text-sm">{duration} Days</strong>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-secondary/10 border border-secondary/20 flex items-center justify-center text-secondary text-base shrink-0">
              <i className="fas fa-users" />
            </div>
            <div>
              <span className="text-[11px] text-muted-foreground block font-medium">Travelers</span>
              <strong className="text-foreground text-sm">{travelers} {travelers === 1 ? 'Person' : 'People'}</strong>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 text-base shrink-0">
              <i className="fas fa-map-pin" />
            </div>
            <div>
              <span className="text-[11px] text-muted-foreground block font-medium">Attractions</span>
              <strong className="text-foreground text-sm">
                {itinerary ? itinerary.total_places_visited : '—'} Stops
              </strong>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400 text-base shrink-0">
              <i className="fas fa-road" />
            </div>
            <div>
              <span className="text-[11px] text-muted-foreground block font-medium">Est. Distance</span>
              <strong className="text-foreground text-sm">
                {itinerary ? `${itinerary.total_travel_distance_km} km` : '—'}
              </strong>
            </div>
          </div>

          <div className="flex items-center gap-3 col-span-2 md:col-span-1">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 text-base shrink-0">
              <i className="fas fa-wallet" />
            </div>
            <div>
              <span className="text-[11px] text-muted-foreground block font-medium">Total Budget</span>
              <strong className="text-emerald-400 text-sm">₹{totalBudget.toLocaleString()}</strong>
            </div>
          </div>
        </div>

        {/* Workspace Switcher: Day-by-Day Route vs Complete End-to-End Playbook */}
        <div className="flex flex-wrap items-center gap-2 mb-6">
          <button
            type="button"
            onClick={() => setWorkspaceTab('route')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold border transition-all flex items-center gap-2 ${
              workspaceTab === 'route'
                ? 'bg-emerald-500 text-black border-emerald-400 shadow-lg shadow-emerald-500/20'
                : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
            }`}
          >
            <i className="fas fa-map-location-dot" />
            <span>Day-by-Day OR-Tools Route & Map</span>
          </button>
          <button
            type="button"
            onClick={() => setWorkspaceTab('guide')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold border transition-all flex items-center gap-2 ${
              workspaceTab === 'guide'
                ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white border-emerald-400 shadow-lg shadow-emerald-500/20'
                : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
            }`}
          >
            <i className="fas fa-book-atlas" />
            <span>Source → Destination Playbook, History, All-Year & YT Videos</span>
          </button>
        </div>

        {workspaceTab === 'guide' ? (
          <EndToEndTravelGuide
            destination={destination}
            sourceCity={itinerary?.starting_location || trip?.startingLocation || 'Delhi'}
          />
        ) : (
        <>
        {/* Missing Itinerary Banner if not generated */}
        {!itinerary && (
          <div className="glass-card p-8 rounded-2xl border border-white/10 text-center mb-8">
            <i className="fas fa-wand-magic-sparkles text-4xl text-primary mb-3 block" />
            <h3 className="text-xl font-bold text-foreground mb-2">Generate Your AI Itinerary</h3>
            <p className="text-sm text-muted-foreground max-w-md mx-auto mb-6">
              Our Google OR-Tools optimization engine arranges attractions by shortest travel distance, open hours, and your pace.
            </p>
            <button
              type="button"
              onClick={handleGenerateOnDemand}
              disabled={isGenerating}
              className="btn-travel px-6 py-3 rounded-xl text-xs font-bold shadow-lg shadow-primary/30"
            >
              <i className={`fas ${isGenerating ? 'fa-spinner fa-spin' : 'fa-bolt'} mr-2`} />
              <span>{isGenerating ? 'Solving Route Optimization...' : 'Generate Optimized Itinerary'}</span>
            </button>
          </div>
        )}

        {/* Main Content: Map + Day Itinerary Editor */}
        {itinerary && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Column: Interactive Map (5 Cols) */}
            <div className="lg:col-span-5 space-y-4">
              <div className="glass-card p-4 rounded-2xl border border-white/10 shadow-xl overflow-hidden">
                <div className="flex items-center justify-between mb-3 px-1">
                  <div className="flex items-center gap-2">
                    <i className="fas fa-map-marked-alt text-primary text-sm" />
                    <h3 className="text-sm font-bold text-foreground">Interactive Route Map</h3>
                  </div>
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-white/10 text-muted-foreground font-semibold">
                    Day {activeDay} Route • {currentStops.length} Pins
                  </span>
                </div>

                {/* Leaflet OpenStreetMap Container */}
                <div className="rounded-xl overflow-hidden border border-white/10">
                  <ItineraryMap
                    stops={currentStops}
                    selectedStop={selectedStop}
                    onSelectStop={(stop) => setSelectedStop(stop)}
                    dayNumber={activeDay}
                    className="h-[380px] w-full"
                  />
                </div>

                {/* Map Legend */}
                <div className="mt-3 pt-3 border-t border-white/10 flex items-center justify-between text-[11px] text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-emerald-500 border border-white" />
                    <span>Sequence Stops</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-0.5 bg-blue-500 rounded" />
                    <span>Transit Polyline</span>
                  </div>
                  <span className="text-primary font-medium">CartoDB Dark Tiles</span>
                </div>
              </div>

              {/* Day Budget & Cost Breakdown */}
              {currentDayData && (
                <div className="glass-card p-5 rounded-2xl border border-white/10 shadow-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-2">
                      <i className="fas fa-coins text-amber-400" />
                      <span>Day {activeDay} Cost Breakdown</span>
                    </h4>
                    <span className="text-sm font-extrabold text-emerald-400">
                      ₹{(currentDayData.total_day_budget || 0).toLocaleString()}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="p-2.5 rounded-xl bg-white/5 border border-white/5">
                      <span className="text-muted-foreground block text-[10px]">Stay & Hotel</span>
                      <strong className="text-foreground">₹{currentDayData.estimated_stay_cost?.toLocaleString() || '1,800'}</strong>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white/5 border border-white/5">
                      <span className="text-muted-foreground block text-[10px]">Dining & Meals</span>
                      <strong className="text-foreground">₹{currentDayData.estimated_food_cost?.toLocaleString() || '950'}</strong>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white/5 border border-white/5">
                      <span className="text-muted-foreground block text-[10px]">Transit & Fuel</span>
                      <strong className="text-foreground">₹{currentDayData.estimated_transport_cost?.toLocaleString() || '450'}</strong>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white/5 border border-white/5">
                      <span className="text-muted-foreground block text-[10px]">Tickets & Activities</span>
                      <strong className="text-foreground">₹{currentDayData.estimated_activities_cost?.toLocaleString() || '300'}</strong>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: Day Tabs & Timeline Cards (7 Cols) */}
            <div className="lg:col-span-7 space-y-4">
              {/* Day Tabs Navigation */}
              <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
                {itinerary.days.map((day) => {
                  const active = activeDay === day.day_number;
                  return (
                    <button
                      key={day.day_number}
                      type="button"
                      onClick={() => {
                        setActiveDay(day.day_number);
                        setSelectedStop(null);
                      }}
                      className={`px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all border flex items-center gap-2 ${
                        active
                          ? 'bg-primary text-primary-foreground border-primary shadow-md shadow-primary/30'
                          : 'bg-white/5 border-white/10 text-muted-foreground hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <i className="fas fa-calendar-day text-[11px]" />
                      <span>Day {day.day_number}</span>
                      <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${active ? 'bg-black/30 text-white' : 'bg-white/10 text-muted-foreground'}`}>
                        {day.attractions.length}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Day Editor Header */}
              <div className="glass-card p-4 rounded-2xl border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-foreground">
                    {currentDayData?.title || `Day ${activeDay} Itinerary`}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    ~{currentDayData?.total_travel_km || 0} km transit • {currentDayData?.total_active_hours || 0} hrs active schedule
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(true)}
                    className="btn-glass px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 hover:border-primary/50 text-foreground"
                  >
                    <i className="fas fa-plus text-primary text-[10px]" />
                    <span>Add Place</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleRegenerateDay}
                    disabled={isRegeneratingDay}
                    className="btn-glass px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 hover:border-amber-500/50 text-foreground"
                    title="Regenerate this day while keeping locked (🔒) stops"
                  >
                    <i className={`fas ${isRegeneratingDay ? 'fa-spinner fa-spin' : 'fa-arrows-rotate'} text-amber-400 text-[10px]`} />
                    <span>{isRegeneratingDay ? 'Refreshing...' : 'Regenerate Day'}</span>
                  </button>
                </div>
              </div>

              {/* Attraction Stops Timeline */}
              <div className="space-y-3">
                {currentStops.length === 0 ? (
                  <div className="glass-card p-8 rounded-2xl border border-dashed border-white/15 text-center">
                    <i className="fas fa-umbrella-beach text-3xl text-muted-foreground mb-2 block" />
                    <p className="text-sm font-semibold text-foreground">No attractions planned for Day {activeDay}</p>
                    <p className="text-xs text-muted-foreground mt-1 mb-4">
                      Click below to add a place from the catalog or regenerate the day.
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowAddModal(true)}
                      className="btn-travel px-4 py-2 rounded-xl text-xs font-bold"
                    >
                      <i className="fas fa-plus mr-1.5" />
                      Add First Attraction
                    </button>
                  </div>
                ) : (
                  currentStops.map((stop, sIdx) => {
                    const isSelected = selectedStop?.name === stop.name;
                    return (
                      <motion.div
                        key={`${stop.name}-${sIdx}`}
                        layout
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        onClick={() => setSelectedStop(stop)}
                        className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-primary/10 border-primary shadow-lg shadow-primary/10'
                            : 'bg-white/5 border-white/10 hover:border-white/20'
                        }`}
                      >
                        {/* Transit Gap Pill (if not first stop) */}
                        {stop.distance_from_prev_km > 0 && (
                          <div className="mb-3 -mt-1 flex items-center gap-2 text-[11px] text-muted-foreground bg-black/30 px-3 py-1 rounded-full w-fit">
                            <i className="fas fa-car text-primary text-[10px]" />
                            <span>
                              Transit: <strong>{stop.distance_from_prev_km} km</strong> (~{stop.travel_time_minutes} mins)
                            </span>
                          </div>
                        )}

                        <div className="flex items-start gap-3.5">
                          {/* Sequence Number Circle */}
                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center font-extrabold text-xs shrink-0 mt-0.5 shadow-md ${
                              stop.is_locked
                                ? 'bg-amber-500 text-black border-2 border-amber-300'
                                : 'bg-primary text-primary-foreground'
                            }`}
                          >
                            {sIdx + 1}
                          </div>

                          {/* Stop Thumbnail */}
                          {stop.image && (
                            <img
                              src={stop.image}
                              alt={stop.name}
                              className="w-16 h-16 rounded-xl object-cover shrink-0 border border-white/10 hidden sm:block"
                              onError={(e) => {
                                (e.target as HTMLElement).style.display = 'none';
                              }}
                            />
                          )}

                          {/* Main Attraction Info */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <h4 className="font-bold text-foreground text-sm truncate">{stop.name}</h4>
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-muted-foreground font-semibold uppercase tracking-wider shrink-0">
                                {stop.slot || (sIdx === 0 ? 'Morning' : sIdx === 1 ? 'Afternoon' : 'Evening')}
                              </span>
                            </div>

                            <p className="text-xs text-muted-foreground line-clamp-1 mb-2">
                              {stop.description || `${stop.category || 'Sightseeing'} attraction in ${destination}`}
                            </p>

                            <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground mb-2">
                              <span>
                                <i className="fas fa-clock text-primary text-[10px] mr-1" />
                                {stop.time_slot || `${stop.visit_duration_hours || 2}h visit`}
                              </span>

                              <span>
                                <i className="fas fa-hourglass-half text-secondary text-[10px] mr-1" />
                                ~{stop.visit_duration_hours} hrs
                              </span>

                              {stop.estimated_cost > 0 && (
                                <span>
                                  <i className="fas fa-ticket text-emerald-400 text-[10px] mr-1" />
                                  ₹{stop.estimated_cost} ticket
                                </span>
                              )}
                            </div>

                            {/* Why Selected Badges */}
                            {stop.why_selected && stop.why_selected.length > 0 && (
                              <div className="flex flex-wrap gap-1.5">
                                {stop.why_selected.slice(0, 2).map((reason, rIdx) => (
                                  <span
                                    key={rIdx}
                                    className="text-[10px] px-2 py-0.5 rounded-md bg-white/5 text-muted-foreground border border-white/5"
                                  >
                                    <i className="fas fa-check text-[9px] text-primary mr-1" />
                                    {reason}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>

                          {/* Card Action Controls (Lock, Up, Down, Remove) */}
                          <div className="flex flex-col sm:flex-row items-center gap-1 shrink-0 ml-1">
                            {/* Lock Toggle */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleToggleLock(sIdx);
                              }}
                              className={`p-2 rounded-xl text-xs border transition-all ${
                                stop.is_locked
                                  ? 'bg-amber-500/20 border-amber-500/50 text-amber-400'
                                  : 'bg-white/5 border-white/10 text-muted-foreground hover:bg-white/10 hover:text-white'
                              }`}
                              title={stop.is_locked ? 'Locked (Protected from regeneration)' : 'Lock attraction'}
                            >
                              <i className={`fas ${stop.is_locked ? 'fa-lock' : 'fa-lock-open'}`} />
                            </button>

                            {/* Move Up */}
                            <button
                              type="button"
                              disabled={sIdx === 0}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleMoveStop(sIdx, 'up');
                              }}
                              className={`p-2 rounded-xl text-xs border bg-white/5 border-white/10 transition-all ${
                                sIdx === 0
                                  ? 'opacity-30 cursor-not-allowed text-muted-foreground'
                                  : 'hover:bg-white/15 text-foreground'
                              }`}
                              title="Move Stop Earlier"
                            >
                              <i className="fas fa-chevron-up" />
                            </button>

                            {/* Move Down */}
                            <button
                              type="button"
                              disabled={sIdx === currentStops.length - 1}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleMoveStop(sIdx, 'down');
                              }}
                              className={`p-2 rounded-xl text-xs border bg-white/5 border-white/10 transition-all ${
                                sIdx === currentStops.length - 1
                                  ? 'opacity-30 cursor-not-allowed text-muted-foreground'
                                  : 'hover:bg-white/15 text-foreground'
                              }`}
                              title="Move Stop Later"
                            >
                              <i className="fas fa-chevron-down" />
                            </button>

                            {/* Remove Stop */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRemoveStop(sIdx);
                              }}
                              className="p-2 rounded-xl text-xs border border-white/10 bg-white/5 hover:bg-rose-500/20 hover:border-rose-500/40 text-muted-foreground hover:text-rose-400 transition-all"
                              title="Remove from Itinerary"
                            >
                              <i className="fas fa-xmark" />
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}
        </>
        )}

        {/* Add Attraction Modal */}
        <AnimatePresence>
          {showAddModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="glass-card max-w-xl w-full p-6 rounded-2xl border border-white/15 shadow-2xl space-y-4 max-h-[85vh] flex flex-col"
              >
                <div className="flex items-center justify-between pb-3 border-b border-white/10">
                  <div className="flex items-center gap-2">
                    <i className="fas fa-location-dot text-primary text-base" />
                    <h3 className="text-base font-bold text-foreground">Add Place to Day {activeDay}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 text-muted-foreground hover:text-foreground flex items-center justify-center"
                  >
                    <i className="fas fa-xmark" />
                  </button>
                </div>

                <div className="relative">
                  <i className="fas fa-search absolute left-3.5 top-3 text-muted-foreground text-xs" />
                  <input
                    type="text"
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                    placeholder="Search attractions by name or tag (e.g. beach, fort, temple)..."
                    className="input-glass w-full pl-9 text-xs"
                    autoFocus
                  />
                </div>

                <div className="flex-1 overflow-y-auto space-y-2 pr-1 scrollbar-hide">
                  {catalogLoading ? (
                    <div className="py-12 text-center text-muted-foreground text-xs">
                      <i className="fas fa-spinner fa-spin text-lg mb-2 block text-primary" />
                      Loading catalog attractions...
                    </div>
                  ) : filteredCatalog.length === 0 ? (
                    <div className="py-12 text-center text-muted-foreground text-xs">
                      No attractions found matching your search.
                    </div>
                  ) : (
                    filteredCatalog.map((place) => (
                      <div
                        key={place.id}
                        className="p-3 rounded-xl bg-white/5 border border-white/10 hover:border-primary/40 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {place.image && (
                            <img
                              src={place.image}
                              alt={place.name}
                              className="w-12 h-12 rounded-lg object-cover shrink-0 border border-white/10"
                              onError={(e) => {
                                (e.target as HTMLElement).style.display = 'none';
                              }}
                            />
                          )}
                          <div className="min-w-0">
                            <h5 className="font-bold text-foreground truncate">{place.name}</h5>
                            <span className="text-[11px] text-muted-foreground block truncate">
                              {place.tags ? place.tags.join(', ') : place.destination || destination}
                            </span>
                            <span className="text-[10px] text-emerald-400 font-semibold">
                              Est. ₹{place.avgCostPerPerson || 250} / person
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleAddStopFromCatalog(place)}
                          className="btn-travel px-3 py-1.5 rounded-lg text-xs font-bold shrink-0"
                        >
                          <i className="fas fa-plus mr-1" />
                          Add to Day
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default TripResults;
