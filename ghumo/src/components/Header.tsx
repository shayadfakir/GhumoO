import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useApp } from '../context/AppContext';
import { isLoggedIn, clearToken } from '@/lib/api';

const Header: React.FC = () => {
  const { state } = useApp();
  const location = useLocation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const navigation = [
    { name: 'Home', href: '/', icon: 'fas fa-home' },
    { name: 'Trip Planner', href: '/trip-planner', icon: 'fas fa-route' },
    { name: 'Budget Calculator', href: '/budget-calculator', icon: 'fas fa-calculator' },
    { name: 'Destinations', href: '/destinations', icon: 'fas fa-map-marked-alt' },
    { name: 'My Trips', href: '/my-trips', icon: 'fas fa-suitcase' },
    { name: 'Recommendations', href: '/recommendations', icon: 'fas fa-star' }
  ];

  const isActive = (path: string) => location.pathname === path;

  return (
    <motion.header 
      className="fixed top-0 left-0 right-0 z-50 glass-card border-b border-white/10"
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" aria-label="GhumoO Home" className="flex items-center">
            <div className="h-10 md:h-12 flex items-center">
              <img src="/ghumoo-logo.png" alt="GhumoO Logo" className="h-10 md:h-12 w-auto object-contain" />
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center space-x-1">
            {navigation.map((item) => (
              <Link
                key={item.name}
                to={item.href}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-all ${
                  isActive(item.href)
                    ? 'bg-primary/20 text-primary'
                    : 'text-muted-foreground hover:text-foreground hover:bg-white/5'
                }`}
              >
                <i className={`${item.icon} text-sm`}></i>
                <span className="text-sm font-medium">{item.name}</span>
              </Link>
            ))}
          </nav>

          {/* User Profile & Mobile Menu */}
          <div className="flex items-center space-x-4">
            {/* Login/Signup/Logout */}
            {!isLoggedIn() ? (
              <div className="hidden sm:flex items-center gap-2">
                <Link to="/login" className="px-3 py-2 rounded-lg btn-glass text-sm font-medium">
                  <i className="fas fa-sign-in-alt mr-2"></i>
                  Login
                </Link>
                <Link to="/register" className="px-3 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90">
                  Create account
                </Link>
              </div>
            ) : (
              <button
                onClick={() => { clearToken(); window.location.reload(); }}
                className="hidden sm:inline-flex px-3 py-2 rounded-lg border border-white/10 hover:bg-white/5 text-sm font-medium"
              >
                <i className="fas fa-sign-out-alt mr-2"></i>
                Logout
              </button>
            )}
            {/* User Profile */}
            <Link to="/profile" className="flex items-center space-x-2 hover:opacity-80 transition-opacity">
              <img
                src={state.user.avatar}
                alt="Profile"
                className="w-8 h-8 rounded-full border-2 border-primary/50"
              />
              <span className="hidden sm:block text-sm font-medium text-foreground">
                {state.user.name}
              </span>
            </Link>

            {/* Mobile Menu Button */}
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="lg:hidden p-2 rounded-lg hover:bg-white/5 transition-colors"
            >
              <i className={`fas ${isMenuOpen ? 'fa-times' : 'fa-bars'} text-foreground`}></i>
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {isMenuOpen && (
          <motion.nav
            className="lg:hidden py-4 border-t border-white/10"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
          >
            {navigation.map((item) => (
              <Link
                key={item.name}
                to={item.href}
                onClick={() => setIsMenuOpen(false)}
                className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-all ${
                  isActive(item.href)
                    ? 'bg-primary/20 text-primary'
                    : 'text-muted-foreground hover:text-foreground hover:bg-white/5'
                }`}
              >
                <i className={`${item.icon} text-sm`}></i>
                <span className="text-sm font-medium">{item.name}</span>
              </Link>
            ))}
            {/* Mobile Login/Signup/Logout */}
            {!isLoggedIn() ? (
              <>
                <Link
                  to="/login"
                  onClick={() => setIsMenuOpen(false)}
                  className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-all ${
                    isActive('/login') ? 'bg-primary/20 text-primary' : 'text-muted-foreground hover:text-foreground hover:bg-white/5'
                  }`}
                >
                  <i className="fas fa-sign-in-alt text-sm"></i>
                  <span className="text-sm font-medium">Login</span>
                </Link>
                <Link
                  to="/register"
                  onClick={() => setIsMenuOpen(false)}
                  className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-all ${
                    isActive('/register') ? 'bg-primary/20 text-primary' : 'text-muted-foreground hover:text-foreground hover:bg-white/5'
                  }`}
                >
                  <i className="fas fa-user-plus text-sm"></i>
                  <span className="text-sm font-medium">Create account</span>
                </Link>
              </>
            ) : (
              <button
                onClick={() => { clearToken(); setIsMenuOpen(false); window.location.reload(); }}
                className="w-full text-left flex items-center space-x-3 px-4 py-3 rounded-lg transition-all text-muted-foreground hover:text-foreground hover:bg-white/5"
              >
                <i className="fas fa-sign-out-alt text-sm"></i>
                <span className="text-sm font-medium">Logout</span>
              </button>
            )}
          </motion.nav>
        )}
      </div>
    </motion.header>
  );
};

export default Header;