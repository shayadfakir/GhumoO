import React from 'react';
import { motion } from 'framer-motion';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';

interface BudgetCalculatorProps {
  isOpen: boolean;
  onClose: () => void;
  data: {
    tripPlace: string;
    monthsToSave: string;
    numberOfPersons: string;
    tripType: string;
  };
  setData: (data: BudgetCalculatorProps['data']) => void;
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
  onCalculate,
}) => {
  const handleInputChange = (field: keyof BudgetCalculatorProps['data'], value: string) => {
    setData({ ...data, [field]: value });
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="glass-card border-white/10 sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="gradient-text text-xl">Trip Budget Calculator</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 mt-2">
          <div className="space-y-2">
            <Label htmlFor="tripPlace">Destination</Label>
            <Input
              id="tripPlace"
              value={data.tripPlace}
              onChange={(e) => handleInputChange('tripPlace', e.target.value)}
              placeholder="e.g., Paris, Goa, Dubai"
              className="input-glass border-white/10"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="monthsToSave">Months to Save</Label>
            <Input
              id="monthsToSave"
              type="number"
              min={1}
              value={data.monthsToSave}
              onChange={(e) => handleInputChange('monthsToSave', e.target.value)}
              placeholder="e.g., 6"
              className="input-glass border-white/10"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="numberOfPersons">Number of Persons</Label>
            <Input
              id="numberOfPersons"
              type="number"
              min={1}
              value={data.numberOfPersons}
              onChange={(e) => handleInputChange('numberOfPersons', e.target.value)}
              placeholder="e.g., 2"
              className="input-glass border-white/10"
            />
          </div>

          <div className="space-y-2">
            <Label>Trip Type</Label>
            <Select value={data.tripType} onValueChange={(v) => handleInputChange('tripType', v)}>
              <SelectTrigger className="input-glass border-white/10">
                <SelectValue placeholder="Select trip type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="saver">💰 Budget Saver</SelectItem>
                <SelectItem value="comfortable">🏨 Comfortable</SelectItem>
                <SelectItem value="elite">🌟 Elite Luxury</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button onClick={onCalculate} className="w-full btn-travel">
            Calculate Savings
          </Button>

          {showResults && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card className="glass-card border-primary/30">
                <CardContent className="pt-4 space-y-2 text-sm">
                  <h3 className="text-base font-semibold text-primary mb-3">Your Savings Plan</h3>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Estimated Total Cost</span>
                    <span className="font-semibold text-primary">{results.estimatedCost}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Monthly Savings Needed</span>
                    <span className="font-semibold text-secondary">{results.monthlySavings}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Per Person Monthly</span>
                    <span className="font-semibold text-accent">{results.perPersonSavings}</span>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default BudgetCalculator;
