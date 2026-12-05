import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { getDestinationGuide, type DestinationTravelGuide } from '@/lib/api';

interface EndToEndTravelGuideProps {
  destination: string;
  sourceCity?: string;
  defaultTab?: 'transit' | 'calendar' | 'history' | 'local' | 'media';
  compact?: boolean;
}

export const EndToEndTravelGuide: React.FC<EndToEndTravelGuideProps> = ({
  destination,
  sourceCity = 'Delhi',
  defaultTab = 'transit',
  compact = false,
}) => {
  const [guide, setGuide] = useState<DestinationTravelGuide | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'transit' | 'calendar' | 'history' | 'local' | 'media'>(defaultTab);
  const [selectedSource, setSelectedSource] = useState(sourceCity);

  useEffect(() => {
    setSelectedSource(sourceCity);
  }, [sourceCity]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    getDestinationGuide({ destination, source: selectedSource })
      .then((data) => {
        if (active) setGuide(data);
      })
      .catch((err) => {
        if (active) setError(err?.message || 'Could not load travel intelligence');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [destination, selectedSource]);

  const tabs = [
    { id: 'transit' as const, label: 'Source → Dest Transit', icon: 'fas fa-plane-departure' },
    { id: 'calendar' as const, label: 'All-Year Calendar', icon: 'fas fa-calendar-days' },
    { id: 'history' as const, label: 'History & Dynasty', icon: 'fas fa-landmark' },
    { id: 'local' as const, label: 'Local Insider & Food', icon: 'fas fa-utensils' },
    { id: 'media' as const, label: 'Documentaries & YT', icon: 'fab fa-youtube' },
  ];

  const sourceOptions = [
    'Delhi', 'Mumbai', 'Bengaluru', 'Kolkata', 'Chennai', 'Hyderabad',
    'Pune', 'Ahmedabad', 'Jaipur', 'Chandigarh', 'Kochi', 'Lucknow', 'Guwahati'
  ];

  if (loading) {
    return (
      <div className="glass-card p-8 rounded-2xl border border-white/10 text-center space-y-3">
        <i className="fas fa-compass fa-spin text-3xl text-emerald-400" />
        <p className="text-sm text-muted-foreground">
          Compiling Source-to-Destination Playbook, Historical Timeline & Video Guides for {destination}...
        </p>
      </div>
    );
  }

  if (error || !guide) {
    return (
      <div className="glass-card p-6 rounded-2xl border border-rose-500/30 bg-rose-950/20 text-center">
        <p className="text-sm text-rose-300">{error || 'Guide unavailable'}</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header Control Bar with Source Selector */}
      <div className="glass-card p-4 sm:p-5 rounded-2xl border border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          {!compact && guide.placeOverview.image && (
            <img
              src={guide.placeOverview.image}
              alt={guide.placeOverview.name}
              className="w-14 h-14 rounded-xl object-cover border border-white/15 shrink-0"
              onError={(e) => {
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
          )}
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                Complete End-to-End Playbook
              </span>
              <span className="text-xs text-muted-foreground">
                {guide.query.region} • {guide.sourceToDestination.aerialDistanceKm.toLocaleString('en-IN')} km away
              </span>
            </div>
            <h3 className="text-lg md:text-xl font-black text-white mt-0.5">
              {selectedSource} → {guide.placeOverview.name}
            </h3>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs text-muted-foreground font-semibold whitespace-nowrap">
            Starting Hub:
          </label>
          <select
            value={selectedSource}
            onChange={(e) => setSelectedSource(e.target.value)}
            className="bg-black/50 border border-white/15 rounded-xl px-3 py-2 text-xs font-semibold text-white focus:outline-none focus:border-emerald-500"
          >
            {sourceOptions.map((c) => (
              <option key={c} value={c} className="bg-slate-900 text-white">
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Sub-Tabs Navigation */}
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap border transition-all flex items-center gap-2 ${
                active
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white border-emerald-400/50 shadow-lg shadow-emerald-500/20'
                  : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <i className={`${tab.icon} text-xs`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: SOURCE -> DESTINATION TRANSIT */}
      {activeTab === 'transit' && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {guide.sourceToDestination.modes.map((m) => (
              <div
                key={m.mode}
                className={`p-5 rounded-2xl border backdrop-blur-xl flex flex-col justify-between ${
                  m.recommended
                    ? 'bg-emerald-500/10 border-emerald-500/40 shadow-lg shadow-emerald-500/10'
                    : 'bg-white/5 border-white/10'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="flex items-center gap-2 font-black text-white text-sm">
                      <i className={`${m.icon} text-emerald-400`} />
                      By {m.mode}
                    </span>
                    {m.recommended && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500 text-black uppercase">
                        Recommended
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-semibold text-slate-200 mb-2">{m.title}</p>
                  <div className="space-y-1.5 text-xs text-muted-foreground mb-3">
                    <div className="flex justify-between">
                      <span>Est. Time:</span>
                      <strong className="text-white">{m.duration}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Typical Fare:</span>
                      <strong className="text-emerald-400">{m.estimatedFareInr}</strong>
                    </div>
                  </div>
                </div>
                <div className="pt-3 border-t border-white/10 text-[11px] text-slate-300 leading-relaxed">
                  <strong className="text-white block mb-0.5">Arrival & Last-Mile Transfer:</strong>
                  {m.arrivalStep}
                </div>
              </div>
            ))}
          </div>

          {/* Door-to-Door Checklist */}
          <div className="glass-card p-5 rounded-2xl border border-white/10">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-3 flex items-center gap-2">
              <i className="fas fa-route text-sky-400" />
              End-to-End Doorstep Execution Checklist ({guide.sourceToDestination.estimatedRoadKm} km Corridor)
            </h4>
            <ul className="space-y-2 text-xs text-slate-300">
              {guide.sourceToDestination.doorToDoorChecklist.map((step, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 font-bold text-[10px] flex items-center justify-center shrink-0">
                    {i + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ul>
          </div>
        </motion.div>
      )}

      {/* TAB 2: ALL-YEAR 12-MONTH CALENDAR */}
      {activeTab === 'calendar' && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
          <div className="glass-card p-5 rounded-2xl border border-white/10 flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider">All-Year Climate & Multi-Season Planner</span>
              <h4 className="text-base font-bold text-white mt-0.5">
                Prime Window: {guide.allYearCalendar.bestWindow} ({guide.allYearCalendar.tempMinMaxC})
              </h4>
              <p className="text-xs text-muted-foreground mt-0.5">
                Climate: {guide.allYearCalendar.climateType} • Avg Rainfall: {guide.allYearCalendar.annualRainfallMm} mm/yr • Monsoon Risk: {guide.allYearCalendar.monsoonRisk}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {guide.allYearCalendar.months.map((m) => (
              <div
                key={m.monthNumber}
                className={`p-3.5 rounded-xl border text-xs flex flex-col justify-between ${
                  m.status === 'Peak Season'
                    ? 'bg-emerald-500/10 border-emerald-500/35'
                    : m.status === 'Pleasant Shoulder'
                    ? 'bg-sky-500/10 border-sky-500/30'
                    : m.status === 'Extreme Winter'
                    ? 'bg-indigo-500/10 border-indigo-500/30'
                    : 'bg-amber-500/10 border-amber-500/25'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <strong className="text-white text-sm">{m.month}</strong>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-black/40 text-slate-200">
                      {m.tempRange}
                    </span>
                  </div>
                  <span
                    className={`inline-block text-[10px] font-bold mb-1.5 ${
                      m.status === 'Peak Season'
                        ? 'text-emerald-400'
                        : m.status === 'Pleasant Shoulder'
                        ? 'text-sky-400'
                        : 'text-amber-300'
                    }`}
                  >
                    {m.status} • {m.priceIndex}
                  </span>
                  <p className="text-[11px] text-slate-300 leading-snug">{m.highlight}</p>
                </div>
                <div className="mt-2 pt-1.5 border-t border-white/10 text-[10px] text-muted-foreground">
                  Crowd: <span className="text-slate-200 font-semibold">{m.crowd}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="glass-card p-5 rounded-2xl border border-white/10">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-3 flex items-center gap-2">
                <i className="fas fa-masks-theater text-amber-400" />
                Major Annual Festivals & Cultural Calendar
              </h4>
              <div className="space-y-2.5">
                {guide.allYearCalendar.festivals.map((f, i) => (
                  <div key={i} className="p-2.5 rounded-xl bg-white/5 border border-white/5 text-xs">
                    <div className="font-bold text-amber-300">{f.month} — {f.name}</div>
                    <p className="text-muted-foreground mt-0.5">{f.significance}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="glass-card p-5 rounded-2xl border border-white/10">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-3 flex items-center gap-2">
                <i className="fas fa-suitcase-rolling text-emerald-400" />
                Essential Year-Round Packing Checklist
              </h4>
              <ul className="space-y-2 text-xs text-slate-300">
                {guide.allYearCalendar.packingChecklist.map((item, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <i className="fas fa-check-circle text-emerald-400 mt-0.5 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </motion.div>
      )}

      {/* TAB 3: HISTORY & HERITAGE */}
      {activeTab === 'history' && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
          <div className="glass-card p-5 rounded-2xl border border-white/10 space-y-4">
            <div className="flex flex-wrap gap-2">
              <span className="text-xs px-3 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 font-semibold">
                Era: {guide.historyAndHeritage.era}
              </span>
              <span className="text-xs px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-semibold">
                {guide.historyAndHeritage.architecturalStyle}
              </span>
            </div>

            <div className="p-4 rounded-xl bg-black/30 border border-white/5 text-xs sm:text-sm text-slate-200 leading-relaxed">
              <div className="font-bold text-white mb-1 flex items-center justify-between">
                <span>Historical Encyclopedia & Origin Story</span>
                {guide.placeOverview.wikipediaUrl && (
                  <a
                    href={guide.placeOverview.wikipediaUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-sky-400 hover:underline font-semibold"
                  >
                    Read Full Wikipedia Article <i className="fas fa-external-link-alt ml-1 text-[10px]" />
                  </a>
                )}
              </div>
              <p className="mb-2">{guide.historyAndHeritage.wikiExtract}</p>
              <p className="text-muted-foreground">{guide.historyAndHeritage.story}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-2 text-xs">
                <h5 className="font-bold text-white uppercase tracking-wider">Ruling Dynasties & Builders</h5>
                <div className="flex flex-wrap gap-1.5">
                  {guide.historyAndHeritage.dynasties.map((d) => (
                    <span key={d} className="px-2.5 py-1 rounded-lg bg-white/10 text-slate-200 font-medium">
                      {d}
                    </span>
                  ))}
                </div>
                <div className="pt-2 text-muted-foreground">
                  <strong className="text-amber-300 block">UNESCO / Heritage Recognition:</strong>
                  {guide.historyAndHeritage.unescoStatus}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-2.5 text-xs">
                <h5 className="font-bold text-white uppercase tracking-wider">Historical Timeline</h5>
                {guide.historyAndHeritage.timeline.map((t, i) => (
                  <div key={i} className="flex items-start gap-2.5">
                    <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold whitespace-nowrap text-[10px]">
                      {t.period}
                    </span>
                    <span className="text-slate-300">{t.milestone}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* TAB 4: LOCAL INSIDER GUIDE & FOOD */}
      {activeTab === 'local' && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {guide.localInsiderGuide.mustTryFoods.map((food, i) => (
              <div key={i} className="glass-card p-4 rounded-2xl border border-white/10">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300">
                  {food.type}
                </span>
                <h5 className="text-sm font-bold text-white mt-2">{food.dish}</h5>
                <p className="text-xs text-muted-foreground mt-1">
                  <i className="fas fa-location-dot text-emerald-400 mr-1" />
                  Where: <span className="text-slate-200">{food.whereToTry}</span>
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="glass-card p-5 rounded-2xl border border-white/10 space-y-3">
              <div>
                <h5 className="font-bold text-white uppercase tracking-wider mb-1 flex items-center gap-2">
                  <i className="fas fa-taxi text-sky-400" />
                  Local Commute & Verified Fare Benchmarks
                </h5>
                <p className="text-slate-300 leading-relaxed">{guide.localInsiderGuide.localTransitRates}</p>
              </div>
              <div>
                <h5 className="font-bold text-white uppercase tracking-wider mb-1 flex items-center gap-2">
                  <i className="fas fa-id-card text-amber-400" />
                  Permits & Official Monument Tickets
                </h5>
                <p className="text-slate-300 leading-relaxed">{guide.localInsiderGuide.permitsAndTickets}</p>
              </div>
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-200 font-semibold">
                <i className="fas fa-phone-volume mr-1.5" />
                {guide.localInsiderGuide.emergencyHelpline}
              </div>
            </div>

            <div className="glass-card p-5 rounded-2xl border border-white/10 space-y-4">
              <div>
                <h5 className="font-bold text-white uppercase tracking-wider mb-2 flex items-center gap-2">
                  <i className="fas fa-shield-halved text-emerald-400" />
                  Scam Prevention & Cultural Etiquette
                </h5>
                <ul className="space-y-1.5 text-slate-300">
                  {guide.localInsiderGuide.scamPreventionAndEtiquette.map((tip, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <i className="fas fa-circle-info text-emerald-400 mt-0.5 shrink-0" />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h5 className="font-bold text-white uppercase tracking-wider mb-2 flex items-center gap-2">
                  <i className="fas fa-gem text-purple-400" />
                  Offbeat Hidden Gems Nearby
                </h5>
                <div className="flex flex-wrap gap-1.5">
                  {guide.localInsiderGuide.hiddenGems.map((gem) => (
                    <span key={gem} className="px-2.5 py-1 rounded-lg bg-purple-500/15 border border-purple-500/30 text-purple-200 font-medium">
                      {gem}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* TAB 5: DOCUMENTARIES, CINEMA & YOUTUBE VIDEO GUIDES */}
      {activeTab === 'media' && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
          {/* Curated YouTube Video Guides */}
          <div>
            <h4 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
              <i className="fab fa-youtube text-red-500 text-base" />
              Latest YouTube Travel Guides, 4K Walks & Vlogs
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {guide.documentariesAndVideos.youtubeGuides.map((vid, idx) => (
                <a
                  key={idx}
                  href={vid.url}
                  target="_blank"
                  rel="noreferrer"
                  className="p-4 rounded-2xl bg-white/5 hover:bg-red-500/10 border border-white/10 hover:border-red-500/40 transition-all group flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-500/20 text-red-300">
                        {vid.category}
                      </span>
                      <span className="text-[10px] text-muted-foreground font-mono">
                        {vid.durationTag}
                      </span>
                    </div>
                    <h5 className="text-xs font-bold text-white group-hover:text-red-300 transition-colors mb-1.5">
                      {vid.title}
                    </h5>
                    <p className="text-[11px] text-muted-foreground">{vid.channelHint}</p>
                  </div>
                  <div className="mt-3 pt-2 border-t border-white/10 flex items-center justify-between text-[11px] font-bold text-red-400">
                    <span>Watch Latest on YouTube</span>
                    <i className="fas fa-play-circle text-sm group-hover:translate-x-1 transition-transform" />
                  </div>
                </a>
              ))}
            </div>
          </div>

          {/* Documentaries & Cinema / Books */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="glass-card p-5 rounded-2xl border border-white/10 space-y-3">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <i className="fas fa-film text-amber-400" />
                Verified Historical & Nature Documentaries
              </h4>
              {guide.documentariesAndVideos.documentaries.map((doc, idx) => (
                <a
                  key={idx}
                  href={doc.watchSearchUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="block p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <strong className="text-xs text-white">{doc.title}</strong>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-semibold">
                      {doc.network}
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-1">{doc.focus}</p>
                </a>
              ))}
            </div>

            <div className="glass-card p-5 rounded-2xl border border-white/10 space-y-3">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <i className="fas fa-book-open text-emerald-400" />
                Books & Cinema Reference Library
              </h4>
              {guide.documentariesAndVideos.cinemaAndBooks.map((item, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-white/5 border border-white/10 text-xs">
                  <div className="flex items-center justify-between">
                    <strong className="text-white">{item.title}</strong>
                    <span className="text-[11px] text-emerald-400 font-semibold">{item.creator}</span>
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-1">{item.note}</p>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
};

export default EndToEndTravelGuide;
