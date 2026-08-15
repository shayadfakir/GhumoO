import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { AnimatePresence } from "framer-motion";

import { ThemeProvider } from "./components/ThemeProvider";
import { AppProvider } from "./context/AppContext";
import Header from "./components/Header";
import Footer from "./components/Footer";
import BottomNav from "./components/BottomNav";
import AnimatedBackground from "./components/AnimatedBackground";
import PageTransition from "./components/PageTransition";
import ErrorBoundary from "./components/ErrorBoundary";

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

function AppRoutes() {
  const location = useLocation();

  return (
    <>
      <Header />
      <main className="flex-1 relative pb-16 md:pb-0">
        <AnimatedBackground />
        <AnimatePresence mode="wait">
          <PageTransition key={location.pathname}>
            <Routes location={location}>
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
          </PageTransition>
        </AnimatePresence>
      </main>
      <Footer />
      <BottomNav />
    </>
  );
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
      <TooltipProvider>
        <AppProvider>
          <div className="min-h-screen flex flex-col bg-gradient-to-br from-background via-card/50 to-background">
            <Toaster position="top-right" richColors closeButton />
            <BrowserRouter>
              <ErrorBoundary>
                <AppRoutes />
              </ErrorBoundary>
            </BrowserRouter>
          </div>
        </AppProvider>
      </TooltipProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
