import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { toast } from '@/components/ui/sonner';
import { isLoggedIn } from '@/lib/api';

const FALLBACK_TRIP_IMAGE =
  'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=400&h=300&fit=crop';

const MyTrips: React.FC = () => {
  const { state, actions } = useApp();
  const [filter, setFilter] = useState<'all' | 'planned' | 'booked' | 'completed' | 'cancelled'>('all');

  const sampleTrips = [
    {
      id: 'demo-1',
      destination: 'Goa',
      startDate: '2024-03-15',
      endDate: '2024-03-20',
      status: 'planned' as const,
      budget: 25000,
      travelers: 2,
      image: 'https://images.unsplash.com/photo-1512343879784-a960bf40e4f2?w=400&h=300&fit=crop',
      createdAt: '2024-01-15T10:00:00Z',
      preferences: ['Beach', 'Adventure']
    },
    {
      id: 'demo-2',
      destination: 'Kerala',
      startDate: '2024-04-10',
      endDate: '2024-04-17',
      status: 'booked' as const,
      budget: 35000,
      travelers: 2,
      image: 'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?w=400&h=300&fit=crop',
      createdAt: '2024-01-20T10:00:00Z',
      preferences: ['Nature', 'Culture']
    },
    {
      id: 'demo-3',
      destination: 'Rajasthan',
      startDate: '2024-02-01',
      endDate: '2024-02-08',
      status: 'completed' as const,
      budget: 40000,
      travelers: 2,
      image: 'https://images.unsplash.com/photo-1564507592333-c60657eea523?w=400&h=300&fit=crop',
      createdAt: '2024-01-01T10:00:00Z',
      preferences: ['History', 'Culture']
    }
  ];

  const authed = isLoggedIn();

  useEffect(() => {
    if (authed) {
      actions.fetchTrips();
    }
  }, [authed, actions]);

  const allTrips = useMemo(() => (authed ? state.trips : sampleTrips), [authed, state.trips]);
  const filteredTrips = filter === 'all' ? allTrips : allTrips.filter(trip => trip.status === filter);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'planned': return 'bg-warning/20 text-warning border-warning/30';
      case 'booked': return 'bg-info/20 text-info border-info/30';
      case 'completed': return 'bg-success/20 text-success border-success/30';
      case 'cancelled': return 'bg-destructive/20 text-destructive border-destructive/30';
      default: return 'bg-muted/20 text-muted-foreground border-muted/30';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'planned': return 'fas fa-calendar-plus';
      case 'booked': return 'fas fa-check-circle';
      case 'completed': return 'fas fa-check-double';
      case 'cancelled': return 'fas fa-times-circle';
      default: return 'fas fa-circle';
    }
  };

  const handleDeleteTrip = async (tripId: string) => {
    if (window.confirm('Are you sure you want to delete this trip?')) {
      try {
        await actions.deleteTrip(tripId);
        toast.success('Trip deleted successfully');
      } catch (err: unknown) {
        toast.error((err as Error)?.message || 'Failed to delete trip');
      }
    }
  };

  const calculateTripStats = () => {
    const stats = {
      total: allTrips.length,
      planned: allTrips.filter(t => t.status === 'planned').length,
      booked: allTrips.filter(t => t.status === 'booked').length,
      completed: allTrips.filter(t => t.status === 'completed').length,
      totalBudget: allTrips.reduce((sum, trip) => sum + trip.budget, 0),
      destinations: new Set(allTrips.map(t => t.destination)).size
    };
    return stats;
  };

  const stats = calculateTripStats();

  const statCards = [
    { icon: 'fas fa-calendar-check', label: 'Total Trips', value: stats.total, color: 'from-primary to-secondary' },
    { icon: 'fas fa-map-marker-alt', label: 'Destinations', value: stats.destinations, color: 'from-secondary to-accent' },
    { icon: 'fas fa-wallet', label: 'Total Budget', value: `₹${stats.totalBudget.toLocaleString()}`, color: 'from-accent to-warning' },
    { icon: 'fas fa-check-double', label: 'Completed', value: stats.completed, color: 'from-success to-primary' }
  ];

  const filterOptions = [
    { key: 'all', label: 'All Trips', count: stats.total },
    { key: 'planned', label: 'Planned', count: stats.planned },
    { key: 'booked', label: 'Booked', count: stats.booked },
    { key: 'completed', label: 'Completed', count: stats.completed }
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
            My Trips
          </h1>
          <p className="text-xl text-muted-foreground">
            Manage and track your travel adventures
          </p>
        </motion.div>

        {/* Login prompt (only when not logged in) */}
        {!authed && (
          <div className="glass-card p-4 mb-8 border border-white/10">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
              <div>
                <p className="text-sm text-muted-foreground">
                  You are viewing demo trips. Sign in to see your saved trip history.
                </p>
              </div>
              <div className="flex gap-2">
                <Link to="/login" className="px-4 py-2 rounded-md btn-travel text-sm font-medium">
                  Login
                </Link>
                <Link to="/trip-planner" className="px-4 py-2 rounded-md btn-glass text-sm font-medium">
                  Plan a Trip without login
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {statCards.map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="glass-card p-6 hover:border-primary/30 transition-all"
            >
              <div className="flex items-center space-x-4">
                <div className={`w-12 h-12 bg-gradient-to-r ${stat.color} rounded-lg flex items-center justify-center`}>
                  <i className={`${stat.icon} text-white`}></i>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                  <p className="text-2xl font-bold text-foreground">{stat.value}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Filters and Actions */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 space-y-4 md:space-y-0">
          <div className="flex flex-wrap gap-2">
            {filterOptions.map((option) => (
              <button
                key={option.key}
                onClick={() => setFilter(option.key as any)}
                className={`px-4 py-2 rounded-lg border transition-all ${
                  filter === option.key
                    ? 'border-primary bg-primary/20 text-primary'
                    : 'border-white/10 bg-white/5 text-muted-foreground hover:border-primary/50 hover:text-foreground'
                }`}
              >
                {option.label} ({option.count})
              </button>
            ))}
          </div>

          <Link
            to="/trip-planner"
            className="btn-travel px-6 py-3 rounded-lg font-medium inline-flex items-center space-x-2"
          >
            <i className="fas fa-plus"></i>
            <span>Plan New Trip</span>
          </Link>
        </div>

        {/* Trips List */}
        {authed && state.tripsLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="glass-card overflow-hidden animate-pulse">
                <div className="h-48 bg-white/5" />
                <div className="p-6 space-y-3">
                  <div className="h-5 bg-white/10 rounded w-2/3" />
                  <div className="h-4 bg-white/5 rounded w-full" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredTrips.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="glass-card p-12 text-center"
          >
            <i className="fas fa-suitcase text-6xl text-muted-foreground mb-6"></i>
            <h3 className="text-2xl font-semibold text-foreground mb-4">
              {filter === 'all' ? 'No trips yet' : `No ${filter} trips`}
            </h3>
            <p className="text-muted-foreground mb-8">
              {filter === 'all' 
                ? "Start planning your first adventure!"
                : `You don't have any ${filter} trips yet.`
              }
            </p>
            <Link
              to="/trip-planner"
              className="btn-travel px-6 py-3 rounded-lg font-medium inline-flex items-center space-x-2"
            >
              <i className="fas fa-plus"></i>
              <span>Plan Your First Trip</span>
            </Link>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTrips.map((trip, index) => (
              <motion.div
                key={trip.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="glass-card overflow-hidden hover:border-primary/30 transition-all group"
              >
                {/* Trip Image */}
                <div className="relative h-48 overflow-hidden">
                  <img
                    src={trip.image || FALLBACK_TRIP_IMAGE}
                    alt={trip.destination}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute top-4 right-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(trip.status)}`}>
                      <i className={`${getStatusIcon(trip.status)} mr-1`}></i>
                      {trip.status.charAt(0).toUpperCase() + trip.status.slice(1)}
                    </span>
                  </div>
                </div>

                {/* Trip Content */}
                <div className="p-6">
                  <h3 className="text-xl font-semibold text-foreground mb-2">
                    {trip.destination}
                  </h3>
                  
                  <div className="space-y-2 mb-4">
                    <div className="flex items-center text-sm text-muted-foreground">
                      <i className="fas fa-calendar mr-2 text-primary w-4"></i>
                      {new Date(trip.startDate).toLocaleDateString()} - {new Date(trip.endDate).toLocaleDateString()}
                    </div>
                    
                    <div className="flex items-center text-sm text-muted-foreground">
                      <i className="fas fa-users mr-2 text-primary w-4"></i>
                      {trip.travelers} {trip.travelers === 1 ? 'Traveler' : 'Travelers'}
                    </div>
                    
                    <div className="flex items-center text-sm text-muted-foreground">
                      <i className="fas fa-wallet mr-2 text-primary w-4"></i>
                      ₹{Number(trip.budget ?? 0).toLocaleString('en-IN')}
                    </div>
                  </div>

                  {/* Preferences */}
                  {trip.preferences && trip.preferences.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-4">
                      {trip.preferences.slice(0, 3).map((pref) => (
                        <span
                          key={pref}
                          className="px-2 py-1 bg-primary/20 text-primary text-xs rounded-full"
                        >
                          {pref}
                        </span>
                      ))}
                      {trip.preferences.length > 3 && (
                        <span className="px-2 py-1 bg-muted/20 text-muted-foreground text-xs rounded-full">
                          +{trip.preferences.length - 3} more
                        </span>
                      )}
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex space-x-2">
                    <Link
                      to={`/trip-results`}
                      state={{ trip }}
                      className="flex-1 btn-travel py-2 text-sm text-center"
                    >
                      <i className="fas fa-eye mr-2"></i>
                      View Details
                    </Link>
                    
                    <button
                      onClick={() => handleDeleteTrip(trip.id)}
                      className="px-3 py-2 bg-destructive/20 text-destructive rounded-lg hover:bg-destructive/30 transition-colors"
                    >
                      <i className="fas fa-trash"></i>
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default MyTrips;