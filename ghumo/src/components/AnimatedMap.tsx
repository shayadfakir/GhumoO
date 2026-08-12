import React, { useEffect, useMemo, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { motion } from 'framer-motion';
import type { CatalogPlace } from '@/lib/api';
import { placeCoordinates, placeImage, formatBudget, placeCost } from '@/lib/place-utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import 'leaflet/dist/leaflet.css';

const pulseIcon = (active: boolean) =>
  L.divIcon({
    className: '',
    html: `<div class="map-marker ${active ? 'map-marker-active' : ''}"><span class="map-marker-pulse"></span><span class="map-marker-dot"></span></div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
    popupAnchor: [0, -14],
  });

function FlyToSelected({
  place,
  places,
}: {
  place: CatalogPlace | null;
  places: CatalogPlace[];
}) {
  const map = useMap();
  const prevId = useRef<number | null>(null);

  useEffect(() => {
    if (place && place.id !== prevId.current) {
      const { lat, lng } = placeCoordinates(place);
      map.flyTo([lat, lng], 8, { duration: 1.2 });
      prevId.current = place.id;
    } else if (!place && places.length > 0) {
      const bounds = L.latLngBounds(
        places.map((p) => {
          const c = placeCoordinates(p);
          return [c.lat, c.lng] as [number, number];
        })
      );
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 6 });
    }
  }, [place, places, map]);

  return null;
}

export interface AnimatedMapProps {
  places: CatalogPlace[];
  selectedPlace?: CatalogPlace | null;
  onSelectPlace?: (place: CatalogPlace) => void;
  className?: string;
}

const AnimatedMap: React.FC<AnimatedMapProps> = ({
  places,
  selectedPlace = null,
  onSelectPlace,
  className = '',
}) => {
  const mappable = useMemo(
    () => places.filter((p) => placeCoordinates(p)),
    [places]
  );

  const center = useMemo(() => {
    if (selectedPlace) return placeCoordinates(selectedPlace);
    if (mappable.length === 0) return { lat: 22.5937, lng: 78.9629 };
    const first = placeCoordinates(mappable[0]);
    return first;
  }, [selectedPlace, mappable]);

  if (mappable.length === 0) {
    return (
      <div className={`glass-card flex items-center justify-center h-[420px] ${className}`}>
        <p className="text-muted-foreground text-sm">No places to show on the map.</p>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.4 }}
      className={`glass-card overflow-hidden rounded-xl border border-white/10 ${className}`}
    >
      <MapContainer
        center={[center.lat, center.lng]}
        zoom={5}
        scrollWheelZoom
        className="h-[420px] md:h-[520px] w-full z-0 leaflet-dark-map"
      >
        <TileLayer
          attribution='&copy; <a href="https://carto.com/">CARTO</a>'
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        />
        <FlyToSelected place={selectedPlace} places={mappable} />
        {mappable.map((place) => {
          const { lat, lng } = placeCoordinates(place);
          const isActive = selectedPlace?.id === place.id;
          return (
            <Marker
              key={place.id}
              position={[lat, lng]}
              icon={pulseIcon(isActive)}
              eventHandlers={{
                click: () => onSelectPlace?.(place),
              }}
            >
              <Popup className="place-popup">
                <div className="w-56 space-y-2 p-1">
                  <img
                    src={placeImage(place)}
                    alt={place.name}
                    className="w-full h-24 object-cover rounded-md"
                  />
                  <h3 className="font-semibold text-sm text-foreground">{place.name}</h3>
                  {place.region && (
                    <p className="text-xs text-muted-foreground">{place.region}</p>
                  )}
                  <p className="text-xs font-medium text-primary">
                    {formatBudget(placeCost(place))}
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {(place.tags || []).slice(0, 3).map((tag) => (
                      <Badge key={tag} variant="secondary" className="text-[10px] capitalize">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                  <Button asChild size="sm" className="w-full btn-travel h-8 text-xs">
                    <Link
                      to="/trip-planner"
                      state={{ destination: place.destination || place.name }}
                    >
                      Plan Trip
                    </Link>
                  </Button>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </motion.div>
  );
};

export default AnimatedMap;
