import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';

const Destinations: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  const categories = [
    { id: 'all', label: 'All Destinations', icon: 'fas fa-globe' },
    { id: 'beach', label: 'Beaches', icon: 'fas fa-umbrella-beach' },
    { id: 'mountain', label: 'Mountains', icon: 'fas fa-mountain' },
    { id: 'heritage', label: 'Heritage', icon: 'fas fa-monument' },
    { id: 'adventure', label: 'Adventure', icon: 'fas fa-hiking' },
    { id: 'spiritual', label: 'Spiritual', icon: 'fas fa-om' }
  ];

  const destinations = [
    {
      id: 1,
      name: 'Goa',
      category: 'beach',
      image: 'https://images.unsplash.com/photo-1512343879784-a960bf40e4f2?w=400&h=300&fit=crop',
      rating: 4.5,
      duration: '3-5 days',
      budget: '₹15,000 - ₹35,000',
      description: 'Beautiful beaches, vibrant nightlife, and Portuguese heritage.',
      highlights: ['Beach Resorts', 'Water Sports', 'Nightlife', 'Seafood'],
      bestTime: 'Nov - Mar'
    },
    {
      id: 2,
      name: 'Kerala',
      category: 'nature',
      image: 'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?w=400&h=300&fit=crop',
      rating: 4.7,
      duration: '5-7 days',
      budget: '₹20,000 - ₹45,000',
      description: 'Backwaters, hill stations, and lush green landscapes.',
      highlights: ['Backwaters', 'Hill Stations', 'Spice Gardens', 'Ayurveda'],
      bestTime: 'Oct - Mar'
    },
    {
      id: 3,
      name: 'Rajasthan',
      category: 'heritage',
      image: 'https://images.unsplash.com/photo-1564507592333-c60657eea523?w=400&h=300&fit=crop',
      rating: 4.6,
      duration: '7-10 days',
      budget: '₹25,000 - ₹60,000',
      description: 'Royal palaces, desert landscapes, and rich cultural heritage.',
      highlights: ['Palaces', 'Desert Safari', 'Forts', 'Culture'],
      bestTime: 'Oct - Mar'
    },
    {
      id: 4,
      name: 'Himachal Pradesh',
      category: 'mountain',
      image: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400&h=300&fit=crop',
      rating: 4.4,
      duration: '4-6 days',
      budget: '₹18,000 - ₹40,000',
      description: 'Snow-capped mountains, hill stations, and adventure activities.',
      highlights: ['Hill Stations', 'Trekking', 'Snow Activities', 'Temples'],
      bestTime: 'Mar - Jun, Oct - Feb'
    },
    {
      id: 5,
      name: 'Ladakh',
      category: 'adventure',
      image: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400&h=300&fit=crop',
      rating: 4.8,
      duration: '6-8 days',
      budget: '₹30,000 - ₹70,000',
      description: 'High-altitude desert, monasteries, and breathtaking landscapes.',
      highlights: ['Monasteries', 'High Passes', 'Lakes', 'Trekking'],
      bestTime: 'May - Sep'
    },
    {
      id: 6,
      name: 'Rishikesh',
      category: 'spiritual',
      image: 'https://images.unsplash.com/photo-1544735716-392fe2489ffa?w=400&h=300&fit=crop',
      rating: 4.3,
      duration: '2-4 days',
      budget: '₹8,000 - ₹20,000',
      description: 'Yoga capital, river rafting, and spiritual experiences.',
      highlights: ['Yoga', 'River Rafting', 'Temples', 'Adventure'],
      bestTime: 'Feb - May, Sep - Nov'
    },
    {
      id: 7,
      name: 'Andaman Islands',
      category: 'beach',
      image: 'https://images.unsplash.com/photo-1559827260-dc66d52bef19?w=400&h=300&fit=crop',
      rating: 4.6,
      duration: '5-7 days',
      budget: '₹35,000 - ₹80,000',
      description: 'Pristine beaches, coral reefs, and water sports.',
      highlights: ['Beaches', 'Scuba Diving', 'Water Sports', 'Islands'],
      bestTime: 'Oct - May'
    },
    {
      id: 8,
      name: 'Sikkim',
      category: 'mountain',
      image: 'https://images.unsplash.com/photo-1605538883669-825200433431?w=400&h=300&fit=crop',
      rating: 4.5,
      duration: '4-6 days',
      budget: '₹22,000 - ₹50,000',
      description: 'Mountain peaks, monasteries, and alpine lakes.',
      highlights: ['Mountains', 'Monasteries', 'Lakes', 'Trekking'],
      bestTime: 'Mar - May, Oct - Dec'
    }
  ];

  const filteredDestinations = destinations.filter(dest => {
    const matchesSearch = dest.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         dest.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || dest.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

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
        </motion.div>

        {/* Search and Filters */}
        <div className="mb-8 space-y-6">
          {/* Search Bar */}
          <div className="relative max-w-2xl mx-auto">
            <i className="fas fa-search absolute left-4 top-1/2 transform -translate-y-1/2 text-muted-foreground"></i>
            <input
              type="text"
              placeholder="Search destinations..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input-glass w-full pl-12 pr-4 py-4 text-lg"
            />
          </div>

          {/* Category Filters */}
          <div className="flex flex-wrap justify-center gap-3">
            {categories.map((category) => (
              <button
                key={category.id}
                onClick={() => setSelectedCategory(category.id)}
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

        {/* Destinations Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredDestinations.map((destination, index) => (
            <motion.div
              key={destination.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="glass-card overflow-hidden hover:border-primary/30 transition-all group"
            >
              {/* Image */}
              <div className="relative h-48 overflow-hidden">
                <img
                  src={destination.image}
                  alt={destination.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute top-4 right-4 bg-black/50 backdrop-blur-sm px-2 py-1 rounded-full">
                  <div className="flex items-center space-x-1">
                    <i className="fas fa-star text-yellow-400 text-xs"></i>
                    <span className="text-white text-xs font-medium">{destination.rating}</span>
                  </div>
                </div>
                <div className="absolute bottom-4 left-4 bg-black/50 backdrop-blur-sm px-3 py-1 rounded-full">
                  <span className="text-white text-xs font-medium">{destination.bestTime}</span>
                </div>
              </div>

              {/* Content */}
              <div className="p-6">
                <h3 className="text-xl font-semibold text-foreground mb-2">
                  {destination.name}
                </h3>
                
                <p className="text-muted-foreground text-sm mb-4 line-clamp-2">
                  {destination.description}
                </p>

                <div className="space-y-3 mb-4">
                  <div className="flex items-center text-sm text-muted-foreground">
                    <i className="fas fa-clock mr-2 text-primary w-4"></i>
                    {destination.duration}
                  </div>
                  
                  <div className="flex items-center text-sm text-muted-foreground">
                    <i className="fas fa-wallet mr-2 text-primary w-4"></i>
                    {destination.budget}
                  </div>
                </div>

                {/* Highlights */}
                <div className="flex flex-wrap gap-2 mb-4">
                  {destination.highlights.slice(0, 3).map((highlight) => (
                    <span
                      key={highlight}
                      className="px-2 py-1 bg-primary/20 text-primary text-xs rounded-full"
                    >
                      {highlight}
                    </span>
                  ))}
                  {destination.highlights.length > 3 && (
                    <span className="px-2 py-1 bg-muted/20 text-muted-foreground text-xs rounded-full">
                      +{destination.highlights.length - 3}
                    </span>
                  )}
                </div>

                {/* Actions */}
                <div className="flex space-x-2">
                  <Link
                    to="/trip-planner"
                    state={{ destination: destination.name }}
                    className="flex-1 btn-travel py-2 text-sm text-center"
                  >
                    Plan Trip
                  </Link>
                  
                  <button className="px-3 py-2 btn-glass">
                    <i className="fas fa-heart"></i>
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* No Results */}
        {filteredDestinations.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-16"
          >
            <i className="fas fa-search text-6xl text-muted-foreground mb-4"></i>
            <h3 className="text-2xl font-semibold text-foreground mb-2">
              No destinations found
            </h3>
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

        {/* Popular Destinations Section */}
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
            {destinations.slice(0, 4).map((dest) => (
              <Link
                key={dest.id}
                to="/trip-planner"
                state={{ destination: dest.name }}
                className="relative h-32 rounded-lg overflow-hidden group"
              >
                <img
                  src={dest.image}
                  alt={dest.name}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-black/40 flex items-end p-4">
                  <div>
                    <h3 className="text-white font-semibold">{dest.name}</h3>
                    <div className="flex items-center space-x-1">
                      <i className="fas fa-star text-yellow-400 text-xs"></i>
                      <span className="text-white text-xs">{dest.rating}</span>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Destinations;