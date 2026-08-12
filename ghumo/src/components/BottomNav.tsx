import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';

const navItems = [
  { name: 'Home', href: '/', icon: 'fas fa-home' },
  { name: 'Explore', href: '/destinations', icon: 'fas fa-map-marked-alt' },
  { name: 'Trips', href: '/my-trips', icon: 'fas fa-suitcase' },
  { name: 'Profile', href: '/profile', icon: 'fas fa-user' },
];

const BottomNav: React.FC = () => {
  const location = useLocation();

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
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
              className="relative flex flex-col items-center justify-center flex-1 py-2 min-w-0"
            >
              {active && (
                <motion.span
                  layoutId="bottom-nav-active"
                  className="absolute inset-x-2 inset-y-1 rounded-xl bg-primary/15 border border-primary/25"
                  transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                />
              )}
              <i
                className={`${item.icon} text-lg relative z-10 transition-colors ${
                  active ? 'text-primary' : 'text-muted-foreground'
                }`}
              />
              <span
                className={`text-[10px] mt-0.5 relative z-10 font-medium truncate ${
                  active ? 'text-primary' : 'text-muted-foreground'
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
