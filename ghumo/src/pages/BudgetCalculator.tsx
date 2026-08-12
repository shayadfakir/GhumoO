import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../context/AppContext';
import { toast } from '@/components/ui/sonner';

const BudgetCalculator: React.FC = () => {
  const { state, actions } = useApp();
  const [budget, setBudget] = useState({
    accommodation: 20000,
    transportation: 15000,
    food: 10000,
    activities: 8000,
    shopping: 5000,
    miscellaneous: 2000
  });

  const [tripDetails, setTripDetails] = useState({
    destination: '',
    duration: 7,
    travelers: state.travelers,
    tripType: 'standard'
  });

  const totalBudget = Object.values(budget).reduce((sum, value) => sum + value, 0);
  const perPersonBudget = totalBudget / tripDetails.travelers;
  const perDayBudget = totalBudget / tripDetails.duration;

  const budgetCategories = [
    {
      key: 'accommodation' as keyof typeof budget,
      icon: 'fas fa-bed',
      label: 'Accommodation',
      color: 'from-primary to-secondary',
      suggestions: {
        budget: 1500,
        standard: 3000,
        premium: 5000,
        luxury: 8000
      }
    },
    {
      key: 'transportation' as keyof typeof budget,
      icon: 'fas fa-plane',
      label: 'Transportation',
      color: 'from-secondary to-accent',
      suggestions: {
        budget: 2000,
        standard: 4000,
        premium: 7000,
        luxury: 12000
      }
    },
    {
      key: 'food' as keyof typeof budget,
      icon: 'fas fa-utensils',
      label: 'Food & Dining',
      color: 'from-accent to-warning',
      suggestions: {
        budget: 800,
        standard: 1500,
        premium: 2500,
        luxury: 4000
      }
    },
    {
      key: 'activities' as keyof typeof budget,
      icon: 'fas fa-ticket-alt',
      label: 'Activities',
      color: 'from-warning to-primary',
      suggestions: {
        budget: 500,
        standard: 1200,
        premium: 2000,
        luxury: 3500
      }
    },
    {
      key: 'shopping' as keyof typeof budget,
      icon: 'fas fa-shopping-bag',
      label: 'Shopping',
      color: 'from-info to-primary',
      suggestions: {
        budget: 300,
        standard: 800,
        premium: 1500,
        luxury: 3000
      }
    },
    {
      key: 'miscellaneous' as keyof typeof budget,
      icon: 'fas fa-ellipsis-h',
      label: 'Miscellaneous',
      color: 'from-destructive to-warning',
      suggestions: {
        budget: 200,
        standard: 500,
        premium: 800,
        luxury: 1200
      }
    }
  ];

  const handleCategoryUpdate = (category: keyof typeof budget, value: number) => {
    setBudget(prev => ({ ...prev, [category]: value }));
  };

  const applySuggestion = (type: 'budget' | 'standard' | 'premium' | 'luxury') => {
    const newBudget = { ...budget };
    budgetCategories.forEach(category => {
      newBudget[category.key] = category.suggestions[type] * tripDetails.duration;
    });
    setBudget(newBudget);
    toast.success(`Applied ${type} budget suggestions!`);
  };

  const saveBudget = () => {
    actions.setBudget({ ...budget, total: totalBudget });
    toast.success('Budget saved successfully!');
  };

  const exportBudget = () => {
    const budgetData = {
      destination: tripDetails.destination,
      duration: tripDetails.duration,
      travelers: tripDetails.travelers,
      tripType: tripDetails.tripType,
      budget,
      totals: {
        total: totalBudget,
        perPerson: perPersonBudget,
        perDay: perDayBudget
      }
    };
    
    const dataStr = JSON.stringify(budgetData, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    
    const exportFileDefaultName = `budget-${tripDetails.destination || 'trip'}.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
    
    toast.success('Budget exported successfully!');
  };

  return (
    <div className="min-h-screen pt-20 pb-8 px-4">
      <div className="container mx-auto max-w-6xl">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <h1 className="text-3xl md:text-4xl font-bold gradient-text mb-4">
            Budget Calculator
          </h1>
          <p className="text-xl text-muted-foreground">
            Plan your travel expenses and manage your budget effectively
          </p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Trip Details */}
          <div className="lg:col-span-1">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="glass-card p-6 mb-6"
            >
              <h2 className="text-xl font-semibold text-foreground mb-4">Trip Details</h2>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-muted-foreground mb-2">
                    Destination
                  </label>
                  <input
                    type="text"
                    placeholder="Enter destination"
                    value={tripDetails.destination}
                    onChange={(e) => setTripDetails(prev => ({ ...prev, destination: e.target.value }))}
                    className="input-glass w-full"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-muted-foreground mb-2">
                    Duration (days): {tripDetails.duration}
                  </label>
                  <input
                    type="range"
                    min="1"
                    max="30"
                    value={tripDetails.duration}
                    onChange={(e) => setTripDetails(prev => ({ ...prev, duration: parseInt(e.target.value) }))}
                    className="w-full"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-muted-foreground mb-2">
                    Travelers: {tripDetails.travelers}
                  </label>
                  <div className="flex items-center space-x-4">
                    <button
                      onClick={() => setTripDetails(prev => ({ ...prev, travelers: Math.max(1, prev.travelers - 1) }))}
                      className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
                    >
                      <i className="fas fa-minus text-primary"></i>
                    </button>
                    <span className="text-xl font-bold text-primary min-w-[3rem] text-center">
                      {tripDetails.travelers}
                    </span>
                    <button
                      onClick={() => setTripDetails(prev => ({ ...prev, travelers: prev.travelers + 1 }))}
                      className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
                    >
                      <i className="fas fa-plus text-primary"></i>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-muted-foreground mb-2">
                    Trip Type
                  </label>
                  <select
                    value={tripDetails.tripType}
                    onChange={(e) => setTripDetails(prev => ({ ...prev, tripType: e.target.value }))}
                    className="input-glass w-full"
                  >
                    <option value="budget">Budget</option>
                    <option value="standard">Standard</option>
                    <option value="premium">Premium</option>
                    <option value="luxury">Luxury</option>
                  </select>
                </div>
              </div>
            </motion.div>

            {/* Quick Suggestions */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 }}
              className="glass-card p-6 mb-6"
            >
              <h3 className="text-lg font-semibold text-foreground mb-4">Quick Budget Templates</h3>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { type: 'budget' as const, label: 'Budget', icon: 'fas fa-wallet' },
                  { type: 'standard' as const, label: 'Standard', icon: 'fas fa-star' },
                  { type: 'premium' as const, label: 'Premium', icon: 'fas fa-crown' },
                  { type: 'luxury' as const, label: 'Luxury', icon: 'fas fa-gem' }
                ].map((template) => (
                  <button
                    key={template.type}
                    onClick={() => applySuggestion(template.type)}
                    className="btn-glass p-3 text-center"
                  >
                    <i className={`${template.icon} block mb-1 text-primary`}></i>
                    <span className="text-sm">{template.label}</span>
                  </button>
                ))}
              </div>
            </motion.div>

            {/* Budget Summary */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
              className="glass-card p-6"
            >
              <h3 className="text-lg font-semibold text-foreground mb-4">Budget Summary</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Total Budget:</span>
                  <span className="text-xl font-bold text-primary">₹{totalBudget.toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Per Person:</span>
                  <span className="font-semibold text-foreground">₹{Math.round(perPersonBudget).toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Per Day:</span>
                  <span className="font-semibold text-foreground">₹{Math.round(perDayBudget).toLocaleString()}</span>
                </div>
              </div>

              <div className="flex space-x-2 mt-6">
                <button
                  onClick={saveBudget}
                  className="btn-travel flex-1 py-2 text-sm"
                >
                  <i className="fas fa-save mr-2"></i>
                  Save
                </button>
                <button
                  onClick={exportBudget}
                  className="btn-glass flex-1 py-2 text-sm"
                >
                  <i className="fas fa-download mr-2"></i>
                  Export
                </button>
              </div>
            </motion.div>
          </div>

          {/* Budget Categories */}
          <div className="lg:col-span-2">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {budgetCategories.map((category, index) => (
                <motion.div
                  key={category.key}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="glass-card p-6"
                >
                  <div className="flex items-center mb-4">
                    <div className={`w-12 h-12 bg-gradient-to-r ${category.color} rounded-lg flex items-center justify-center mr-4`}>
                      <i className={`${category.icon} text-white`}></i>
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-foreground">{category.label}</h3>
                      <p className="text-sm text-muted-foreground">
                        ₹{budget[category.key].toLocaleString()}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm text-muted-foreground mb-2">
                        Amount: ₹{budget[category.key].toLocaleString()}
                      </label>
                      <input
                        type="range"
                        min="0"
                        max="50000"
                        step="500"
                        value={budget[category.key]}
                        onChange={(e) => handleCategoryUpdate(category.key, parseInt(e.target.value))}
                        className="w-full"
                      />
                    </div>

                    <input
                      type="number"
                      value={budget[category.key]}
                      onChange={(e) => handleCategoryUpdate(category.key, parseInt(e.target.value) || 0)}
                      className="input-glass w-full"
                      placeholder="Enter amount"
                    />

                    <div className="text-xs text-muted-foreground">
                      Per day: ₹{Math.round(budget[category.key] / tripDetails.duration).toLocaleString()}
                    </div>
                  </div>

                  {/* Percentage of total budget */}
                  <div className="mt-4">
                    <div className="flex justify-between text-sm text-muted-foreground mb-1">
                      <span>Share of total</span>
                      <span>{totalBudget > 0 ? Math.round((budget[category.key] / totalBudget) * 100) : 0}%</span>
                    </div>
                    <div className="w-full bg-white/10 rounded-full h-2">
                      <div
                        className={`bg-gradient-to-r ${category.color} h-2 rounded-full transition-all`}
                        style={{ width: `${totalBudget > 0 ? (budget[category.key] / totalBudget) * 100 : 0}%` }}
                      ></div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BudgetCalculator;