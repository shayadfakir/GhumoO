import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster as HotToaster } from "react-hot-toast";
import { AnimatePresence } from "framer-motion";

// Context
import { AppProvider } from "./context/AppContext";

// Components
import Header from "./components/Header";
import Footer from "./components/Footer";
import LoadingSpinner from "./components/LoadingSpinner";

// Pages
import HomePage from "./pages/HomePage";
import TripPlanner from "./pages/TripPlanner";
import BudgetCalculator from "./pages/BudgetCalculator";
import Destinations from "./pages/Destinations";
import Recommendations from "./pages/Recommendations";
import MyTrips from "./pages/MyTrips";
import Profile from "./pages/Profile";
import TripResults from "./pages/TripResults";
import NotFound from "./pages/NotFound";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <AppProvider>
        <div className="min-h-screen bg-gradient-to-br from-background via-card to-background">
          <HotToaster 
            position="top-right"
            toastOptions={{
              style: {
                background: 'rgba(30, 30, 30, 0.9)',
                color: '#e0e0e0',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                backdropFilter: 'blur(10px)'
              }
            }}
          />
          <Toaster />
          <Sonner />
          
          <BrowserRouter>
            <Header />
            <main className="flex-1">
              <AnimatePresence mode="wait">
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/trip-planner" element={<TripPlanner />} />
                  <Route path="/budget-calculator" element={<BudgetCalculator />} />
                  <Route path="/destinations" element={<Destinations />} />
                  <Route path="/recommendations" element={<Recommendations />} />
                  <Route path="/my-trips" element={<MyTrips />} />
                  <Route path="/profile" element={<Profile />} />
                  <Route path="/trip-results" element={<TripResults />} />
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </AnimatePresence>
            </main>
            <Footer />
          </BrowserRouter>
        </div>
      </AppProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
