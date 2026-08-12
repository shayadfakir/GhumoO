import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { toast } from '@/components/ui/sonner';
import { useApp } from '../context/AppContext';
import { isLoggedIn } from '@/lib/api';
import BudgetCalculator from '../components/BudgetCalculator';
import './HomePage.css';

const HomePage = () => {
  const { actions } = useApp();
  const navigate = useNavigate();

  const [savingsModalOpen, setSavingsModalOpen] = useState(false);
  const [savingsData, setSavingsData] = useState({
    tripPlace: '',
    monthsToSave: '',
    numberOfPersons: '',
    tripType: 'comfortable'
  });
  const [savingsResults, setSavingsResults] = useState({
    estimatedCost: '',
    monthlySavings: '',
    perPersonSavings: ''
  });
  const [showResults, setShowResults] = useState(false);

  // Form state
  const [budget, setBudget] = useState('');
  const [location, setLocation] = useState('');
  const [tripDate, setTripDate] = useState('');
  const [transport, setTransport] = useState('');
  const [selectedMoods, setSelectedMoods] = useState<string[]>([]);
  const [travelerType, setTravelerType] = useState('');
  const [travelerCount, setTravelerCount] = useState('');
  const [travelerMap, setTravelerMap] = useState<Record<string, number>>({});
  const [showTravelerInput, setShowTravelerInput] = useState(false);

  // Handle savings calculator
  const handleOpenCalculator = () => {
    setSavingsModalOpen(true);
  };

  const handleCloseCalculator = () => {
    setSavingsModalOpen(false);
    setSavingsData({ tripPlace: '', monthsToSave: '', numberOfPersons: '', tripType: 'comfortable' });
    setSavingsResults({ estimatedCost: '', monthlySavings: '', perPersonSavings: '' });
    setShowResults(false);
  };

  const handleCalculateSavings = () => {
    const { tripPlace, monthsToSave, numberOfPersons, tripType } = savingsData;

    const monthsNum = Number(monthsToSave);
    const personsNum = Number(numberOfPersons);

    if (!tripPlace || !monthsToSave || monthsNum <= 0 || !tripType || !numberOfPersons || personsNum <= 0) {
      alert('Please fill out all fields correctly.');
      return;
    }

    // Base cost calculation
    let baseCost = 100000;
    if (tripPlace.toLowerCase().includes('paris')) baseCost = 200000;
    else if (tripPlace.toLowerCase().includes('goa')) baseCost = 50000;
    else if (tripPlace.toLowerCase().includes('dubai')) baseCost = 150000;
    else if (tripPlace.toLowerCase().includes('manali')) baseCost = 40000;

    // Trip type multipliers
    let multiplier = 1;
    if (tripType === 'elite') multiplier = 1.5;
    else if (tripType === 'saver') multiplier = 0.7;

    const estimatedCost = baseCost * multiplier;
    const perMonth = estimatedCost / monthsNum;
    const perPersonMonthly = perMonth / personsNum;

    setSavingsResults({
      estimatedCost: `₹${estimatedCost.toFixed(0)}`,
      monthlySavings: `₹${perMonth.toFixed(0)}`,
      perPersonSavings: `₹${perPersonMonthly.toFixed(0)}`
    });
    setShowResults(true);
  };

  // Handle traveler type selection
  const handleTravelerTypeChange = (type: string) => {
    setTravelerType(type);
    if (type === 'alone') {
      setTravelerMap({ alone: 1 });
      setShowTravelerInput(false);
    } else {
      if (travelerMap.alone) {
        const newMap = { ...travelerMap };
        delete newMap.alone;
        setTravelerMap(newMap);
      }
      setShowTravelerInput(true);
    }
  };

  // Handle adding travelers
  const handleAddTraveler = () => {
    const count = parseInt(travelerCount, 10);
    if (isNaN(count) || count <= 0) {
      alert('Please enter a valid number of travelers.');
      return;
    }
    setTravelerMap(prev => ({ ...prev, [travelerType]: count }));
    setTravelerType('');
    setTravelerCount('');
    setShowTravelerInput(false);
  };

  // Handle traveler list actions
  const handleEditTraveler = (type: string, currentCount: number) => {
    const newCount = prompt(`Enter new number of ${type}s:`, currentCount.toString());
    const parsedCount = parseInt(newCount || '', 10);
    if (newCount !== null && !isNaN(parsedCount) && parsedCount > 0) {
      setTravelerMap(prev => ({ ...prev, [type]: parsedCount }));
    } else if (parsedCount === 0) {
      const newMap = { ...travelerMap };
      delete newMap[type];
      setTravelerMap(newMap);
    }
  };

  const handleRemoveTraveler = (type: string) => {
    const newMap = { ...travelerMap };
    delete newMap[type];
    setTravelerMap(newMap);
  };

  // Handle mood selection
  const handleMoodClick = (mood: string) => {
    setSelectedMoods(prev => (prev.includes(mood) ? prev.filter(m => m !== mood) : [...prev, mood]));
  };

  // Handle form submission
  const handleGetTrips = async () => {
    const totalTravelers = Object.values(travelerMap).reduce((sum, n) => sum + Number(n), 0);

    const parsedBudget = parseInt(budget || '0', 10) || 0;
    const mood = selectedMoods[0] || '';
    if (!mood && !parsedBudget) {
      toast.error('Please provide at least Mood or Budget to get AI trips.');
      return;
    }

    // Update context with form data (still used elsewhere)
    actions.setBudget({
      total: parsedBudget,
      accommodation: 0,
      transportation: 0,
      food: 0,
      activities: 0
    });
    actions.setPreferences(selectedMoods);
    actions.setTravelers(totalTravelers);

    // Require login for AI recommendations
    if (!isLoggedIn()) {
      toast.info('Login required to fetch AI recommendations.');
      navigate('/login');
      return;
    }

    // Navigate to Trip Planner (carry context in store; Trip Planner can use it)
    navigate('/trip-planner');
  };

  // Calculate total travelers (used for per-person logic when needed)
  const totalTravelers = Object.values(travelerMap).reduce((sum, n) => sum + Number(n), 0);

  return (
    <div className="home-page">
      <div id="homePage" className="page home">

        {/* Headline */}
        <motion.div 
          className="headline-container"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.3 }}
        >
          <h1 className="headline-text">Curious about your next trip? Tell us what's on your mind!</h1>
        </motion.div>

        {/* Input Cards Grid */}
        <motion.div className="hp-grid" initial={{ opacity: 0, y: 50 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.2 }}>
          {/* Budget */}
          <motion.div className="hp-card hp-card-wide" whileHover={{ scale: 1.02, y: -4 }} transition={{ duration: 0.3 }}>
            <div className="hp-card-header">
              <h2 className="hp-card-title c-green">Your Budget</h2>
              <div className="calculator-container">
                <button onClick={handleOpenCalculator} className="info-btn-calculator" aria-label="Open Trip Saver Calculator">
                  <i className="fas fa-calculator"></i>
                </button>
                <small className="budget-splitter-text">Budget Splitter</small>
              </div>
            </div>
            <p className="hp-card-desc">How much are you looking to spend?</p>
            <input type="number" value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="₹5000 - ₹10000..." className="hp-input" />
          </motion.div>

          {/* Location */}
          <motion.div className="hp-card" whileHover={{ scale: 1.02, y: -4 }} transition={{ duration: 0.3 }}>
            <h2 className="hp-card-title c-orange">Location</h2>
            <p className="hp-card-desc">Any specific place in mind?</p>
            <input type="text" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Agra, Jaipur, etc." className="hp-input" />
          </motion.div>

          {/* Trip Date */}
          <motion.div className="hp-card" whileHover={{ scale: 1.02, y: -4 }} transition={{ duration: 0.3 }}>
            <h2 className="hp-card-title c-blue">Trip Date</h2>
            <p className="hp-card-desc">When are you planning to go?</p>
            <input type="date" value={tripDate} onChange={(e) => setTripDate(e.target.value)} className="hp-input" />
          </motion.div>

          {/* Traveler Count Card */}
          <motion.div className="hp-card" whileHover={{ scale: 1.02, y: -4 }} transition={{ duration: 0.3 }}>
            <h2 className="hp-card-title c-green">Travelers</h2>
            <p className="hp-card-desc">How many of each traveler type are joining you?</p>
            <div className="traveler-selector-group">
              <select value={travelerType} onChange={(e) => handleTravelerTypeChange(e.target.value)} className="hp-input">
                <option value="" disabled>
                  Select traveler type...
                </option>
                <option value="alone">🙋 Alone</option>
                <option value="adults">👨‍👩‍👧 Adults</option>
                <option value="children">🧒 Children</option>
                <option value="seniors">👵 Seniors</option>
              </select>
              <input
                type="number"
                value={travelerCount}
                onChange={(e) => setTravelerCount(e.target.value)}
                className={`hp-input ${showTravelerInput ? '' : 'hidden'}`}
                placeholder="Enter number..."
                min="1"
              />
              <button onClick={handleAddTraveler} className={`add-traveler-btn ${showTravelerInput ? '' : 'hidden'}`} type="button">
                Add
              </button>
            </div>

            {Object.keys(travelerMap).length > 0 && (
              <div>
                <p className="selected-traveler-title">Your Trip Includes:</p>
                <ul>
                  {Object.entries(travelerMap).map(([type, count]) => (
                    <li key={type} className="traveler-item">
                      <span className="traveler-info">
                        {type.charAt(0).toUpperCase() + type.slice(1)}: <strong>{count}</strong>
                      </span>
                      <div className="traveler-buttons">
                        {type !== 'alone' && (
                          <button className="edit-btn" onClick={() => handleEditTraveler(type, count as number)}>
                            Edit
                          </button>
                        )}
                        <button className="remove-btn" onClick={() => handleRemoveTraveler(type)}>
                          Remove
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {totalTravelers > 0 && (
              <div>
                <p className="total-traveler-count">
                  Total People: <span>{totalTravelers}</span>
                </p>
              </div>
            )}
          </motion.div>

          {/* Mood */}
          <motion.div className="hp-card" whileHover={{ scale: 1.02, y: -4 }} transition={{ duration: 0.3 }}>
            <h2 className="hp-card-title c-blue">Mood</h2>
            <p className="hp-card-desc">Select the vibes you want for your trip:</p>
            <div className="mood-options">
              {[
                { value: 'relax', label: '🧘 Relaxing' },
                { value: 'adventure', label: '🧗 Adventurous' },
                { value: 'romantic', label: '💖 Romantic' },
                { value: 'cultural', label: '🏛️ Cultural' },
                { value: 'party', label: '🎉 Party' },
                { value: 'nature', label: '🌳 Nature' }
              ].map(mood => (
                <label
                  key={mood.value}
                  className={`mood-option ${selectedMoods.includes(mood.value) ? 'selected' : ''}`}
                  onClick={() => handleMoodClick(mood.value)}
                >
                  {mood.label}
                </label>
              ))}
            </div>
          </motion.div>

          {/* Mode of Transport */}
          <motion.div className="hp-card hp-card-wide" whileHover={{ scale: 1.02, y: -4 }} transition={{ duration: 0.3 }}>
            <h2 className="hp-card-title c-purple">Mode of Transport</h2>
            <p className="hp-card-desc">How do you prefer to travel?</p>
            <select value={transport} onChange={(e) => setTransport(e.target.value)} className="hp-input">
              <option value="">Select a mode...</option>
              <option value="Flight">✈️ Flight</option>
              <option value="Train">🚆 Train</option>
              <option value="Bus">🚌 Bus</option>
              <option value="Car">🚗 Car</option>
              <option value="Motorcycle">🏍️ Motorcycle</option>
              <option value="Cruise">🚢 Cruise</option>
            </select>
          </motion.div>
        </motion.div>

        <motion.div className="hp-btn-group" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.4 }}>
          <motion.button
            onClick={handleGetTrips}
            className="hp-btn hp-btn-primary"
            whileHover={{ scale: 1.05, y: -3 }}
            whileTap={{ scale: 0.97 }}
          >
            Get Trips
          </motion.button>
        </motion.div>
      </div>

      {/* Budget Calculator Modal */}
      {savingsModalOpen && (
        <BudgetCalculator
          isOpen={savingsModalOpen}
          onClose={handleCloseCalculator}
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