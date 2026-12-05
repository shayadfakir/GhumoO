import React from 'react';
import { useNavigate } from 'react-router-dom';

interface ChatStructuredCardProps {
  type: "none" | "destinations" | "budget" | "itinerary" | "confirmation";
  data: any;
  onSelectPrompt?: (prompt: string) => void;
}

export const ChatStructuredCard: React.FC<ChatStructuredCardProps> = ({
  type,
  data,
  onSelectPrompt,
}) => {
  const navigate = useNavigate();
  if (!data || type === "none") return null;

  // 1. Destination Recommendations Carousel
  if (type === "destinations" && Array.isArray(data)) {
    return (
      <div className="mt-3 space-y-2">
        <span className="text-[11px] font-bold text-primary uppercase tracking-wider block">
          Recommended Destinations
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {data.slice(0, 4).map((dest: any, idx: number) => (
            <div
              key={idx}
              className="p-3 rounded-xl bg-white/5 border border-white/10 hover:border-primary/40 transition-all flex flex-col justify-between"
            >
              <div>
                {dest.image && (
                  <img
                    src={dest.image}
                    alt={dest.name}
                    className="w-full h-24 rounded-lg object-cover mb-2 border border-white/10"
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = 'none';
                    }}
                  />
                )}
                <div className="flex items-center justify-between mb-1">
                  <h5 className="font-bold text-foreground text-xs">{dest.name}</h5>
                  {dest.combined_score && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-primary/20 text-primary font-bold">
                      {Math.round(dest.combined_score * 100)}% Match
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-muted-foreground line-clamp-2 mb-2">
                  {dest.description}
                </p>
                {dest.tags && (
                  <div className="flex flex-wrap gap-1 mb-2">
                    {dest.tags.slice(0, 3).map((t: string) => (
                      <span key={t} className="text-[9px] px-1.5 py-0.2 rounded bg-white/10 text-muted-foreground">
                        #{t}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-white/5 mt-1">
                <span className="text-[10px] text-emerald-400 font-semibold">
                  ₹{dest.avg_cost?.toLocaleString() || '3,500'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (onSelectPrompt) {
                      onSelectPrompt(`Plan a 4-day trip to ${dest.name}`);
                    } else {
                      navigate('/trip-planner', { state: { destination: dest.name } });
                    }
                  }}
                  className="px-2.5 py-1 rounded-lg bg-primary text-primary-foreground text-[10px] font-bold shadow-sm hover:brightness-110"
                >
                  Plan Trip
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 2. Budget Forecast Card
  if (type === "budget" && data.breakdown) {
    const total = data.predicted_total_budget || data.predicted_cost || 0;
    return (
      <div className="mt-3 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-emerald-300 uppercase tracking-wider block">
              ML Expense Forecast ({data.model_name || "GradientBoosting"})
            </span>
            <span className="text-lg font-extrabold text-emerald-400">
              ₹{total.toLocaleString()}
            </span>
          </div>
          {data.confidence_low && data.confidence_high && (
            <span className="text-[10px] text-muted-foreground text-right">
              Est. Range:<br />₹{data.confidence_low.toLocaleString()} – ₹{data.confidence_high.toLocaleString()}
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
          <div className="p-2 rounded bg-black/40 border border-white/5">
            <span className="text-muted-foreground block text-[9px]">Stay & Hotel</span>
            <strong>₹{Math.round(data.breakdown.accommodation || 0).toLocaleString()}</strong>
          </div>
          <div className="p-2 rounded bg-black/40 border border-white/5">
            <span className="text-muted-foreground block text-[9px]">Dining</span>
            <strong>₹{Math.round(data.breakdown.food || 0).toLocaleString()}</strong>
          </div>
          <div className="p-2 rounded bg-black/40 border border-white/5">
            <span className="text-muted-foreground block text-[9px]">Transit</span>
            <strong>₹{Math.round(data.breakdown.transportation || 0).toLocaleString()}</strong>
          </div>
          <div className="p-2 rounded bg-black/40 border border-white/5">
            <span className="text-muted-foreground block text-[9px]">Activities</span>
            <strong>₹{Math.round(data.breakdown.activities || 0).toLocaleString()}</strong>
          </div>
        </div>
      </div>
    );
  }

  // 3. Intelligent Itinerary Preview Card
  if (type === "itinerary" && data.days) {
    return (
      <div className="mt-3 p-4 rounded-xl bg-blue-500/10 border border-blue-500/30 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-blue-300 uppercase tracking-wider block">
              Google OR-Tools Route ({data.duration_days} Days)
            </span>
            <span className="text-sm font-bold text-foreground">
              {data.destination} • {data.total_places_visited} Stops • ~{data.total_travel_distance_km} km
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              navigate('/trip-results', {
                state: {
                  itinerary: data,
                  trip: {
                    destination: data.destination,
                    budget: data.total_budget,
                    travelers: data.travelers,
                    duration_days: data.duration_days,
                  },
                },
              });
            }}
            className="btn-travel px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 shadow-md flex items-center gap-1.5"
          >
            <i className="fas fa-map" />
            <span>Open in Editor</span>
          </button>
        </div>

        <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
          {data.days.slice(0, 4).map((d: any) => (
            <div key={d.day_number} className="text-[11px] p-2 rounded bg-black/40 border border-white/5 flex items-center justify-between">
              <div>
                <strong className="text-primary mr-1.5">Day {d.day_number}:</strong>
                <span className="text-foreground">
                  {d.attractions?.map((a: any) => a.name).join(" → ") || "Leisure exploration"}
                </span>
              </div>
              <span className="text-muted-foreground text-[10px] ml-2 shrink-0">
                ~{d.total_travel_km || 0} km
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 4. Confirmation Card
  if (type === "confirmation") {
    return (
      <div className="mt-2 p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-300 flex items-center gap-2">
        <i className="fas fa-circle-check text-base text-emerald-400 shrink-0" />
        <span>Action completed successfully!</span>
      </div>
    );
  }

  return null;
};
