import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import type { CatalogPlace } from '@/lib/api';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatBudget, placeCost, placeImage, popularityRating } from '@/lib/place-utils';

interface PlaceDetailSheetProps {
  place: CatalogPlace | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const PlaceDetailSheet: React.FC<PlaceDetailSheetProps> = ({ place, open, onOpenChange }) => {
  if (!place) return null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="glass-card border-white/10 w-full sm:max-w-md overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="gradient-text text-xl pr-8">{place.name}</SheetTitle>
          <SheetDescription>{place.region || 'India'}</SheetDescription>
        </SheetHeader>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-4 space-y-4"
        >
          <div className="relative h-48 rounded-xl overflow-hidden">
            <img
              src={placeImage(place)}
              alt={place.name}
              className="w-full h-full object-cover"
            />
            <div className="absolute top-3 right-3 bg-black/50 backdrop-blur-sm px-2 py-1 rounded-full text-xs text-white">
              <i className="fas fa-star text-yellow-400 mr-1" />
              {popularityRating(place.popularity)}
            </div>
          </div>

          <p className="text-sm text-muted-foreground leading-relaxed">
            {place.description || 'Explore this destination across India.'}
          </p>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="glass-card p-3 rounded-lg">
              <p className="text-muted-foreground text-xs mb-1">Budget</p>
              <p className="font-semibold text-primary">{formatBudget(placeCost(place))}</p>
            </div>
            <div className="glass-card p-3 rounded-lg">
              <p className="text-muted-foreground text-xs mb-1">Duration</p>
              <p className="font-semibold">
                {Math.max(1, place.durationDays || 1)} day
                {(place.durationDays || 1) !== 1 ? 's' : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {(place.tags || []).map((tag) => (
              <Badge key={tag} variant="secondary" className="capitalize">
                {tag}
              </Badge>
            ))}
          </div>

          <Button asChild className="w-full btn-travel">
            <Link
              to="/trip-planner"
              state={{ destination: place.destination || place.name }}
              onClick={() => onOpenChange(false)}
            >
              Plan a Trip Here
            </Link>
          </Button>
        </motion.div>
      </SheetContent>
    </Sheet>
  );
};

export default PlaceDetailSheet;
