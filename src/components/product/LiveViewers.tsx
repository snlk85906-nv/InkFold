import React, { useState, useEffect } from 'react';
import { Icon } from '../icons/Icon';
import { siteConfig } from '../../config/siteConfig';

export const LiveViewers: React.FC = () => {
  const { liveViewers } = siteConfig.product;
  const { min, max, text } = liveViewers;
  
  const [viewers, setViewers] = useState(
    Math.floor(Math.random() * (max - min + 1)) + min
  );

  useEffect(() => {
    if (!liveViewers.enabled) return;
    
    const interval = setInterval(() => {
      // Randomly adjust viewers up or down by 1-3
      const change = Math.floor(Math.random() * 3) + 1;
      const direction = Math.random() > 0.5 ? 1 : -1;
      
      setViewers((prev) => {
        const newValue = prev + change * direction;
        // Keep within min/max bounds
        if (newValue < min) return min + Math.floor(Math.random() * 3);
        if (newValue > max) return max - Math.floor(Math.random() * 3);
        return newValue;
      });
    }, 5000);

    return () => clearInterval(interval);
  }, [min, max, liveViewers.enabled]);

  if (!liveViewers.enabled) return null;

  return (
    <div className="flex items-center gap-2 text-sm">
      {/* Pulsing dot */}
      <span className="relative flex h-2 w-2">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
        <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500" />
      </span>
      
      {/* Icon */}
      <Icon name="eye" size={16} className="text-slate-500" />
      
      {/* Text */}
      <span className="text-slate-700 font-medium">
        {text.replace('{count}', viewers.toString())}
      </span>
    </div>
  );
};
