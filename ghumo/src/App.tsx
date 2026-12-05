import React, { Suspense, lazy } from "react";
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
import PageSkeleton from "./components/PageSkeleton";

// ── Lazy-loaded Route Components for Code Splitting & Performance ───────────
const HomePage = lazy(() => import("./pages/HomePage"));
const TripPlanner = lazy(() => import("./pages/TripPlanner"));
const BudgetCalculator = lazy(() => import("./pages/BudgetCalculator"));
const Destinations = lazy(() => import("./pages/Destinations"));
const Recommendations = lazy(() => import("./pages/Recommendations"));
const MyTrips = lazy(() => import("./pages/MyTrips"));
const Profile = lazy(() => import("./pages/Profile"));
const TripResults = lazy(() => import("./pages/TripResults"));
const AiAssistantPage = lazy(() => import("./pages/AiAssistantPage"));
const MlDashboard = lazy(() => import("./pages/MlDashboard"));
const TravelGuidePage = lazy(() => import("./pages/TravelGuidePage"));
const NotFound = lazy(() => import("./pages/NotFound"));
const LoginPage = lazy(() => import("./pages/LoginPage"));
const RegisterPage = lazy(() => import("./pages/RegisterPage"));
import AiAssistantWidget from "./components/AiAssistantWidget";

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
            <Suspense fallback={<PageSkeleton />}>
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
                <Route path="/assistant" element={<AiAssistantPage />} />
                <Route path="/chat" element={<AiAssistantPage />} />
                <Route path="/ml-dashboard" element={<MlDashboard />} />
                <Route path="/dashboard" element={<MlDashboard />} />
                <Route path="/travel-guide" element={<TravelGuidePage />} />
                <Route path="/guide" element={<TravelGuidePage />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </PageTransition>
        </AnimatePresence>
      </main>
      <AiAssistantWidget />
      <Footer />
      <BottomNav />
    </>
  );
}

const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider defaultTheme="dark" storageKey="ghumoo-theme">
          <TooltipProvider>
            <AppProvider>
              <BrowserRouter>
                <div className="min-h-screen flex flex-col bg-background text-foreground overflow-x-hidden">
                  <AppRoutes />
                  <Toaster position="top-right" richColors />
                </div>
              </BrowserRouter>
            </AppProvider>
          </TooltipProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
};

export default App;
