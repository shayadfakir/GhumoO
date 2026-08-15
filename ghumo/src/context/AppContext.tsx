import React, { createContext, useCallback, useContext, useEffect, useReducer, ReactNode } from 'react';
import {
  createTrip,
  deleteTripApi,
  getPreferences,
  isLoggedIn,
  listTrips,
  savePreferences,
  updateTripApi,
  clearToken,
  type TripRecord,
} from '@/lib/api';

// Types
export interface User {
  name: string;
  email: string;
  avatar: string;
  type: string;
  banner?: string;
}

export interface Trip {
  id: string;
  destination: string;
  startDate: string;
  endDate: string;
  travelers: number;
  budget: number;
  preferences: string[];
  status: 'planned' | 'booked' | 'completed' | 'cancelled';
  createdAt: string;
  image?: string;
}

export interface AppState {
  user: User;
  trips: Trip[];
  tripsLoading: boolean;
  historyTags: string[];
  hotelStyle: string | null;
  travelers: number;
  budget: {
    total: number;
    accommodation: number;
    transportation: number;
    food: number;
    activities: number;
  };
  preferences: string[];
  isLoading: boolean;
}

const DEFAULT_USER: User = {
  name: 'Travel Explorer',
  email: 'explorer@travel.com',
  avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face',
  type: 'Premium Traveler',
  banner: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1200&h=300&fit=crop',
};

function toTrip(record: TripRecord): Trip {
  return {
    id: record.id,
    destination: record.destination,
    startDate: record.startDate,
    endDate: record.endDate,
    travelers: record.travelers,
    budget: record.budget,
    preferences: record.preferences,
    status: record.status,
    createdAt: record.createdAt,
    image: record.image,
  };
}

// Initial state
const initialState: AppState = {
  user: DEFAULT_USER,
  trips: [],
  tripsLoading: false,
  historyTags: [],
  hotelStyle: null,
  travelers: 2,
  budget: {
    total: 50000,
    accommodation: 20000,
    transportation: 15000,
    food: 10000,
    activities: 5000,
  },
  preferences: ['Adventure', 'Nature', 'Culture'],
  isLoading: false,
};

// Action types
type Action =
  | { type: 'SET_USER'; payload: Partial<User> }
  | { type: 'RESET_USER' }
  | { type: 'SET_TRIPS'; payload: Trip[] }
  | { type: 'SET_TRIPS_LOADING'; payload: boolean }
  | { type: 'SET_HISTORY_TAGS'; payload: string[] }
  | { type: 'SET_HOTEL_STYLE'; payload: string | null }
  | { type: 'ADD_TRIP'; payload: Trip }
  | { type: 'UPDATE_TRIP'; payload: { id: string; updates: Partial<Trip> } }
  | { type: 'DELETE_TRIP'; payload: string }
  | { type: 'SET_TRAVELERS'; payload: number }
  | { type: 'SET_BUDGET'; payload: Partial<AppState['budget']> }
  | { type: 'SET_PREFERENCES'; payload: string[] }
  | { type: 'SET_LOADING'; payload: boolean };

// Reducer
const appReducer = (state: AppState, action: Action): AppState => {
  switch (action.type) {
    case 'SET_USER':
      return { ...state, user: { ...state.user, ...action.payload } };
    case 'RESET_USER':
      return {
        ...initialState,
        // Keep preferences and budget so UI doesn't fully blank out
      };
    case 'SET_TRIPS':
      return { ...state, trips: action.payload };
    case 'SET_TRIPS_LOADING':
      return { ...state, tripsLoading: action.payload };
    case 'SET_HISTORY_TAGS':
      return { ...state, historyTags: action.payload };
    case 'SET_HOTEL_STYLE':
      return { ...state, hotelStyle: action.payload };
    case 'ADD_TRIP':
      return { ...state, trips: [action.payload, ...state.trips] };
    case 'UPDATE_TRIP':
      return {
        ...state,
        trips: state.trips.map((trip) =>
          trip.id === action.payload.id ? { ...trip, ...action.payload.updates } : trip
        ),
      };
    case 'DELETE_TRIP':
      return {
        ...state,
        trips: state.trips.filter((trip) => trip.id !== action.payload),
      };
    case 'SET_TRAVELERS':
      return { ...state, travelers: action.payload };
    case 'SET_BUDGET':
      return { ...state, budget: { ...state.budget, ...action.payload } };
    case 'SET_PREFERENCES':
      return { ...state, preferences: action.payload };
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    default:
      return state;
  }
};

// Context
const AppContext = createContext<{
  state: AppState;
  actions: {
    setUser: (user: Partial<User>) => void;
    logout: () => void;
    fetchTrips: () => Promise<void>;
    fetchPreferences: () => Promise<void>;
    syncHistoryTags: (tags: string[]) => Promise<void>;
    addTrip: (trip: Omit<Trip, 'id' | 'createdAt'> & { id?: string; createdAt?: string }) => Promise<Trip>;
    updateTrip: (id: string, updates: Partial<Trip>) => Promise<void>;
    deleteTrip: (id: string) => Promise<void>;
    setTravelers: (count: number) => void;
    setBudget: (budget: Partial<AppState['budget']>) => void;
    setPreferences: (preferences: string[]) => void;
    setLoading: (loading: boolean) => void;
  };
} | null>(null);

// Provider
export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(appReducer, initialState);

  const fetchTrips = useCallback(async () => {
    if (!isLoggedIn()) {
      dispatch({ type: 'SET_TRIPS', payload: [] });
      return;
    }
    dispatch({ type: 'SET_TRIPS_LOADING', payload: true });
    try {
      const records = await listTrips();
      dispatch({ type: 'SET_TRIPS', payload: records.map(toTrip) });
    } catch {
      // Keep existing trips on transient errors
    } finally {
      dispatch({ type: 'SET_TRIPS_LOADING', payload: false });
    }
  }, []);

  const fetchPreferences = useCallback(async () => {
    if (!isLoggedIn()) {
      dispatch({ type: 'SET_HISTORY_TAGS', payload: [] });
      dispatch({ type: 'SET_HOTEL_STYLE', payload: null });
      return;
    }
    try {
      const prefs = await getPreferences();
      const tags = prefs.history_tags || [];
      dispatch({ type: 'SET_HISTORY_TAGS', payload: tags });
      dispatch({ type: 'SET_HOTEL_STYLE', payload: prefs.hotel_style });
      if (tags.length > 0) {
        dispatch({
          type: 'SET_PREFERENCES',
          payload: tags.map((t) => t.charAt(0).toUpperCase() + t.slice(1)),
        });
      }
    } catch {
      // Keep existing preferences on transient errors
    }
  }, []);

  const syncHistoryTags = useCallback(async (tags: string[]) => {
    const normalized = [...new Set(tags.map((t) => t.trim().toLowerCase()).filter(Boolean))];
    dispatch({ type: 'SET_HISTORY_TAGS', payload: normalized });
    if (!isLoggedIn()) return;
    try {
      const saved = await savePreferences({ history_tags: normalized });
      dispatch({ type: 'SET_HISTORY_TAGS', payload: saved.history_tags || [] });
    } catch {
      // Local state already updated; silent fail for background sync
    }
  }, []);

  const logout = useCallback(() => {
    clearToken();
    dispatch({ type: 'RESET_USER' });
  }, []);

  useEffect(() => {
    fetchTrips();
    fetchPreferences();

    // Auto-logout when any API call fires the global 401 event
    const handleUnauthorized = () => {
      dispatch({ type: 'RESET_USER' });
    };
    window.addEventListener('ghumoo:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('ghumoo:unauthorized', handleUnauthorized);
  }, [fetchTrips, fetchPreferences]);


  const addTrip = useCallback(
    async (trip: Omit<Trip, 'id' | 'createdAt'> & { id?: string; createdAt?: string }) => {
      if (isLoggedIn()) {
        const saved = await createTrip({
          destination: trip.destination,
          startDate: trip.startDate,
          endDate: trip.endDate,
          travelers: trip.travelers,
          budget: trip.budget,
          preferences: trip.preferences,
          status: trip.status,
          image: trip.image,
        });
        const normalized = toTrip(saved);
        dispatch({ type: 'ADD_TRIP', payload: normalized });
        return normalized;
      }

      const localTrip: Trip = {
        id: trip.id || `local-${Date.now()}`,
        destination: trip.destination,
        startDate: trip.startDate,
        endDate: trip.endDate,
        travelers: trip.travelers,
        budget: trip.budget,
        preferences: trip.preferences,
        status: trip.status,
        createdAt: trip.createdAt || new Date().toISOString(),
        image: trip.image,
      };
      dispatch({ type: 'ADD_TRIP', payload: localTrip });
      return localTrip;
    },
    []
  );

  const updateTrip = useCallback(async (id: string, updates: Partial<Trip>) => {
    if (isLoggedIn() && !id.startsWith('local-')) {
      const saved = await updateTripApi(id, updates);
      dispatch({ type: 'UPDATE_TRIP', payload: { id, updates: toTrip(saved) } });
      return;
    }
    dispatch({ type: 'UPDATE_TRIP', payload: { id, updates } });
  }, []);

  const deleteTrip = useCallback(async (id: string) => {
    if (isLoggedIn() && !id.startsWith('local-')) {
      await deleteTripApi(id);
    }
    dispatch({ type: 'DELETE_TRIP', payload: id });
  }, []);

  const actions = {
    setUser: (user: Partial<User>) => dispatch({ type: 'SET_USER', payload: user }),
    logout,
    fetchTrips,
    fetchPreferences,
    syncHistoryTags,
    addTrip,
    updateTrip,
    deleteTrip,
    setTravelers: (count: number) => dispatch({ type: 'SET_TRAVELERS', payload: count }),
    setBudget: (budget: Partial<AppState['budget']>) =>
      dispatch({ type: 'SET_BUDGET', payload: budget }),
    setPreferences: (preferences: string[]) =>
      dispatch({ type: 'SET_PREFERENCES', payload: preferences }),
    setLoading: (loading: boolean) => dispatch({ type: 'SET_LOADING', payload: loading }),
  };

  return <AppContext.Provider value={{ state, actions }}>{children}</AppContext.Provider>;
};

// Hook
export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
