import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getCatalog, type CatalogPlace } from '@/lib/api';

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400&h=300&fit=crop';

const categories = [
  { id: 'all', label: 'All Destinations', icon: 'fas fa-globe', tags: [] as string[] },
  { id: 'beach', label: 'Beaches', icon: 'fas fa-umbrella-beach', tags: ['beach'] },
  { id: 'mountain', label: 'Mountains', icon: 'fas fa-mountain', tags: ['mountain', 'hill', 'scenic'] },
  { id: 'heritage', label: 'Heritage', icon: 'fas fa-monument', tags: ['heritage', 'history', 'culture'] },
  { id: 'adventure', label: 'Adventure', icon: 'fas fa-hiking', tags: ['adventure', 'trek', 'trail'] },
  { id: 'spiritual', label: 'Spiritual', icon: 'fas fa-om', tags: ['spiritual', 'temple', 'pilgrimage'] },
];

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

const Destinations: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  const { data: places = [], isLoading, isError, error, refetch } = useQuery({
    queryKey: ['catalog'],
    queryFn: getCatalog,
    staleTime: 5 * 60 * 1000,
  });

  const filteredDestinations = useMemo(
    () =>
      places.filter(
        (place) => matchesSearch(place, searchTerm) && matchesCategory(place, selectedCategory)
      ),
    [places, searchTerm, selectedCategory]
  );

  const trendingDestinations = useMemo(
    () => [...places].sort((a, b) => (b.popularity || 0) - (a.popularity || 0)).slice(0, 4),
    [places]
  );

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
            Discover Amazing Destinations
          </h1>
          <p className="text-xl text-muted-foreground">
            Explore handpicked destinations for your next adventure
          </p>
          {!isLoading && places.length > 0 && (
            <p className="text-sm text-muted-foreground mt-2">
              {places.length} places in catalog
            </p>
          )}
        </motion.div>

        {/* Search and Filters */}
        <div className="mb-8 space-y-6">
          <div className="relative max-w-2xl mx-auto">
            <i className="fas fa-search absolute left-4 top-1/2 transform -translate-y-1/2 text-muted-foreground"></i>
            <input
              type="text"
              placeholder="Search by name, region, or tags..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input-glass w-full pl-12 pr-4 py-4 text-lg"
              disabled={isLoading}
            />
          </div>

          <div className="flex flex-wrap justify-center gap-3">
            {categories.map((category) => (
              <button
                key={category.id}
                onClick={() => setSelectedCategory(category.id)}
                disabled={isLoading}
                className={`px-6 py-3 rounded-lg border transition-all ${
                  selectedCategory === category.id
                    ? 'border-primary bg-primary/20 text-primary'
                    : 'border-white/10 bg-white/5 text-muted-foreground hover:border-primary/50 hover:text-foreground'
                }`}
              >
                <i className={`${category.icon} mr-2`}></i>
                {category.label}
              </button>
            ))}
          </div>
        </div>

        {/* Loading */}
        {isLoading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="glass-card overflow-hidden animate-pulse">
                <div className="h-48 bg-white/5" />
                <div className="p-6 space-y-3">
                  <div className="h-5 bg-white/10 rounded w-3/4" />
                  <div className="h-4 bg-white/5 rounded w-full" />
                  <div className="h-4 bg-white/5 rounded w-2/3" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error */}
        {isError && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-16 glass-card max-w-lg mx-auto"
          >
            <i className="fas fa-exclamation-triangle text-5xl text-warning mb-4"></i>
            <h3 className="text-xl font-semibold text-foreground mb-2">Could not load destinations</h3>
            <p className="text-muted-foreground text-sm mb-6">
              {(error as Error)?.message || 'Please check that the backend is running.'}
            </p>
            <button onClick={() => refetch()} className="btn-travel px-6 py-3">
              Try Again
            </button>
          </motion.div>
        )}

        {/* Destinations Grid */}
        {!isLoading && !isError && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredDestinations.map((destination, index) => (
              <motion.div
                key={destination.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(index * 0.05, 0.4) }}
                className="glass-card overflow-hidden hover:border-primary/30 transition-all group"
              >
                <div className="relative h-48 overflow-hidden">
                  <img
                    src={placeImage(destination)}
                    alt={destination.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute top-4 right-4 bg-black/50 backdrop-blur-sm px-2 py-1 rounded-full">
                    <div className="flex items-center space-x-1">
                      <i className="fas fa-star text-yellow-400 text-xs"></i>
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

                <div className="p-6">
                  <h3 className="text-xl font-semibold text-foreground mb-2">{destination.name}</h3>

                  <p className="text-muted-foreground text-sm mb-4 line-clamp-2">
                    {destination.description || 'Explore this destination across India.'}
                  </p>

                  <div className="space-y-3 mb-4">
                    <div className="flex items-center text-sm text-muted-foreground">
                      <i className="fas fa-clock mr-2 text-primary w-4"></i>
                      {formatDuration(destination.durationDays)}
                    </div>
                    <div className="flex items-center text-sm text-muted-foreground">
                      <i className="fas fa-wallet mr-2 text-primary w-4"></i>
                      {formatBudget(destination.avgCostPerPerson || destination.budget)}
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
                    {(destination.tags || []).length > 3 && (
                      <span className="px-2 py-1 bg-muted/20 text-muted-foreground text-xs rounded-full">
                        +{destination.tags.length - 3}
                      </span>
                    )}
                  </div>

                  <div className="flex space-x-2">
                    <Link
                      to="/trip-planner"
                      state={{ destination: destination.destination || destination.name }}
                      className="flex-1 btn-travel py-2 text-sm text-center"
                    >
                      Plan Trip
                    </Link>
                    <button className="px-3 py-2 btn-glass" aria-label="Save destination">
                      <i className="fas fa-heart"></i>
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {/* No Results */}
        {!isLoading && !isError && filteredDestinations.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-16"
          >
            <i className="fas fa-search text-6xl text-muted-foreground mb-4"></i>
            <h3 className="text-2xl font-semibold text-foreground mb-2">No destinations found</h3>
            <p className="text-muted-foreground mb-6">
              Try adjusting your search or filters to find more destinations.
            </p>
            <button
              onClick={() => {
                setSearchTerm('');
                setSelectedCategory('all');
              }}
              className="btn-travel px-6 py-3"
            >
              Clear Filters
            </button>
          </motion.div>
        )}

        {/* Trending */}
        {!isLoading && !isError && trendingDestinations.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mt-16"
          >
            <h2 className="text-2xl md:text-3xl font-bold text-center mb-8">
              <span className="gradient-text">Trending Destinations</span>
            </h2>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {trendingDestinations.map((dest) => (
                <Link
                  key={dest.id}
                  to="/trip-planner"
                  state={{ destination: dest.destination || dest.name }}
                  className="relative h-32 rounded-lg overflow-hidden group"
                >
                  <img
                    src={placeImage(dest)}
                    alt={dest.name}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-black/40 flex items-end p-4">
                    <div>
                      <h3 className="text-white font-semibold">{dest.name}</h3>
                      <div className="flex items-center space-x-1">
                        <i className="fas fa-star text-yellow-400 text-xs"></i>
                        <span className="text-white text-xs">{popularityRating(dest.popularity)}</span>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default Destinations;
