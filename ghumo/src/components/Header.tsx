import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme } from 'next-themes';
import { Moon, Sun } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { isLoggedIn, clearToken } from '@/lib/api';
import { Button } from '@/components/ui/button';

const Header: React.FC = () => {
  const { state } = useApp();
  const location = useLocation();
  const { theme, setTheme } = useTheme();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navigation = [
    { name: 'Home', href: '/', icon: 'fas fa-home' },
    { name: 'Trip Planner', href: '/trip-planner', icon: 'fas fa-route' },
    { name: 'Budget Calculator', href: '/budget-calculator', icon: 'fas fa-calculator' },
    { name: 'Destinations', href: '/destinations', icon: 'fas fa-map-marked-alt' },
    { name: 'My Trips', href: '/my-trips', icon: 'fas fa-suitcase' },
    { name: 'Recommendations', href: '/recommendations', icon: 'fas fa-star' },
  ];

  const isActive = (path: string) => location.pathname === path;

  return (
    <motion.header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'glass-card border-b border-white/10 shadow-lg'
          : 'bg-transparent border-b border-transparent'
      }`}
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
    >
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <Link to="/" aria-label="GhumoO Home" className="flex items-center group">
            <motion.div
              className="h-10 md:h-12 flex items-center"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <img
                src="/ghumoo-logo.png"
                alt="GhumoO Logo"
                className="h-10 md:h-12 w-auto object-contain"
              />
            </motion.div>
          </Link>

          <nav className="hidden lg:flex items-center space-x-1 relative">
            {navigation.map((item) => (
              <Link
                key={item.name}
                to={item.href}
                className={`relative flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
                  isActive(item.href)
                    ? 'text-primary'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {isActive(item.href) && (
                  <motion.span
                    layoutId="nav-active"
                    className="absolute inset-0 bg-primary/15 border border-primary/25 rounded-lg"
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                  />
                )}
                <i className={`${item.icon} text-sm relative z-10`} />
                <span className="text-sm font-medium relative z-10">{item.name}</span>
              </Link>
            ))}
          </nav>

          <div className="flex items-center space-x-2 sm:space-x-3">
            <Button
              variant="ghost"
              size="icon"
              className="rounded-lg btn-glass h-9 w-9 shrink-0"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              aria-label="Toggle theme"
            >
              <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
              <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
            </Button>

            {!isLoggedIn() ? (
              <div className="hidden sm:flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-3 py-2 rounded-lg btn-glass text-sm font-medium"
                >
                  <i className="fas fa-sign-in-alt mr-2" />
                  Login
                </Link>
                <Link
                  to="/register"
                  className="px-3 py-2 rounded-lg btn-travel text-sm"
                >
                  Create account
                </Link>
              </div>
            ) : (
              <button
                onClick={() => {
                  clearToken();
                  window.location.reload();
                }}
                className="hidden sm:inline-flex px-3 py-2 rounded-lg border border-white/10 hover:bg-white/5 text-sm font-medium transition-colors"
              >
                <i className="fas fa-sign-out-alt mr-2" />
                Logout
              </button>
            )}

            <Link
              to="/profile"
              className="flex items-center space-x-2 hover:opacity-80 transition-opacity"
            >
              <motion.img
                whileHover={{ scale: 1.1 }}
                src={state.user.avatar}
                alt="Profile"
                className="w-8 h-8 rounded-full border-2 border-primary/50"
              />
              <span className="hidden sm:block text-sm font-medium text-foreground">
                {state.user.name}
              </span>
            </Link>

            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="lg:hidden p-2 rounded-lg hover:bg-white/5 transition-colors"
              aria-label="Toggle menu"
            >
              <motion.i
                key={isMenuOpen ? 'close' : 'open'}
                initial={{ rotate: -90, opacity: 0 }}
                animate={{ rotate: 0, opacity: 1 }}
                transition={{ duration: 0.2 }}
                className={`fas ${isMenuOpen ? 'fa-times' : 'fa-bars'} text-foreground`}
              />
            </motion.button>
          </div>
        </div>

        <AnimatePresence>
          {isMenuOpen && (
            <motion.nav
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25 }}
              className="lg:hidden overflow-hidden border-t border-white/10"
            >
              <div className="py-3 space-y-1">
                {navigation.map((item, i) => (
                  <motion.div
                    key={item.name}
                    initial={{ opacity: 0, x: -16 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                  >
                    <Link
                      to={item.href}
                      onClick={() => setIsMenuOpen(false)}
                      className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-all ${
                        isActive(item.href)
                          ? 'bg-primary/20 text-primary'
                          : 'text-muted-foreground hover:text-foreground hover:bg-white/5'
                      }`}
                    >
                      <i className={`${item.icon} text-sm`} />
                      <span className="text-sm font-medium">{item.name}</span>
                    </Link>
                  </motion.div>
                ))}

                {!isLoggedIn() ? (
                  <>
                    <Link
                      to="/login"
                      onClick={() => setIsMenuOpen(false)}
                      className="flex items-center space-x-3 px-4 py-3 rounded-lg text-muted-foreground hover:text-foreground hover:bg-white/5"
                    >
                      <i className="fas fa-sign-in-alt text-sm" />
                      <span className="text-sm font-medium">Login</span>
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setIsMenuOpen(false)}
                      className="flex items-center space-x-3 px-4 py-3 rounded-lg text-primary hover:bg-primary/10"
                    >
                      <i className="fas fa-user-plus text-sm" />
                      <span className="text-sm font-medium">Create account</span>
                    </Link>
                  </>
                ) : (
                  <button
                    onClick={() => {
                      clearToken();
                      setIsMenuOpen(false);
                      window.location.reload();
                    }}
                    className="w-full text-left flex items-center space-x-3 px-4 py-3 rounded-lg text-muted-foreground hover:text-foreground hover:bg-white/5"
                  >
                    <i className="fas fa-sign-out-alt text-sm" />
                    <span className="text-sm font-medium">Logout</span>
                  </button>
                )}
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </div>
    </motion.header>
  );
};

export default Header;
