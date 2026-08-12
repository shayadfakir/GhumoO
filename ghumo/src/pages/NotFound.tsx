import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

const NotFound: React.FC = () => {
  return (
    <div className="page-shell flex items-center justify-center relative overflow-hidden">
      <div className="text-center max-w-2xl mx-auto relative z-10">
        {/* Animated 404 */}
        <motion.div
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="mb-8"
        >
          <h1 className="text-9xl md:text-[12rem] font-bold gradient-text leading-none">
            404
          </h1>
        </motion.div>

        {/* Error Message */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.5 }}
          className="mb-8"
        >
          <h2 className="text-2xl md:text-3xl font-semibold text-foreground mb-4">
            Oops! Destination Not Found
          </h2>
          <p className="text-lg text-muted-foreground mb-2">
            Looks like you've wandered off the beaten path.
          </p>
          <p className="text-muted-foreground">
            The page you're looking for doesn't exist or has been moved to a new location.
          </p>
        </motion.div>

        {/* Floating Travel Icons */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {[
            { icon: 'fas fa-plane', delay: 0, x: '10%', y: '20%' },
            { icon: 'fas fa-compass', delay: 0.5, x: '80%', y: '30%' },
            { icon: 'fas fa-map', delay: 1, x: '20%', y: '70%' },
            { icon: 'fas fa-suitcase', delay: 1.5, x: '70%', y: '60%' },
            { icon: 'fas fa-camera', delay: 2, x: '90%', y: '80%' },
            { icon: 'fas fa-mountain', delay: 2.5, x: '15%', y: '40%' }
          ].map((item, index) => (
            <motion.i
              key={index}
              className={`${item.icon} text-2xl text-primary/20`}
              style={{
                position: 'absolute',
                left: item.x,
                top: item.y,
              }}
              animate={{
                y: [0, -20, 0],
                rotate: [0, 10, -10, 0],
                opacity: [0.2, 0.5, 0.2],
              }}
              transition={{
                duration: 4,
                repeat: Infinity,
                delay: item.delay,
                ease: "easeInOut"
              }}
            />
          ))}
        </div>

        {/* Action Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.5 }}
          className="flex flex-col sm:flex-row gap-4 justify-center items-center relative z-10"
        >
          <Link
            to="/"
            className="btn-travel px-8 py-4 rounded-xl font-semibold text-lg inline-flex items-center space-x-2"
          >
            <i className="fas fa-home"></i>
            <span>Back to Home</span>
          </Link>
          
          <Link
            to="/destinations"
            className="btn-glass px-8 py-4 rounded-xl font-semibold text-lg inline-flex items-center space-x-2"
          >
            <i className="fas fa-map-marked-alt"></i>
            <span>Explore Destinations</span>
          </Link>
        </motion.div>

        {/* Popular Pages */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.5 }}
          className="mt-12 relative z-10"
        >
          <p className="text-muted-foreground mb-6">
            Or try one of these popular pages:
          </p>
          
          <div className="flex flex-wrap justify-center gap-4">
            {[
              { to: '/trip-planner', icon: 'fas fa-route', label: 'Trip Planner' },
              { to: '/budget-calculator', icon: 'fas fa-calculator', label: 'Budget Calculator' },
              { to: '/my-trips', icon: 'fas fa-suitcase', label: 'My Trips' },
              { to: '/recommendations', icon: 'fas fa-star', label: 'Recommendations' }
            ].map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className="flex items-center space-x-2 px-4 py-2 rounded-lg text-muted-foreground hover:text-primary hover:bg-white/5 transition-all"
              >
                <i className={`${link.icon} text-sm`}></i>
                <span className="text-sm">{link.label}</span>
              </Link>
            ))}
          </div>
        </motion.div>

        {/* Fun Travel Quote */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8, duration: 0.5 }}
          className="mt-12 relative z-10"
        >
          <blockquote className="text-muted-foreground italic">
            "Not all those who wander are lost... but this page certainly is!"
          </blockquote>
        </motion.div>
      </div>
    </div>
  );
};

export default NotFound;