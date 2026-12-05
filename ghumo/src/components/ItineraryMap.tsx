import React, { useEffect, useMemo, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import type { FullItineraryStop } from '@/lib/api';
import 'leaflet/dist/leaflet.css';

// Fix Leaflet default icon path issues in Vite
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Custom SVG sequence pin for attraction stops
const createSequenceIcon = (sequence: number, isSelected = false) => {
  return L.divIcon({
    className: 'custom-itinerary-marker',
    html: `
      <div style="
        background: ${isSelected ? '#3b82f6' : '#10b981'};
        color: white;
        width: 32px;
        height: 32px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: 800;
        font-size: 13px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.5), 0 0 0 3px rgba(255,255,255,0.9);
        border: 2px solid #ffffff;
        cursor: pointer;
        transition: transform 0.2s ease;
      ">
        ${sequence}
      </div>
    `,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -18],
  });
};

function MapViewUpdater({
  stops,
  selectedStop,
}: {
  stops: FullItineraryStop[];
  selectedStop?: FullItineraryStop | null;
}) {
  const map = useMap();
  const prevId = useRef<string | number | null>(null);

  useEffect(() => {
    if (selectedStop && selectedStop.lat && selectedStop.lng) {
      map.flyTo([selectedStop.lat, selectedStop.lng], 14, { duration: 1.0 });
      prevId.current = selectedStop.place_id || selectedStop.name;
    } else if (stops.length > 0) {
      const validStops = stops.filter((s) => s.lat && s.lng);
      if (validStops.length > 0) {
        const bounds = L.latLngBounds(validStops.map((s) => [s.lat, s.lng]));
        map.fitBounds(bounds, { padding: [50, 50], maxZoom: 13 });
      }
    }
  }, [stops, selectedStop, map]);

  return null;
}

export interface ItineraryMapProps {
  stops: FullItineraryStop[];
  selectedStop?: FullItineraryStop | null;
  onSelectStop?: (stop: FullItineraryStop) => void;
  className?: string;
  dayNumber?: number;
}

const ItineraryMap: React.FC<ItineraryMapProps> = ({
  stops,
  selectedStop,
  onSelectStop,
  className = '',
  dayNumber = 1,
}) => {
  const validStops = useMemo(() => stops.filter((s) => s.lat && s.lng), [stops]);

  const center = useMemo(() => {
    if (selectedStop && selectedStop.lat && selectedStop.lng) {
      return [selectedStop.lat, selectedStop.lng] as [number, number];
    }
    if (validStops.length > 0) {
      return [validStops[0].lat, validStops[0].lng] as [number, number];
    }
    return [26.9124, 75.7873] as [number, number]; // Default Jaipur
  }, [selectedStop, validStops]);

  const polylineCoords = useMemo(
    () => validStops.map((s) => [s.lat, s.lng] as [number, number]),
    [validStops]
  );

  return (
    <div className={`relative overflow-hidden rounded-2xl border border-white/10 shadow-2xl glass-card ${className}`}>
      {/* Route Info Pill Overlay */}
      <div className="absolute top-4 left-4 z-[400] bg-background/80 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-white/10 text-xs font-semibold text-foreground flex items-center gap-2 shadow-lg">
        <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
        <span>Day {dayNumber} Tour: {validStops.length} Stops</span>
      </div>

      <MapContainer
        center={center}
        zoom={11}
        scrollWheelZoom
        className="h-[380px] md:h-[480px] w-full z-0"
        style={{ background: '#0f172a' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://carto.com/">CARTO</a> &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        />

        {/* Route Polyline connecting attraction stops */}
        {polylineCoords.length > 1 && (
          <Polyline
            positions={polylineCoords}
            pathOptions={{
              color: '#3b82f6',
              weight: 4,
              dashArray: '8, 8',
              opacity: 0.85,
            }}
          />
        )}

        {/* Numbered Attraction Markers */}
        {validStops.map((stop, index) => {
          const isSelected = selectedStop?.name === stop.name;
          return (
            <Marker
              key={`${stop.name}-${index}`}
              position={[stop.lat, stop.lng]}
              icon={createSequenceIcon(index + 1, isSelected)}
              eventHandlers={{
                click: () => onSelectStop && onSelectStop(stop),
              }}
            >
              <Popup className="itinerary-map-popup">
                <div className="p-1 max-w-[220px]">
                  {stop.image && (
                    <img
                      src={stop.image}
                      alt={stop.name}
                      className="w-full h-24 object-cover rounded-lg mb-2"
                    />
                  )}
                  <div className="font-bold text-sm text-foreground mb-0.5">
                    #{index + 1} {stop.name}
                  </div>
                  <div className="text-[11px] text-primary font-semibold mb-1">
                    {stop.slot} • {stop.time_slot}
                  </div>
                  <p className="text-[11px] text-muted-foreground line-clamp-2 mb-1.5">
                    {stop.description}
                  </p>
                  <div className="flex items-center justify-between text-[10px] text-muted-foreground border-t border-white/10 pt-1">
                    <span>Stay: ~{stop.visit_duration_hours}h</span>
                    {stop.distance_from_prev_km > 0 && (
                      <span>Transit: {stop.distance_from_prev_km}km</span>
                    )}
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}

        <MapViewUpdater stops={validStops} selectedStop={selectedStop} />
      </MapContainer>
    </div>
  );
};

export default ItineraryMap;
