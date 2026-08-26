import { useState, useEffect } from 'react';
import { siteConfig } from '../../config/siteConfig';

export function CountdownTimer() {
  const { urgency } = siteConfig.product;
  
  const [timeLeft, setTimeLeft] = useState({
    hours: urgency.hours,
    minutes: urgency.minutes,
    seconds: urgency.seconds,
  });

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        const totalSeconds = prev.hours * 3600 + prev.minutes * 60 + prev.seconds - 1;

        if (totalSeconds <= 0) {
          // Reset timer when it reaches zero
          return {
            hours: urgency.hours,
            minutes: urgency.minutes,
            seconds: urgency.seconds,
          };
        }

        return {
          hours: Math.floor(totalSeconds / 3600),
          minutes: Math.floor((totalSeconds % 3600) / 60),
          seconds: totalSeconds % 60,
        };
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [urgency.hours, urgency.minutes, urgency.seconds]);

  if (!urgency.enabled) return null;

  const pad = (num: number) => num.toString().padStart(2, '0');

  return (
    <div className="bg-gradient-to-r from-amber-100 to-amber-50 rounded-lg sm:rounded-xl p-2.5 sm:p-3 border border-amber-200">
      <div className="flex items-center justify-between gap-2 sm:gap-3">
        <span className="text-xs sm:text-sm font-medium text-amber-800">{urgency.text}</span>
        
        <div className="flex items-center gap-1 sm:gap-1.5">
          {/* Hours */}
          <div className="bg-amber-900 text-white px-1.5 sm:px-2 py-1 rounded-md text-center min-w-[32px] sm:min-w-[40px]">
            <span className="text-sm sm:text-base font-bold font-mono">{pad(timeLeft.hours)}</span>
          </div>
          <span className="text-amber-800 font-bold text-sm">:</span>
          
          {/* Minutes */}
          <div className="bg-amber-900 text-white px-1.5 sm:px-2 py-1 rounded-md text-center min-w-[32px] sm:min-w-[40px]">
            <span className="text-sm sm:text-base font-bold font-mono">{pad(timeLeft.minutes)}</span>
          </div>
          <span className="text-amber-800 font-bold text-sm">:</span>
          
          {/* Seconds */}
          <div className="bg-amber-900 text-white px-1.5 sm:px-2 py-1 rounded-md text-center min-w-[32px] sm:min-w-[40px] animate-pulse">
            <span className="text-sm sm:text-base font-bold font-mono">{pad(timeLeft.seconds)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
