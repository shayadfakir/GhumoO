import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  getCatalog,
  getSimilarPlaces,
  recordInteraction,
  isLoggedIn,
  type CatalogPlace,
  type SimilarPlace,
} from '@/lib/api';
import { formatBudget, formatDuration, placeCost, placeImage, popularityRating } from '@/lib/place-utils';
import { toast } from '@/components/ui/sonner';
import PlaceDetailsModal from '@/components/PlaceDetailsModal';

const categories = [
  { id: 'all', label: 'All Pan-India', icon: 'fas fa-globe-asia', tags: [] as string[] },
  { id: 'mountain', label: 'Mountains & Himalayas', icon: 'fas fa-mountain', tags: ['mountain', 'hill', 'scenic', 'valley', 'snow'] },
  { id: 'heritage', label: 'Heritage & Royal Forts', icon: 'fas fa-monument', tags: ['heritage', 'history', 'culture', 'fort', 'palace'] },
  { id: 'spiritual', label: 'Spiritual & Sacred Ghats', icon: 'fas fa-om', tags: ['spiritual', 'temple', 'pilgrimage', 'ghat'] },
  { id: 'wildlife', label: 'Wildlife & Jungles', icon: 'fas fa-paw', tags: ['wildlife', 'safari', 'national park', 'forest'] },
  { id: 'beach', label: 'Beaches & Tropical Isles', icon: 'fas fa-umbrella-beach', tags: ['beach', 'coastal', 'island'] },
  { id: 'adventure', label: 'Adventure & Treks', icon: 'fas fa-hiking', tags: ['adventure', 'trek', 'trail', 'rafting'] },
];

const seasonOptions = [
  { id: 'all', label: 'All Year' },
  { id: 'winter', label: 'Winter (Oct–Feb)' },
  { id: 'summer', label: 'Summer (Mar–Jun)' },
  { id: 'monsoon', label: 'Monsoon (Jul–Sep)' },
];

type SortOption = 'popular' | 'budget-low' | 'budget-high' | 'name';
type ViewMode = 'grid' | 'list';

const ITEMS_PER_PAGE = 12;

function matchesCategory(place: CatalogPlace, categoryId: string): boolean {
  if (categoryId === 'all') return true;
  const cat = categories.find((c) => c.id === categoryId);
  if (!cat?.tags.length) return true;
  const placeTags = (place.tags || []).map((t) => t.toLowerCase());
  const categoryStr = (place.category || '').toLowerCase();
  return cat.tags.some((t) => placeTags.includes(t) || categoryStr.includes(t));
}

function matchesSeason(place: CatalogPlace, seasonId: string): boolean {
  if (seasonId === 'all') return true;
  const placeSeason = (place.best_season || '').toLowerCase();
  if (seasonId === 'winter') return placeSeason.includes('oct') || placeSeason.includes('nov') || placeSeason.includes('dec') || placeSeason.includes('jan') || placeSeason.includes('feb') || placeSeason.includes('winter');
  if (seasonId === 'summer') return placeSeason.includes('mar') || placeSeason.includes('apr') || placeSeason.includes('may') || placeSeason.includes('jun') || placeSeason.includes('summer');
  if (seasonId === 'monsoon') return placeSeason.includes('jul') || placeSeason.includes('aug') || placeSeason.includes('sep') || placeSeason.includes('monsoon');
  return true;
}

function matchesSearch(place: CatalogPlace, term: string): boolean {
  const q = term.trim().toLowerCase();
  if (!q) return true;
  const haystack = [
    place.name,
    place.description,
    place.region,
    place.state,
    place.destination,
    place.category,
    ...(place.tags || []),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  return haystack.includes(q);
}

const Destinations: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedSeason, setSelectedSeason] = useState('all');
  const [maxBudget, setMaxBudget] = useState(50000);
  const [sortBy, setSortBy] = useState<SortOption>('popular');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [currentPage, setCurrentPage] = useState(1);

  // Similar modal state
  const [similarModalOpen, setSimilarModalOpen] = useState(false);
  const [similarTarget, setSimilarTarget] = useState<string>('');
  const [similarPlaces, setSimilarPlaces] = useState<SimilarPlace[]>([]);
  const [similarLoading, setSimilarLoading] = useState(false);
  const [selectedDetailPlace, setSelectedDetailPlace] = useState<CatalogPlace | null>(null);

  const [savedIds, setSavedIds] = useState<Set<number>>(() => {
    try {
      const stored = localStorage.getItem('ghumo-saved-destinations');
      return stored ? new Set(JSON.parse(stored)) : new Set();
    } catch {
      return new Set();
    }
  });

  const { data: places = [], isLoading, isError, error, refetch } = useQuery({
    queryKey: ['catalog'],
    queryFn: getCatalog,
    staleTime: 5 * 60 * 1000,
  });

  const filteredDestinations = useMemo(() => {
    const filtered = places.filter(
      (place) =>
        matchesSearch(place, searchTerm) &&
        matchesCategory(place, selectedCategory) &&
        matchesSeason(place, selectedSeason) &&
        placeCost(place) <= maxBudget
    );
    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'budget-low':
          return placeCost(a) - placeCost(b);
        case 'budget-high':
          return placeCost(b) - placeCost(a);
        case 'name':
          return a.name.localeCompare(b.name);
        default:
          return (b.popularity || 0) - (a.popularity || 0);
      }
    });
  }, [places, searchTerm, selectedCategory, selectedSeason, maxBudget, sortBy]);

  // Reset page on filter changes
  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedCategory, selectedSeason, maxBudget, sortBy]);

  const totalPages = Math.ceil(filteredDestinations.length / ITEMS_PER_PAGE);
  const paginatedPlaces = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredDestinations.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredDestinations, currentPage]);

  const toggleSave = async (place: CatalogPlace) => {
    const isSaved = savedIds.has(place.id);
    const next = new Set(savedIds);
    if (isSaved) {
      next.delete(place.id);
      toast.info(`Removed "${place.name}" from saved`);
    } else {
      next.add(place.id);
      toast.success(`Saved "${place.name}" to your profile!`);
      if (isLoggedIn()) {
        recordInteraction({
          action: 'destination_save',
          placeId: place.id,
          placeName: place.name,
          destination: place.name,
          tags: place.tags || [],
        }).catch(() => {});
      }
    }
    setSavedIds(next);
    localStorage.setItem('ghumo-saved-destinations', JSON.stringify([...next]));
  };

  const handleOpenSimilar = async (placeId: number, placeName: string) => {
    setSimilarTarget(placeName);
    setSimilarModalOpen(true);
    setSimilarLoading(true);
    try {
      const res = await getSimilarPlaces(placeId);
      setSimilarPlaces(res.similar_places || []);
    } catch (err: any) {
      toast.error('Could not fetch similar destinations');
      setSimilarModalOpen(false);
    } finally {
      setSimilarLoading(false);
    }
  };

  return (
    <div className="min-h-screen pt-20 pb-16 px-4">
      <div className="container mx-auto max-w-7xl">
        {/* Header */}
        <div className="text-center mb-10">
          <span className="inline-block px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold uppercase tracking-wider mb-3 border border-primary/20">
            103+ Verified Indian Tourist Landmarks
          </span>
          <h1 className="text-3xl md:text-5xl font-black text-foreground tracking-tight mb-3">
            Explore Destinations
          </h1>
          <p className="text-muted-foreground text-sm md:text-base max-w-2xl mx-auto">
            Browse authentic places across 24 Indian states. Filter by budget, travel type, and season,
            or find similar destinations with cosine vector matching.
          </p>
        </div>

        {/* Search & Filter Controls */}
        <div className="glass-card p-6 rounded-2xl border border-white/10 mb-8 space-y-5">
          {/* Top Search Line */}
          <div className="relative max-w-2xl mx-auto">
            <i className="fas fa-search absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground text-sm" />
            <input
              type="text"
              placeholder="Search by landmark name, state, region, or activities..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input-glass w-full pl-11 pr-10 py-3.5 text-sm"
              disabled={isLoading}
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-xs text-muted-foreground"
              >
                <i className="fas fa-times" />
              </button>
            )}
          </div>

          {/* Category Pills */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCategory(c.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-2 border transition-all ${
                  selectedCategory === c.id
                    ? 'bg-primary text-primary-foreground border-primary shadow-sm shadow-primary/30'
                    : 'bg-white/5 text-muted-foreground border-white/10 hover:border-white/20 hover:text-white'
                }`}
              >
                <i className={c.icon} />
                <span>{c.label}</span>
              </button>
            ))}
          </div>

          {/* Secondary Filter Row: Season, Budget Slider, Sort, View Mode */}
          <div className="pt-4 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-center text-xs">
            {/* Season Filter */}
            <div>
              <label className="block text-muted-foreground font-semibold mb-1.5">Season of Visit</label>
              <select
                value={selectedSeason}
                onChange={(e) => setSelectedSeason(e.target.value)}
                className="input-glass w-full py-2 px-3 text-xs cursor-pointer"
              >
                {seasonOptions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Budget Range */}
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="text-muted-foreground font-semibold">Max Budget</label>
                <span className="text-primary font-bold">Up to ₹{maxBudget.toLocaleString()}</span>
              </div>
              <input
                type="range"
                min={5000}
                max={60000}
                step={2500}
                value={maxBudget}
                onChange={(e) => setMaxBudget(Number(e.target.value))}
                className="w-full accent-primary h-1.5 bg-white/10 rounded-lg cursor-pointer"
              />
            </div>

            {/* Sort By */}
            <div>
              <label className="block text-muted-foreground font-semibold mb-1.5">Sort Landmarks</label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="input-glass w-full py-2 px-3 text-xs cursor-pointer"
              >
                <option value="popular">Most Popular</option>
                <option value="budget-low">Budget: Low to High</option>
                <option value="budget-high">Budget: High to Low</option>
                <option value="name">Name (A–Z)</option>
              </select>
            </div>

            {/* View & Count */}
            <div className="flex items-center justify-between sm:justify-end gap-3 pt-4 sm:pt-0">
              <span className="text-muted-foreground">
                Showing <strong className="text-primary">{filteredDestinations.length}</strong> of {places.length}
              </span>
              <div className="flex rounded-lg border border-white/10 overflow-hidden">
                {(['grid', 'list'] as ViewMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setViewMode(mode)}
                    className={`px-3 py-1.5 text-xs transition-colors ${
                      viewMode === mode
                        ? 'bg-primary text-primary-foreground font-bold'
                        : 'bg-white/5 text-muted-foreground hover:text-white'
                    }`}
                  >
                    <i className={`fas fa-${mode === 'grid' ? 'th-large' : 'list'}`} />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="glass-card overflow-hidden rounded-2xl">
                <div className="h-44 skeleton-shimmer" />
                <div className="p-5 space-y-3">
                  <div className="h-5 skeleton-shimmer rounded w-3/4" />
                  <div className="h-3 skeleton-shimmer rounded w-full" />
                  <div className="h-3 skeleton-shimmer rounded w-2/3" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {isError && (
          <div className="text-center py-16 glass-card max-w-md mx-auto rounded-2xl">
            <i className="fas fa-exclamation-triangle text-4xl text-amber-400 mb-3 block" />
            <h3 className="text-lg font-bold text-foreground mb-1">Failed to Load Destinations</h3>
            <p className="text-xs text-muted-foreground mb-4">{(error as Error)?.message || 'Check server connection'}</p>
            <button type="button" onClick={() => refetch()} className="btn-travel px-5 py-2 text-xs font-semibold">
              Try Again
            </button>
          </div>
        )}

        {/* Empty Filter Results */}
        {!isLoading && !isError && filteredDestinations.length === 0 && (
          <div className="text-center py-16 glass-card max-w-md mx-auto rounded-2xl">
            <i className="fas fa-map-signs text-4xl text-muted-foreground mb-3 block" />
            <h3 className="text-lg font-bold text-foreground mb-1">No Matching Destinations</h3>
            <p className="text-xs text-muted-foreground mb-4">
              Try adjusting your search terms, increasing your budget limit, or changing the season filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setSelectedCategory('all');
                setSelectedSeason('all');
                setMaxBudget(50000);
              }}
              className="btn-glass px-5 py-2 text-xs font-semibold"
            >
              Reset Filters
            </button>
          </div>
        )}

        {/* Destinations Cards List / Grid */}
        {!isLoading && !isError && paginatedPlaces.length > 0 && (
          <div
            className={
              viewMode === 'grid'
                ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6'
                : 'flex flex-col gap-4'
            }
          >
            {paginatedPlaces.map((destination) => {
              const isSaved = savedIds.has(destination.id);
              return (
                <div
                  key={destination.id}
                  className={`glass-card overflow-hidden rounded-2xl group hover:border-primary/40 transition-all flex flex-col ${
                    viewMode === 'list' ? 'sm:flex-row' : ''
                  }`}
                >
                  {/* Card Image */}
                  <div
                    onClick={() => setSelectedDetailPlace(destination)}
                    className={`relative overflow-hidden cursor-pointer ${viewMode === 'list' ? 'sm:w-64 h-48 sm:h-auto shrink-0' : 'h-48'}`}
                  >
                    <img
                      src={placeImage(destination)}
                      alt={destination.name}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                    
                    {/* Rating */}
                    <div className="absolute top-3 right-3 bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-full text-xs font-bold text-white flex items-center gap-1">
                      <i className="fas fa-star text-amber-400 text-[10px]" />
                      <span>{popularityRating(destination.popularity)}</span>
                    </div>

                    {/* Region */}
                    {destination.region && (
                      <div className="absolute bottom-3 left-3 bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-full text-[11px] font-medium text-white">
                        <i className="fas fa-map-pin mr-1 text-primary text-[10px]" />
                        {destination.region}
                      </div>
                    )}
                  </div>

                  {/* Card Content */}
                  <div className="p-5 flex flex-col flex-1">
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <h3 className="text-base font-bold text-foreground group-hover:text-primary transition-colors line-clamp-1">
                        {destination.name}
                      </h3>
                      <span className="text-sm font-bold text-primary shrink-0">
                        {formatBudget(placeCost(destination))}
                      </span>
                    </div>

                    <p className="text-xs text-muted-foreground line-clamp-2 mb-3 flex-1">
                      {destination.description || 'Verified Indian destination landmark.'}
                    </p>

                    {/* Best Season */}
                    {destination.best_season && (
                      <div className="text-[11px] text-muted-foreground mb-3 flex items-center gap-1">
                        <i className="fas fa-calendar-day text-yellow-400 text-[10px]" />
                        <span>Best: {destination.best_season}</span>
                      </div>
                    )}

                    {/* Tags */}
                    <div className="flex flex-wrap gap-1 mb-4">
                      {(destination.tags || []).slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 rounded-full text-[10px] bg-white/5 border border-white/10 text-muted-foreground"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>

                    {/* Actions */}
                    <div className="mt-auto pt-3 border-t border-white/10 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedDetailPlace(destination)}
                        className="btn-glass px-3 py-2 text-xs font-semibold text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/15 rounded-lg flex items-center gap-1.5"
                        title="Open Reviews, History, Source→Dest Guide & YouTube Videos"
                      >
                        <i className="fas fa-book-open" />
                        <span>Reviews & Guide</span>
                      </button>
                      <Link
                        to="/trip-planner"
                        state={{ destination: destination.name, budget: placeCost(destination) }}
                        className="btn-travel flex-1 py-2 text-xs font-semibold text-center rounded-lg"
                      >
                        Plan Trip
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleOpenSimilar(destination.id, destination.name)}
                        className="btn-glass px-2.5 py-2 text-xs text-muted-foreground hover:text-white rounded-lg"
                        title="Find similar destinations"
                      >
                        <i className="fas fa-compass" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleSave(destination)}
                        className={`btn-glass px-2.5 py-2 text-xs rounded-lg ${
                          isSaved ? 'text-red-400 border-red-500/30 bg-red-500/10' : 'text-muted-foreground hover:text-red-400'
                        }`}
                        title={isSaved ? 'Saved' : 'Save to profile'}
                      >
                        <i className="fas fa-heart" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination Controls */}
        {!isLoading && totalPages > 1 && (
          <div className="mt-12 flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="btn-glass px-3.5 py-2 rounded-xl text-xs font-semibold disabled:opacity-40"
            >
              <i className="fas fa-chevron-left mr-1" />
              Previous
            </button>

            <div className="flex items-center gap-1 px-2">
              {Array.from({ length: totalPages }).map((_, i) => {
                const pageNum = i + 1;
                // Show first, last, and pages close to current
                if (pageNum === 1 || pageNum === totalPages || Math.abs(pageNum - currentPage) <= 1) {
                  return (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => setCurrentPage(pageNum)}
                      className={`w-8 h-8 rounded-lg text-xs font-bold transition-colors ${
                        currentPage === pageNum
                          ? 'bg-primary text-primary-foreground shadow-sm'
                          : 'bg-white/5 text-muted-foreground hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                }
                if (pageNum === 2 && currentPage > 3) return <span key="dots1" className="text-muted-foreground text-xs">...</span>;
                if (pageNum === totalPages - 1 && currentPage < totalPages - 2) return <span key="dots2" className="text-muted-foreground text-xs">...</span>;
                return null;
              })}
            </div>

            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="btn-glass px-3.5 py-2 rounded-xl text-xs font-semibold disabled:opacity-40"
            >
              Next
              <i className="fas fa-chevron-right ml-1" />
            </button>
          </div>
        )}
      </div>

      {/* Detailed Place Explorer Modal (Reviews, History, Transit, YT) */}
      <AnimatePresence>
        {selectedDetailPlace && (
          <PlaceDetailsModal
            place={selectedDetailPlace}
            onClose={() => setSelectedDetailPlace(null)}
            onPlaceUpdated={(updated) => {
              setSelectedDetailPlace(updated);
              refetch();
            }}
          />
        )}
      </AnimatePresence>

      {/* Similar Destinations Modal */}
      <AnimatePresence>
        {similarModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.93 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.93 }}
              className="glass-card max-w-2xl w-full p-6 max-h-[85vh] overflow-y-auto border border-white/20 rounded-2xl shadow-2xl"
            >
              <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-4">
                <div>
                  <h3 className="text-lg font-bold text-foreground">
                    Destinations Similar to <span className="text-primary">{similarTarget}</span>
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Computed via Cosine Similarity across category, geographic, and activity vectors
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
                  <p className="text-xs text-muted-foreground">Running ML similarity matching...</p>
                </div>
              ) : similarPlaces.length === 0 ? (
                <div className="py-8 text-center text-muted-foreground text-xs">
                  No similar places found in this cluster.
                </div>
              ) : (
                <div className="space-y-3">
                  {similarPlaces.map((sp) => (
                    <div
                      key={sp.id}
                      className="p-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-between gap-4 transition-colors"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-bold text-foreground text-sm truncate">{sp.name}</h4>
                          {(sp.category || sp.tags?.[0]) && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-primary/20 text-primary font-semibold">
                              {sp.category || sp.tags?.[0]}
                            </span>
                          )}
                          <span className="text-xs text-muted-foreground">{sp.state || sp.region}</span>
                        </div>
                        <p className="text-xs text-muted-foreground line-clamp-1 mb-1">{sp.description}</p>
                        <div className="text-[11px] text-muted-foreground">
                          Estimated Cost: <strong className="text-primary">₹{Number(sp.cost ?? sp.avg_cost ?? 0).toLocaleString('en-IN')}</strong>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-xs font-extrabold text-primary block mb-2">
                          {Math.round((sp.similarity_score || 0) * 100)}% Match
                        </span>
                        <Link
                          to="/trip-planner"
                          state={{ destination: sp.name, budget: sp.cost ?? sp.avg_cost ?? 10000 }}
                          onClick={() => setSimilarModalOpen(false)}
                          className="btn-travel px-3 py-1.5 text-xs rounded-lg block font-semibold"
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

export default Destinations;
