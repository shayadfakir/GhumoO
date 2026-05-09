import React from 'react';
import { motion } from 'framer-motion';

interface BudgetCalculatorProps {
  isOpen: boolean;
  onClose: () => void;
  data: {
    tripPlace: string;
    monthsToSave: string;
    numberOfPersons: string;
    tripType: string;
  };
  setData: (data: any) => void;
  results: {
    estimatedCost: string;
    monthlySavings: string;
    perPersonSavings: string;
  };
  showResults: boolean;
  onCalculate: () => void;
}

const BudgetCalculator: React.FC<BudgetCalculatorProps> = ({
  isOpen,
  onClose,
  data,
  setData,
  results,
  showResults,
  onCalculate
}) => {
  if (!isOpen) return null;

  const handleInputChange = (field: string, value: string) => {
    setData({ ...data, [field]: value });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-gray-800 rounded-2xl p-6 w-full max-w-md max-h-96 overflow-y-auto"
      >
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-white">Trip Budget Calculator</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white text-2xl leading-none"
          >
            ×
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Destination
            </label>
            <input
              type="text"
              value={data.tripPlace}
              onChange={(e) => handleInputChange('tripPlace', e.target.value)}
              placeholder="e.g., Paris, Goa, Dubai"
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-green-400"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Months to Save
            </label>
            <input
              type="number"
              value={data.monthsToSave}
              onChange={(e) => handleInputChange('monthsToSave', e.target.value)}
              placeholder="e.g., 6"
              min="1"
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-green-400"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Number of Persons
            </label>
            <input
              type="number"
              value={data.numberOfPersons}
              onChange={(e) => handleInputChange('numberOfPersons', e.target.value)}
              placeholder="e.g., 2"
              min="1"
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-green-400"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Trip Type
            </label>
            <select
              value={data.tripType}
              onChange={(e) => handleInputChange('tripType', e.target.value)}
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-green-400"
            >
              <option value="saver">💰 Budget Saver</option>
              <option value="comfortable">🏨 Comfortable</option>
              <option value="elite">🌟 Elite Luxury</option>
            </select>
          </div>

          <button
            onClick={onCalculate}
            className="w-full bg-gradient-to-r from-green-400 to-blue-400 text-white py-2 px-4 rounded-lg font-semibold hover:from-green-500 hover:to-blue-500 transition-all duration-200"
          >
            Calculate Savings
          </button>

          {showResults && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-4 p-4 bg-gray-700 rounded-lg border border-green-400"
            >
              <h3 className="text-lg font-semibold text-green-400 mb-2">Your Savings Plan</h3>
              <div className="space-y-2 text-sm text-gray-200">
                <div className="flex justify-between">
                  <span>Estimated Total Cost:</span>
                  <span className="font-semibold text-green-400">{results.estimatedCost}</span>
                </div>
                <div className="flex justify-between">
                  <span>Monthly Savings Needed:</span>
                  <span className="font-semibold text-blue-400">{results.monthlySavings}</span>
                </div>
                <div className="flex justify-between">
                  <span>Per Person Monthly:</span>
                  <span className="font-semibold text-purple-400">{results.perPersonSavings}</span>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};

export default BudgetCalculator;