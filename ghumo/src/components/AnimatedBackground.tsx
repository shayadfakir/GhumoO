import React from 'react';
import { motion } from 'framer-motion';

const AnimatedBackground: React.FC = () => (
  <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none" aria-hidden="true">
    <motion.div
      className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-primary/10 blur-3xl"
      animate={{ x: [0, 40, 0], y: [0, 30, 0], scale: [1, 1.1, 1] }}
      transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
    />
    <motion.div
      className="absolute top-1/3 -right-24 w-80 h-80 rounded-full bg-secondary/10 blur-3xl"
      animate={{ x: [0, -30, 0], y: [0, 40, 0], scale: [1, 1.15, 1] }}
      transition={{ duration: 15, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
    />
    <motion.div
      className="absolute -bottom-24 left-1/3 w-72 h-72 rounded-full bg-accent/8 blur-3xl"
      animate={{ x: [0, 25, 0], y: [0, -20, 0] }}
      transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut', delay: 4 }}
    />
  </div>
);

export default AnimatedBackground;
