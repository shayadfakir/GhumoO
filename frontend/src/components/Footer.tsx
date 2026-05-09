import React from 'react';
import { Link } from 'react-router-dom';

const Footer: React.FC = () => {
  const currentYear = new Date().getFullYear();

  const footerLinks = {
    product: [
      { name: 'Trip Planner', href: '/trip-planner' },
      { name: 'Budget Calculator', href: '/budget-calculator' },
      { name: 'Destinations', href: '/destinations' },
      { name: 'My Trips', href: '/my-trips' }
    ],
    company: [
      { name: 'About Us', href: '/about' },
      { name: 'Contact', href: '/contact' },
      { name: 'Privacy Policy', href: '/privacy' },
      { name: 'Terms of Service', href: '/terms' }
    ],
    social: [
      { name: 'Twitter', href: '#', icon: 'fab fa-twitter' },
      { name: 'Facebook', href: '#', icon: 'fab fa-facebook' },
      { name: 'Instagram', href: '#', icon: 'fab fa-instagram' },
      { name: 'YouTube', href: '#', icon: 'fab fa-youtube' }
    ]
  };

  return (
    <footer className="glass-card border-t border-white/10 mt-auto">
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="col-span-1 md:col-span-2">
            <div className="flex items-center space-x-2 mb-4">
              <div className="w-8 h-8 rounded-lg overflow-hidden bg-gradient-to-r from-primary to-secondary flex items-center justify-center">
                <img src="/ghumoo-logo.png" alt="GhumoO" className="w-full h-full object-cover" onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }} />
                <i className="fas fa-compass text-primary-foreground" aria-hidden="true"></i>
              </div>
              <span className="text-xl font-bold gradient-text">GhumoO</span>
            </div>
            <p className="text-muted-foreground mb-4 max-w-md">
              Your ultimate travel companion for planning unforgettable journeys. 
              Discover new destinations, calculate budgets, and create memories that last a lifetime.
            </p>
            <div className="flex space-x-4">
              {footerLinks.social.map((social) => (
                <a
                  key={social.name}
                  href={social.href}
                  className="w-10 h-10 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center transition-colors"
                  aria-label={social.name}
                >
                  <i className={`${social.icon} text-muted-foreground hover:text-primary`}></i>
                </a>
              ))}
            </div>
          </div>

          {/* Product Links */}
          <div>
            <h3 className="font-semibold text-foreground mb-4">Product</h3>
            <ul className="space-y-2">
              {footerLinks.product.map((link) => (
                <li key={link.name}>
                  <Link
                    to={link.href}
                    className="text-muted-foreground hover:text-primary transition-colors"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Company Links */}
          <div>
            <h3 className="font-semibold text-foreground mb-4">Company</h3>
            <ul className="space-y-2">
              {footerLinks.company.map((link) => (
                <li key={link.name}>
                  <Link
                    to={link.href}
                    className="text-muted-foreground hover:text-primary transition-colors"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-white/10 mt-8 pt-8 flex flex-col md:flex-row justify-between items-center">
          <p className="text-muted-foreground text-sm">
            © {currentYear} GhumoO. All rights reserved.
          </p>
          <p className="text-muted-foreground text-sm mt-2 md:mt-0">
            Made with <i className="fas fa-heart text-red-500 mx-1"></i> for travelers
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;