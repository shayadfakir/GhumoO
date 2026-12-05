import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getCatalog, getSourceHubs } from '@/lib/api';
import { EndToEndTravelGuide } from '@/components/EndToEndTravelGuide';

const TravelGuidePage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialDest = searchParams.get('dest') || 'Jaipur Pink City';
  const initialSource = searchParams.get('from') || 'Delhi';

  const [selectedDest, setSelectedDest] = useState(initialDest);
  const [selectedSource, setSelectedSource] = useState(initialSource);
  const [searchInput, setSearchInput] = useState('');

  const { data: catalog = [] } = useQuery({
    queryKey: ['catalog'],
    queryFn: getCatalog,
    staleTime: 5 * 60 * 1000,
  });

  const { data: hubs = [] } = useQuery({
    queryKey: ['source-hubs'],
    queryFn: getSourceHubs,
    staleTime: 60 * 60 * 1000,
  });

  useEffect(() => {
    const destParam = searchParams.get('dest');
    const fromParam = searchParams.get('from');
    if (destParam) setSelectedDest(destParam);
    if (fromParam) setSelectedSource(fromParam);
  }, [searchParams]);

  const handleSelectPair = (dest: string, src: string) => {
    setSelectedDest(dest);
    setSelectedSource(src);
    setSearchParams({ dest, from: src });
  };

  const quickDestinations = [
    'Jaipur Pink City',
    'Leh Ladakh',
    'Varanasi Ghats',
    'Havelock Island Andaman',
    'Munnar Tea Hills',
    'Hampi Heritage Ruins',
    'Manali Adventure Hub',
    'Goa Coastal',
    'Shillong & Cherrapunji',
    'Golden Temple Amritsar',
  ];

  return (
    <div className="min-h-screen pt-24 pb-16 px-4">
      <div className="container mx-auto max-w-7xl space-y-8">
        {/* Hero Header */}
        <div className="glass-card p-6 sm:p-8 rounded-3xl border border-white/10 bg-gradient-to-br from-emerald-950/30 via-background to-sky-950/20 relative overflow-hidden">
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-bold uppercase tracking-wider mb-3">
                <i className="fas fa-book-atlas" />
                End-to-End Source → Destination Playbook
              </span>
              <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight mb-2">
                Complete India Travel <span className="text-emerald-400">Intelligence & Video Guide</span>
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                Every route from your doorstep to India's most iconic landmarks: Air/Rail/Highway fares, 12-month climate & festival calendar, historical dynasties, street food insiders, documentaries & curated YouTube guides.
              </p>
            </div>

            {/* Source & Destination Selector Box */}
            <div className="p-4 rounded-2xl bg-black/50 border border-white/10 space-y-3 lg:w-96 shrink-0">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                    Starting City (Source)
                  </label>
                  <select
                    value={selectedSource}
                    onChange={(e) => handleSelectPair(selectedDest, e.target.value)}
                    className="input-glass w-full text-xs py-2"
                  >
                    {(hubs.length > 0
                      ? hubs.map((h) => h.city)
                      : ['Delhi', 'Mumbai', 'Bengaluru', 'Kolkata', 'Chennai', 'Hyderabad', 'Pune', 'Jaipur', 'Chandigarh']
                    ).map((city) => (
                      <option key={city} value={city} className="bg-slate-900 text-white">
                        {city}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                    Destination (103+ Places)
                  </label>
                  <select
                    value={selectedDest}
                    onChange={(e) => handleSelectPair(e.target.value, selectedSource)}
                    className="input-glass w-full text-xs py-2"
                  >
                    {catalog.length > 0 ? (
                      catalog.map((p) => (
                        <option key={p.id} value={p.name} className="bg-slate-900 text-white">
                          {p.name} ({p.region})
                        </option>
                      ))
                    ) : (
                      quickDestinations.map((d) => (
                        <option key={d} value={d} className="bg-slate-900 text-white">
                          {d}
                        </option>
                      ))
                    )}
                  </select>
                </div>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && searchInput.trim()) {
                      handleSelectPair(searchInput.trim(), selectedSource);
                    }
                  }}
                  placeholder="Type any city or monument..."
                  className="input-glass flex-1 text-xs py-1.5"
                />
                <button
                  type="button"
                  onClick={() => searchInput.trim() && handleSelectPair(searchInput.trim(), selectedSource)}
                  className="btn-travel px-3 py-1.5 rounded-xl text-xs font-bold"
                >
                  Explore
                </button>
              </div>
            </div>
          </div>

          {/* Quick Jump Pills */}
          <div className="mt-5 pt-4 border-t border-white/10 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold text-muted-foreground">Popular Guides:</span>
            {quickDestinations.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => handleSelectPair(d, selectedSource)}
                className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition-all ${
                  selectedDest.toLowerCase().includes(d.split(' ')[0].toLowerCase())
                    ? 'bg-emerald-500 text-black border-emerald-400'
                    : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
                }`}
              >
                {d}
              </button>
            ))}
            <Link
              to="/trip-planner"
              state={{ destination: selectedDest, startingLocation: selectedSource }}
              className="ml-auto text-xs font-bold text-emerald-400 hover:underline flex items-center gap-1"
            >
              <span>Build Full AI Itinerary for {selectedDest.split(' ')[0]}</span>
              <i className="fas fa-arrow-right text-[10px]" />
            </Link>
          </div>
        </div>

        {/* Interactive End-to-End Guide Studio */}
        <EndToEndTravelGuide destination={selectedDest} sourceCity={selectedSource} />
      </div>
    </div>
  );
};

export default TravelGuidePage;
