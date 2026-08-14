import React from 'react';
import { useLocation, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useApp } from '../context/AppContext';
import { toast } from '@/components/ui/sonner';

const TripResults: React.FC = () => {
  const location = useLocation();
  const { actions } = useApp();

  const trip = location.state?.trip;

  if (!trip) {
    return (
      <div className="min-h-screen pt-20 pb-8 px-4 flex items-center justify-center">
        <div className="text-center max-w-md">
          <i className="fas fa-map-marked-alt text-6xl text-primary mb-6 block" />
          <h2 className="text-2xl font-semibold text-foreground mb-4">No Trip Selected</h2>
          <p className="text-muted-foreground mb-8">
            Navigate here from Trip Planner or My Trips to see your trip details.
          </p>
          <div className="flex gap-3 justify-center">
            <Link to="/my-trips" className="btn-travel px-6 py-3">
              View My Trips
            </Link>
            <Link to="/trip-planner" className="btn-glass px-6 py-3">
              Plan a Trip
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Safe date calculations — guard against invalid / missing dates
  const startMs = trip.startDate ? new Date(trip.startDate).getTime() : Date.now();
  const endMs = trip.endDate ? new Date(trip.endDate).getTime() : startMs + 3 * 24 * 60 * 60 * 1000;
  const rawDuration = Math.ceil((endMs - startMs) / (1000 * 60 * 60 * 24));
  const duration = Number.isFinite(rawDuration) && rawDuration > 0 ? rawDuration : 1;
  const travelers = Math.max(1, trip.travelers || 1);
  const budget = Math.max(0, trip.budget || 0);
  const perDayBudget = Math.round(budget / duration);
  const perPersonBudget = Math.round(budget / travelers);


  const suggestedItinerary = [
    {
      day: 1,
      title: 'Arrival & Exploration',
      activities: ['Airport pickup', 'Hotel check-in', 'Local area exploration', 'Welcome dinner'],
      time: '9:00 AM - 9:00 PM'
    },
    {
      day: 2,
      title: 'Main Attractions',
      activities: ['Top tourist spots', 'Cultural experiences', 'Local cuisine', 'Photography'],
      time: '8:00 AM - 8:00 PM'
    },
    {
      day: 3,
      title: 'Adventure Activities',
      activities: ['Adventure sports', 'Nature walks', 'Local markets', 'Relaxation'],
      time: '7:00 AM - 7:00 PM'
    },
    {
      day: 4,
      title: 'Departure',
      activities: ['Final shopping', 'Hotel checkout', 'Airport transfer', 'Safe journey home'],
      time: '10:00 AM - 6:00 PM'
    }
  ].slice(0, duration);

  const essentialItems = [
    'Valid ID/Passport',
    'Travel insurance',
    'Comfortable clothing',
    'Camera',
    'First aid kit',
    'Power bank',
    'Sunscreen',
    'Local currency'
  ];

  const budgetBreakdown = [
    { category: 'Accommodation', amount: Math.round(budget * 0.4), icon: 'fas fa-bed' },
    { category: 'Transportation', amount: Math.round(budget * 0.3), icon: 'fas fa-plane' },
    { category: 'Food & Dining', amount: Math.round(budget * 0.2), icon: 'fas fa-utensils' },
    { category: 'Activities', amount: Math.round(budget * 0.1), icon: 'fas fa-ticket-alt' }
  ];

  const handleBookTrip = async () => {
    try {
      await actions.updateTrip(trip.id, { status: 'booked' });
      toast.success('Trip booked successfully! 🎉');
    } catch (err: unknown) {
      toast.error((err as Error)?.message || 'Failed to book trip');
    }
  };

  const handleSaveTrip = () => {
    toast.success('Trip saved to your collection!');
  };

  return (
    <div className="min-h-screen pt-20 pb-8 px-4">
      <div className="container mx-auto max-w-6xl">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <h1 className="text-3xl md:text-4xl font-bold gradient-text mb-4">
            Your Perfect Trip to {trip.destination}
          </h1>
          <p className="text-xl text-muted-foreground">
            Here's your personalized travel plan
          </p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* Trip Overview */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="glass-card p-6"
            >
              <div className="flex items-center mb-6">
                <div className="w-16 h-16 bg-gradient-to-r from-primary to-secondary rounded-lg flex items-center justify-center mr-4">
                  <i className="fas fa-map-marked-alt text-2xl text-white"></i>
                </div>
                <div>
                  <h2 className="text-2xl font-semibold text-foreground">{trip.destination}</h2>
                  <p className="text-muted-foreground">
                    {new Date(trip.startDate).toLocaleDateString()} - {new Date(trip.endDate).toLocaleDateString()}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center p-4 bg-white/5 rounded-lg">
                  <i className="fas fa-calendar text-primary text-xl mb-2"></i>
                  <p className="text-sm text-muted-foreground">Duration</p>
                  <p className="font-semibold text-foreground">{duration} days</p>
                </div>
                <div className="text-center p-4 bg-white/5 rounded-lg">
                  <i className="fas fa-users text-primary text-xl mb-2"></i>
                  <p className="text-sm text-muted-foreground">Travelers</p>
                  <p className="font-semibold text-foreground">{trip.travelers}</p>
                </div>
                <div className="text-center p-4 bg-white/5 rounded-lg">
                  <i className="fas fa-wallet text-primary text-xl mb-2"></i>
                  <p className="text-sm text-muted-foreground">Total Budget</p>
                  <p className="font-semibold text-foreground">₹{trip.budget.toLocaleString()}</p>
                </div>
                <div className="text-center p-4 bg-white/5 rounded-lg">
                  <i className="fas fa-star text-primary text-xl mb-2"></i>
                  <p className="text-sm text-muted-foreground">Per Person</p>
                  <p className="font-semibold text-foreground">₹{perPersonBudget.toLocaleString()}</p>
                </div>
              </div>
            </motion.div>

            {/* Suggested Itinerary */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="glass-card p-6"
            >
              <h3 className="text-xl font-semibold text-foreground mb-6 flex items-center">
                <i className="fas fa-route text-primary mr-3"></i>
                Suggested Itinerary
              </h3>

              <div className="space-y-6">
                {suggestedItinerary.map((day, index) => (
                  <div key={day.day} className="flex space-x-4">
                    <div className="flex-shrink-0">
                      <div className="w-12 h-12 bg-gradient-to-r from-primary to-secondary rounded-full flex items-center justify-center text-white font-bold">
                        {day.day}
                      </div>
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between items-start mb-2">
                        <h4 className="font-semibold text-foreground">{day.title}</h4>
                        <span className="text-sm text-muted-foreground">{day.time}</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {day.activities.map((activity, idx) => (
                          <span
                            key={idx}
                            className="px-3 py-1 bg-primary/20 text-primary text-sm rounded-full"
                          >
                            {activity}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Budget Breakdown */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="glass-card p-6"
            >
              <h3 className="text-xl font-semibold text-foreground mb-6 flex items-center">
                <i className="fas fa-chart-pie text-primary mr-3"></i>
                Budget Breakdown
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {budgetBreakdown.map((item, index) => (
                  <div key={item.category} className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-gradient-to-r from-primary to-secondary rounded-lg flex items-center justify-center">
                        <i className={`${item.icon} text-white`}></i>
                      </div>
                      <span className="font-medium text-foreground">{item.category}</span>
                    </div>
                    <span className="font-semibold text-primary">₹{item.amount.toLocaleString()}</span>
                  </div>
                ))}
              </div>

              <div className="mt-6 p-4 bg-primary/10 rounded-lg border border-primary/20">
                <div className="flex justify-between items-center">
                  <span className="font-medium text-foreground">Daily Budget:</span>
                  <span className="font-bold text-primary">₹{perDayBudget.toLocaleString()}/day</span>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Trip Image */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 }}
              className="glass-card overflow-hidden"
            >
              <img
                src={trip.image || `https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=400&h=300&fit=crop`}
                alt={trip.destination}
                className="w-full h-48 object-cover"
              />
              <div className="p-4">
                <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                  trip.status === 'planned' ? 'bg-warning/20 text-warning' :
                  trip.status === 'booked' ? 'bg-info/20 text-info' :
                  trip.status === 'completed' ? 'bg-success/20 text-success' :
                  'bg-muted/20 text-muted-foreground'
                }`}>
                  <i className={`mr-2 ${
                    trip.status === 'planned' ? 'fas fa-calendar-plus' :
                    trip.status === 'booked' ? 'fas fa-check-circle' :
                    trip.status === 'completed' ? 'fas fa-check-double' :
                    'fas fa-circle'
                  }`}></i>
                  {trip.status.charAt(0).toUpperCase() + trip.status.slice(1)}
                </div>
              </div>
            </motion.div>

            {/* Actions */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
              className="glass-card p-6"
            >
              <h3 className="text-lg font-semibold text-foreground mb-4">Quick Actions</h3>
              <div className="space-y-3">
                {trip.status === 'planned' && (
                  <button
                    onClick={handleBookTrip}
                    className="btn-travel w-full py-3"
                  >
                    <i className="fas fa-check-circle mr-2"></i>
                    Book This Trip
                  </button>
                )}
                
                <button
                  onClick={handleSaveTrip}
                  className="btn-glass w-full py-3"
                >
                  <i className="fas fa-heart mr-2"></i>
                  Save to Favorites
                </button>
                
                <Link
                  to="/budget-calculator"
                  className="btn-glass w-full py-3 text-center"
                >
                  <i className="fas fa-calculator mr-2"></i>
                  Adjust Budget
                </Link>
                
                <button className="btn-glass w-full py-3">
                  <i className="fas fa-share mr-2"></i>
                  Share Trip
                </button>
              </div>
            </motion.div>

            {/* Essential Items */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
              className="glass-card p-6"
            >
              <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center">
                <i className="fas fa-list-check text-primary mr-2"></i>
                Packing Checklist
              </h3>
              <div className="space-y-2">
                {essentialItems.map((item, index) => (
                  <label key={index} className="flex items-center space-x-2 text-sm">
                    <input
                      type="checkbox"
                      className="rounded border-white/20 bg-white/10 text-primary focus:ring-primary/20"
                    />
                    <span className="text-muted-foreground">{item}</span>
                  </label>
                ))}
              </div>
            </motion.div>

            {/* Travel Tips */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 }}
              className="glass-card p-6"
            >
              <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center">
                <i className="fas fa-lightbulb text-primary mr-2"></i>
                Travel Tips
              </h3>
              <div className="space-y-3 text-sm text-muted-foreground">
                <div className="flex items-start space-x-2">
                  <i className="fas fa-info-circle text-info mt-0.5 flex-shrink-0"></i>
                  <span>Book accommodations in advance for better rates</span>
                </div>
                <div className="flex items-start space-x-2">
                  <i className="fas fa-shield-alt text-success mt-0.5 flex-shrink-0"></i>
                  <span>Get travel insurance for peace of mind</span>
                </div>
                <div className="flex items-start space-x-2">
                  <i className="fas fa-weather-sun text-warning mt-0.5 flex-shrink-0"></i>
                  <span>Check weather forecast before packing</span>
                </div>
                <div className="flex items-start space-x-2">
                  <i className="fas fa-camera text-primary mt-0.5 flex-shrink-0"></i>
                  <span>Don't forget to capture memories!</span>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TripResults;