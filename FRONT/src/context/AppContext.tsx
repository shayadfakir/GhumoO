import React, { createContext, useContext, useReducer, ReactNode } from 'react';

// Types
export interface User {
  name: string;
  email: string;
  avatar: string;
  type: string;
  banner?: string;
}

export interface Trip {
  id: number;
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

// Initial state
const initialState: AppState = {
  user: {
    name: 'Travel Explorer',
    email: 'explorer@travel.com',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face',
    type: 'Premium Traveler',
    banner: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1200&h=300&fit=crop'
  },
  trips: [],
  travelers: 2,
  budget: {
    total: 50000,
    accommodation: 20000,
    transportation: 15000,
    food: 10000,
    activities: 5000
  },
  preferences: ['Adventure', 'Nature', 'Culture'],
  isLoading: false
};

// Action types
type Action =
  | { type: 'SET_USER'; payload: Partial<User> }
  | { type: 'ADD_TRIP'; payload: Trip }
  | { type: 'UPDATE_TRIP'; payload: { id: number; updates: Partial<Trip> } }
  | { type: 'DELETE_TRIP'; payload: number }
  | { type: 'SET_TRAVELERS'; payload: number }
  | { type: 'SET_BUDGET'; payload: Partial<AppState['budget']> }
  | { type: 'SET_PREFERENCES'; payload: string[] }
  | { type: 'SET_LOADING'; payload: boolean };

// Reducer
const appReducer = (state: AppState, action: Action): AppState => {
  switch (action.type) {
    case 'SET_USER':
      return { ...state, user: { ...state.user, ...action.payload } };
    case 'ADD_TRIP':
      return { ...state, trips: [...state.trips, action.payload] };
    case 'UPDATE_TRIP':
      return {
        ...state,
        trips: state.trips.map(trip =>
          trip.id === action.payload.id 
            ? { ...trip, ...action.payload.updates }
            : trip
        )
      };
    case 'DELETE_TRIP':
      return {
        ...state,
        trips: state.trips.filter(trip => trip.id !== action.payload)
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
    addTrip: (trip: Trip) => void;
    updateTrip: (id: number, updates: Partial<Trip>) => void;
    deleteTrip: (id: number) => void;
    setTravelers: (count: number) => void;
    setBudget: (budget: Partial<AppState['budget']>) => void;
    setPreferences: (preferences: string[]) => void;
    setLoading: (loading: boolean) => void;
  };
} | null>(null);

// Provider
export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(appReducer, initialState);

  const actions = {
    setUser: (user: Partial<User>) => dispatch({ type: 'SET_USER', payload: user }),
    addTrip: (trip: Trip) => dispatch({ type: 'ADD_TRIP', payload: trip }),
    updateTrip: (id: number, updates: Partial<Trip>) => 
      dispatch({ type: 'UPDATE_TRIP', payload: { id, updates } }),
    deleteTrip: (id: number) => dispatch({ type: 'DELETE_TRIP', payload: id }),
    setTravelers: (count: number) => dispatch({ type: 'SET_TRAVELERS', payload: count }),
    setBudget: (budget: Partial<AppState['budget']>) => 
      dispatch({ type: 'SET_BUDGET', payload: budget }),
    setPreferences: (preferences: string[]) => 
      dispatch({ type: 'SET_PREFERENCES', payload: preferences }),
    setLoading: (loading: boolean) => dispatch({ type: 'SET_LOADING', payload: loading })
  };

  return (
    <AppContext.Provider value={{ state, actions }}>
      {children}
    </AppContext.Provider>
  );
};

// Hook
export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};