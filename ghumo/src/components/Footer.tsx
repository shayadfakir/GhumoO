import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

const Footer: React.FC = () => {
  const currentYear = new Date().getFullYear();

  const footerLinks = {
    product: [
      { name: 'Trip Planner', href: '/trip-planner' },
      { name: 'Budget Calculator', href: '/budget-calculator' },
      { name: 'Destinations', href: '/destinations' },
      { name: 'AI Assistant', href: '/assistant' },
      { name: 'ML Insights Dashboard', href: '/ml-dashboard' },
      { name: 'My Trips', href: '/my-trips' },
    ],
    company: [
      { name: 'About Us', href: '/about' },
      { name: 'Contact', href: '/contact' },
      { name: 'Privacy Policy', href: '/privacy' },
      { name: 'Terms of Service', href: '/terms' },
    ],
    social: [
      { name: 'Twitter', href: '#', icon: 'fab fa-twitter' },
      { name: 'Facebook', href: '#', icon: 'fab fa-facebook' },
      { name: 'Instagram', href: '#', icon: 'fab fa-instagram' },
      { name: 'YouTube', href: '#', icon: 'fab fa-youtube' },
    ],
  };

  return (
    <footer className="glass-card border-t border-white/10 mt-auto relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-t from-primary/5 to-transparent pointer-events-none" />
      <div className="container mx-auto px-4 py-12 relative">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="col-span-1 md:col-span-2"
          >
            <div className="flex items-center space-x-2.5 mb-4">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center shadow-md shadow-emerald-500/20 border border-emerald-400/30">
                <i className="fas fa-compass text-white text-sm" aria-hidden="true" />
              </div>
              <span className="text-xl font-black text-white">
                Ghumo<span className="text-emerald-400">O</span>
                <span className="text-[9px] uppercase font-bold tracking-widest px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 ml-1.5">
                  AI
                </span>
              </span>
            </div>
            <p className="text-muted-foreground mb-4 max-w-md">
              Your ultimate travel companion for planning unforgettable journeys.
              Discover new destinations, calculate budgets, and create memories that last a lifetime.
            </p>
            <div className="flex space-x-3">
              {footerLinks.social.map((social, i) => (
                <motion.a
                  key={social.name}
                  href={social.href}
                  whileHover={{ scale: 1.15, y: -2 }}
                  whileTap={{ scale: 0.95 }}
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.05 }}
                  className="w-10 h-10 rounded-lg bg-white/5 hover:bg-primary/20 flex items-center justify-center transition-colors group"
                  aria-label={social.name}
                >
                  <i className={`${social.icon} text-muted-foreground group-hover:text-primary transition-colors`} />
                </motion.a>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
          >
            <h3 className="font-semibold text-foreground mb-4">Product</h3>
            <ul className="space-y-2">
              {footerLinks.product.map((link) => (
                <li key={link.name}>
                  <Link
                    to={link.href}
                    className="text-muted-foreground hover:text-primary transition-colors inline-block hover:translate-x-1 transform duration-200"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
          >
            <h3 className="font-semibold text-foreground mb-4">Company</h3>
            <ul className="space-y-2">
              {footerLinks.company.map((link) => (
                <li key={link.name}>
                  <Link
                    to={link.href}
                    className="text-muted-foreground hover:text-primary transition-colors inline-block hover:translate-x-1 transform duration-200"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </motion.div>
        </div>

        <div className="border-t border-white/10 mt-8 pt-8 flex flex-col md:flex-row justify-between items-center">
          <p className="text-muted-foreground text-sm">
            © {currentYear} GhumoO. All rights reserved.
          </p>
          <p className="text-muted-foreground text-sm mt-2 md:mt-0">
            Made with{' '}
            <motion.i
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 1.5, repeat: Infinity }}
              className="fas fa-heart text-red-500 mx-1 inline-block"
            />{' '}
            for travelers
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;