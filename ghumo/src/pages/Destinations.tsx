import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getCatalog, type CatalogPlace } from '@/lib/api';
import AnimatedMap from '@/components/AnimatedMap';
import PlaceDetailSheet from '@/components/PlaceDetailSheet';
import { formatBudget, placeCost, placeImage, popularityRating } from '@/lib/place-utils';

const categories = [
  { id: 'all', label: 'All', icon: 'fas fa-globe', tags: [] as string[] },
  { id: 'beach', label: 'Beaches', icon: 'fas fa-umbrella-beach', tags: ['beach'] },
  { id: 'mountain', label: 'Mountains', icon: 'fas fa-mountain', tags: ['mountain', 'hill', 'scenic'] },
  { id: 'heritage', label: 'Heritage', icon: 'fas fa-monument', tags: ['heritage', 'history', 'culture'] },
  { id: 'adventure', label: 'Adventure', icon: 'fas fa-hiking', tags: ['adventure', 'trek', 'trail'] },
  { id: 'spiritual', label: 'Spiritual', icon: 'fas fa-om', tags: ['spiritual', 'temple', 'pilgrimage'] },
];

type SortOption = 'popular' | 'budget-low' | 'budget-high' | 'name';
type ViewMode = 'grid' | 'list';

function placeImage(place: CatalogPlace): string {
  if (place.image?.trim()) return place.image;
  return FALLBACK_IMAGE;
}

function formatBudget(cost: number): string {
  if (!cost) return 'Budget varies';
  return `₹${cost.toLocaleString('en-IN')} / person`;
}

function formatDuration(days: number): string {
  const d = Math.max(1, days || 1);
  return d === 1 ? '1 day' : `${d} days`;
}

function popularityRating(popularity: number): string {
  return (Math.min(100, Math.max(0, popularity)) / 20).toFixed(1);
}

function placeCost(place: CatalogPlace): number {
  return place.avgCostPerPerson || place.budget || 0;
}

function matchesCategory(place: CatalogPlace, categoryId: string): boolean {
  if (categoryId === 'all') return true;
  const cat = categories.find((c) => c.id === categoryId);
  if (!cat?.tags.length) return true;
  const placeTags = (place.tags || []).map((t) => t.toLowerCase());
  return cat.tags.some((t) => placeTags.includes(t));
}

function matchesSearch(place: CatalogPlace, term: string): boolean {
  const q = term.trim().toLowerCase();
  if (!q) return true;
  const haystack = [
    place.name,
    place.description,
    place.region,
    place.destination,
    ...(place.tags || []),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  return haystack.includes(q);
}

const cardVariants = {
  hidden: { opacity: 0, y: 24, scale: 0.96 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { delay: Math.min(i * 0.04, 0.35), duration: 0.4, ease: 'easeOut' as const },
  }),
  exit: { opacity: 0, scale: 0.95, transition: { duration: 0.2 } },
};

const Destinations: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sortBy, setSortBy] = useState<SortOption>('popular');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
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
      (place) => matchesSearch(place, searchTerm) && matchesCategory(place, selectedCategory)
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
  }, [places, searchTerm, selectedCategory, sortBy]);

  const trendingDestinations = useMemo(
    () => [...places].sort((a, b) => (b.popularity || 0) - (a.popularity || 0)).slice(0, 6),
    [places]
  );

  const toggleSave = (id: number) => {
    setSavedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      localStorage.setItem('ghumo-saved-destinations', JSON.stringify([...next]));
      return next;
    });
  };

  return (
    <div className="page-shell">
      <div className="container mx-auto max-w-7xl">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-10"
        >
          <motion.span
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1 }}
            className="inline-block px-4 py-1.5 rounded-full text-xs font-medium bg-primary/10 text-primary border border-primary/20 mb-4"
          >
            <i className="fas fa-compass mr-2" />
            Explore India
          </motion.span>
          <h1 className="text-3xl md:text-5xl font-bold gradient-text mb-4">
            Discover Amazing Destinations
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Explore handpicked destinations for your next adventure
          </p>
        </motion.div>

        {/* Search and Filters */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="mb-8 space-y-5"
        >
          <div className="relative max-w-2xl mx-auto group">
            <i className="fas fa-search absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors" />
            <input
              type="text"
              placeholder="Search by name, region, or tags..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input-glass w-full pl-12 pr-12 py-4 text-lg"
              disabled={isLoading}
            />
            <AnimatePresence>
              {searchTerm && (
                <motion.button
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  onClick={() => setSearchTerm('')}
                  className="absolute right-4 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
                  aria-label="Clear search"
                >
                  <i className="fas fa-times text-xs" />
                </motion.button>
              )}
            </AnimatePresence>
          </div>

          <div className="flex flex-wrap justify-center gap-2">
            {categories.map((category) => (
              <button
                key={category.id}
                onClick={() => setSelectedCategory(category.id)}
                disabled={isLoading}
                className={`filter-pill relative ${selectedCategory === category.id ? 'filter-pill-active' : ''}`}
              >
                {selectedCategory === category.id && (
                  <motion.span
                    layoutId="category-pill"
                    className="absolute inset-0 rounded-full bg-primary/15 border border-primary/30"
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                  />
                )}
                <span className="relative flex items-center gap-2">
                  <i className={category.icon} />
                  {category.label}
                </span>
              </button>
            ))}
          </div>

          {/* Toolbar */}
          {!isLoading && !isError && places.length > 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-wrap items-center justify-between gap-4 pt-2"
            >
              <p className="text-sm text-muted-foreground">
                Showing{' '}
                <motion.span
                  key={filteredDestinations.length}
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-primary font-semibold"
                >
                  {filteredDestinations.length}
                </motion.span>{' '}
                of {places.length} destinations
              </p>

              <div className="flex items-center gap-3">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="input-glass py-2 px-3 text-sm cursor-pointer"
                >
                  <option value="popular">Most Popular</option>
                  <option value="budget-low">Budget: Low to High</option>
                  <option value="budget-high">Budget: High to Low</option>
                  <option value="name">Name A–Z</option>
                </select>

                <div className="flex rounded-lg border border-white/10 overflow-hidden">
                  {(['grid', 'list'] as ViewMode[]).map((mode) => (
                    <button
                      key={mode}
                      onClick={() => setViewMode(mode)}
                      className={`px-3 py-2 text-sm transition-all ${
                        viewMode === mode
                          ? 'bg-primary/20 text-primary'
                          : 'bg-white/5 text-muted-foreground hover:text-foreground'
                      }`}
                      aria-label={`${mode} view`}
                    >
                      <i className={`fas fa-${mode === 'grid' ? 'th-large' : 'list'}`} />
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </motion.div>

        {/* Loading */}
        {isLoading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="glass-card overflow-hidden">
                <div className="h-48 skeleton-shimmer" />
                <div className="p-6 space-y-3">
                  <div className="h-5 skeleton-shimmer rounded w-3/4" />
                  <div className="h-4 skeleton-shimmer rounded w-full" />
                  <div className="h-4 skeleton-shimmer rounded w-2/3" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error */}
        {isError && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-16 glass-card max-w-lg mx-auto"
          >
            <motion.i
              animate={{ rotate: [0, -10, 10, 0] }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="fas fa-exclamation-triangle text-5xl text-warning mb-4 block"
            />
            <h3 className="text-xl font-semibold text-foreground mb-2">Could not load destinations</h3>
            <p className="text-muted-foreground text-sm mb-6">
              {(error as Error)?.message || 'Please check that the backend is running.'}
            </p>
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => refetch()}
              className="btn-travel px-6 py-3"
            >
              Try Again
            </motion.button>
          </motion.div>
        )}

        {/* Destinations Grid / List */}
        {!isLoading && !isError && filteredDestinations.length > 0 && (
          <motion.div
            layout
            className={
              viewMode === 'grid'
                ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6'
                : 'flex flex-col gap-4'
            }
          >
            <AnimatePresence mode="popLayout">
              {filteredDestinations.map((destination, index) => (
                <motion.div
                  key={destination.id}
                  layout
                  custom={index}
                  variants={cardVariants}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  className={`glass-card-interactive overflow-hidden group ${
                    viewMode === 'list' ? 'flex flex-col sm:flex-row' : ''
                  }`}
                >
                  <div
                    className={`relative overflow-hidden ${
                      viewMode === 'list' ? 'sm:w-64 h-48 sm:h-auto shrink-0' : 'h-48'
                    }`}
                  >
                    <img
                      src={placeImage(destination)}
                      alt={destination.name}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                    <div className="absolute top-4 right-4 bg-black/50 backdrop-blur-sm px-2 py-1 rounded-full">
                      <div className="flex items-center space-x-1">
                        <i className="fas fa-star text-yellow-400 text-xs" />
                        <span className="text-white text-xs font-medium">
                          {popularityRating(destination.popularity)}
                        </span>
                      </div>
                    </div>
                    {destination.region && (
                      <div className="absolute bottom-4 left-4 bg-black/50 backdrop-blur-sm px-3 py-1 rounded-full">
                        <span className="text-white text-xs font-medium">{destination.region}</span>
                      </div>
                    )}
                  </div>

                  <div className={`p-6 flex flex-col ${viewMode === 'list' ? 'flex-1' : ''}`}>
                    <h3 className="text-xl font-semibold text-foreground mb-2 group-hover:text-primary transition-colors">
                      {destination.name}
                    </h3>

                    <p className="text-muted-foreground text-sm mb-4 line-clamp-2 flex-grow">
                      {destination.description || 'Explore this destination across India.'}
                    </p>

                    <div className={`space-y-2 mb-4 ${viewMode === 'list' ? 'sm:flex sm:gap-6 sm:space-y-0' : ''}`}>
                      <div className="flex items-center text-sm text-muted-foreground">
                        <i className="fas fa-clock mr-2 text-primary w-4" />
                        {formatDuration(destination.durationDays)}
                      </div>
                      <div className="flex items-center text-sm text-muted-foreground">
                        <i className="fas fa-wallet mr-2 text-primary w-4" />
                        {formatBudget(placeCost(destination))}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 mb-4">
                      {(destination.tags || []).slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-1 bg-primary/20 text-primary text-xs rounded-full capitalize"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>

                    <div className="flex space-x-2 mt-auto">
                      <Link
                        to="/trip-planner"
                        state={{ destination: destination.destination || destination.name }}
                        className="flex-1 btn-travel py-2 text-sm text-center"
                      >
                        Plan Trip
                      </Link>
                      <motion.button
                        whileTap={{ scale: 0.85 }}
                        onClick={() => toggleSave(destination.id)}
                        className={`px-3 py-2 btn-glass ${
                          savedIds.has(destination.id) ? 'text-red-400 border-red-400/30' : ''
                        }`}
                        aria-label={savedIds.has(destination.id) ? 'Remove from saved' : 'Save destination'}
                      >
                        <motion.i
                          key={savedIds.has(destination.id) ? 'saved' : 'unsaved'}
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={{ type: 'spring', stiffness: 500, damping: 15 }}
                          className={`fas fa-heart ${savedIds.has(destination.id) ? 'text-red-400' : ''}`}
                        />
                      </motion.button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}

        {/* No Results */}
        {!isLoading && !isError && filteredDestinations.length === 0 && places.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-16 glass-card max-w-lg mx-auto"
          >
            <motion.i
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="fas fa-search text-6xl text-muted-foreground mb-4 block"
            />
            <h3 className="text-2xl font-semibold text-foreground mb-2">No destinations found</h3>
            <p className="text-muted-foreground mb-6">
              Try adjusting your search or filters to find more destinations.
            </p>
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => {
                setSearchTerm('');
                setSelectedCategory('all');
              }}
              className="btn-travel px-6 py-3"
            >
              Clear Filters
            </motion.button>
          </motion.div>
        )}

        {/* Trending */}
        {!isLoading && !isError && trendingDestinations.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-50px' }}
            transition={{ duration: 0.5 }}
            className="mt-20"
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl md:text-3xl font-bold">
                <span className="gradient-text">Trending Now</span>
              </h2>
              <span className="text-sm text-muted-foreground hidden sm:block">
                <i className="fas fa-fire text-orange-400 mr-1" />
                Popular picks
              </span>
            </div>

            <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide snap-x snap-mandatory">
              {trendingDestinations.map((dest, i) => (
                <motion.div
                  key={dest.id}
                  initial={{ opacity: 0, x: 30 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.08 }}
                  className="snap-start shrink-0 w-56 md:w-64"
                >
                  <Link
                    to="/trip-planner"
                    state={{ destination: dest.destination || dest.name }}
                    className="relative block h-40 rounded-xl overflow-hidden group"
                  >
                    <img
                      src={placeImage(dest)}
                      alt={dest.name}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                    <div className="absolute bottom-0 left-0 right-0 p-4">
                      <h3 className="text-white font-semibold truncate">{dest.name}</h3>
                      <div className="flex items-center space-x-1 mt-1">
                        <i className="fas fa-star text-yellow-400 text-xs" />
                        <span className="text-white/90 text-xs">{popularityRating(dest.popularity)}</span>
                      </div>
                    </div>
                    <div className="absolute top-3 left-3 w-7 h-7 rounded-full bg-primary/90 flex items-center justify-center text-xs font-bold text-primary-foreground">
                      {i + 1}
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default Destinations;
