import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useApp } from '../context/AppContext';
import { isLoggedIn } from '@/lib/api';
import { Button } from '@/components/ui/button';

const Header: React.FC = () => {
  const { state, actions } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setIsMenuOpen(false);
  }, [location.pathname]);

  const navigation = [
    { name: 'Home', href: '/', icon: 'fas fa-home' },
    { name: 'Explore', href: '/destinations', icon: 'fas fa-compass' },
    { name: 'Full Guide', href: '/travel-guide', icon: 'fas fa-book-atlas' },
    { name: 'Planner', href: '/trip-planner', icon: 'fas fa-route' },
    { name: 'Assistant', href: '/assistant', icon: 'fas fa-wand-magic-sparkles' },
    { name: 'Budget', href: '/budget-calculator', icon: 'fas fa-chart-pie' },
    { name: 'My Trips', href: '/my-trips', icon: 'fas fa-suitcase-rolling' },
    { name: 'For You', href: '/recommendations', icon: 'fas fa-star' },
  ];

  const isActive = (path: string) => {
    const current = (location.pathname || '/').replace(/\/+$/, '') || '/';
    const target = (path || '/').replace(/\/+$/, '') || '/';
    if (target === '/') return current === '/';
    return current === target || current.startsWith(target + '/');
  };

  const handleLogout = () => {
    actions.logout();
    setIsMenuOpen(false);
    navigate('/', { replace: true });
  };

  const loggedIn = isLoggedIn();

  return (
    <motion.header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-background/85 backdrop-blur-md border-b border-white/10 shadow-lg shadow-black/20'
          : 'bg-background/40 backdrop-blur-sm border-b border-white/5'
      }`}
      initial={{ y: -80 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
    >
      <div className="container mx-auto px-4 max-w-7xl">
        <div className="flex items-center justify-between h-16 md:h-20">
          {/* Brand Logo */}
          <Link to="/" aria-label="GhumoO Home" className="flex items-center gap-2.5 group">
            <motion.div
              className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 via-emerald-600 to-teal-400 flex items-center justify-center shadow-lg shadow-emerald-500/25 border border-emerald-400/30"
              whileHover={{ scale: 1.08, rotate: 6 }}
              whileTap={{ scale: 0.94 }}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="w-6 h-6 text-white drop-shadow"
              >
                <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.75" opacity="0.4" />
                <path
                  d="M12 3V6M12 18V21M3 12H6M18 12H21"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  opacity="0.6"
                />
                <polygon
                  points="12,7 15,12 12,11 9,12"
                  fill="#FDE047"
                />
                <polygon
                  points="12,17 15,12 12,13 9,12"
                  fill="white"
                />
                <circle cx="12" cy="12" r="1.5" fill="#0B0F15" />
              </svg>
            </motion.div>
            <div className="flex flex-col">
              <span className="text-xl md:text-2xl font-black tracking-tight text-white flex items-center leading-none">
                Ghumo<span className="text-emerald-400 font-extrabold">O</span>
                <span className="text-[9px] uppercase font-bold tracking-widest px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 ml-1.5">
                  AI
                </span>
              </span>
              <span className="text-[10px] text-muted-foreground tracking-wider font-medium mt-0.5 hidden sm:block">
                India Travel Intelligence
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center space-x-0.5 xl:space-x-1 relative bg-white/5 px-1.5 py-1 rounded-full border border-white/10 backdrop-blur-md">
            {navigation.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`relative flex items-center space-x-1.5 px-2.5 xl:px-3 py-1.5 rounded-full text-[11px] xl:text-xs font-semibold whitespace-nowrap transition-all ${
                    active
                      ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-md shadow-emerald-500/30'
                      : 'text-slate-300 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <i className={`${item.icon} text-[11px]`} />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>

          {/* User & Auth Actions */}
          <div className="flex items-center space-x-3">
            {!loggedIn ? (
              <div className="hidden sm:flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-3.5 py-2 rounded-lg text-xs font-semibold text-muted-foreground hover:text-white hover:bg-white/5 transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-primary hover:bg-primary/90 text-primary-foreground transition-all shadow-md shadow-primary/20"
                >
                  Get Started
                </Link>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/profile"
                  className="flex items-center gap-2 p-1.5 pr-3 rounded-full bg-white/5 border border-white/10 hover:border-primary/40 transition-all group"
                >
                  <img
                    src={state.user.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop'}
                    alt={state.user.name}
                    className="w-7 h-7 rounded-full object-cover border border-primary/50"
                  />
                  <span className="text-xs font-medium text-foreground max-w-[100px] truncate hidden md:block">
                    {state.user.name.split(' ')[0]}
                  </span>
                </Link>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleLogout}
                  className="hidden sm:inline-flex h-8 px-2.5 text-xs text-muted-foreground hover:text-red-400 hover:bg-red-500/10"
                  title="Logout"
                >
                  <i className="fas fa-sign-out-alt" />
                </Button>
              </div>
            )}

            {/* Mobile Menu Button */}
            <button
              type="button"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="lg:hidden w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-foreground hover:text-primary transition-colors"
              aria-label="Toggle navigation menu"
            >
              <i className={`fas ${isMenuOpen ? 'fa-times' : 'fa-bars'} text-lg`} />
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      <AnimatePresence>
        {isMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25 }}
            className="lg:hidden border-b border-white/10 bg-background/95 backdrop-blur-xl px-4 py-5 shadow-2xl"
          >
            <nav className="flex flex-col space-y-1">
              {navigation.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.name}
                    to={item.href}
                    className={`flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                      active
                        ? 'bg-primary/15 text-primary border border-primary/25 font-semibold'
                        : 'text-muted-foreground hover:text-foreground hover:bg-white/5'
                    }`}
                  >
                    <i className={`${item.icon} w-5 text-center text-sm`} />
                    <span>{item.name}</span>
                  </Link>
                );
              })}

              <div className="pt-4 mt-2 border-t border-white/10 flex flex-col gap-2">
                {loggedIn ? (
                  <>
                    <Link
                      to="/profile"
                      className="flex items-center justify-between px-4 py-3 rounded-xl bg-white/5 text-sm font-medium text-foreground"
                    >
                      <span className="flex items-center gap-2">
                        <i className="fas fa-user-circle text-primary" />
                        My Profile ({state.user.name})
                      </span>
                      <i className="fas fa-chevron-right text-xs text-muted-foreground" />
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl bg-red-500/10 text-red-300 text-sm font-medium hover:bg-red-500/20"
                    >
                      <i className="fas fa-sign-out-alt" />
                      <span>Log Out</span>
                    </button>
                  </>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      to="/login"
                      className="btn-glass py-2.5 text-center text-sm font-semibold rounded-xl"
                    >
                      Sign In
                    </Link>
                    <Link
                      to="/register"
                      className="btn-travel py-2.5 text-center text-sm font-semibold rounded-xl"
                    >
                      Sign Up
                    </Link>
                  </div>
                )}
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
};

export default Header;
