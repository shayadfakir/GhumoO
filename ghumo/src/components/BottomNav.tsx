import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';

const navItems = [
  { name: 'Home', href: '/', icon: 'fas fa-home' },
  { name: 'Explore', href: '/destinations', icon: 'fas fa-map-marked-alt' },
  { name: 'Assistant', href: '/assistant', icon: 'fas fa-wand-magic-sparkles' },
  { name: 'Trips', href: '/my-trips', icon: 'fas fa-suitcase' },
  { name: 'Profile', href: '/profile', icon: 'fas fa-user' },
];

const BottomNav: React.FC = () => {
  const location = useLocation();

  const isActive = (path: string) => {
    const current = (location.pathname || '/').replace(/\/+$/, '') || '/';
    const target = (path || '/').replace(/\/+$/, '') || '/';
    if (target === '/') return current === '/';
    return current === target || current.startsWith(target + '/');
  };

  return (
    <nav
      className="md:hidden fixed bottom-0 inset-x-0 z-50 glass-card border-t border-white/10 safe-area-pb"
      aria-label="Mobile navigation"
    >
      <div className="flex items-center justify-around h-16 px-2">
        {navItems.map((item) => {
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              to={item.href}
              className={`relative flex flex-col items-center justify-center flex-1 py-1.5 min-w-0 rounded-xl transition-all ${
                active ? 'bg-primary/20 text-emerald-400 font-bold' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <i
                className={`${item.icon} text-base transition-colors ${
                  active ? 'text-emerald-400' : 'text-slate-400'
                }`}
              />
              <span
                className={`text-[10px] mt-0.5 font-medium truncate ${
                  active ? 'text-emerald-400 font-bold' : 'text-slate-400'
                }`}
              >
                {item.name}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;
