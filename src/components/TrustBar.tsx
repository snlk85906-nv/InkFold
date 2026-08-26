import React from 'react';
import { Icon, IconName } from './icons/Icon';
import { Container } from './ui/Container';
import { siteConfig } from '../config/siteConfig';

export const TrustBar: React.FC = () => {
  const { trustBar } = siteConfig;
  
  if (!trustBar.enabled) return null;

  return (
    <div className="relative -mt-8 md:-mt-12 z-20 mb-8 px-[15px]">
      <Container>
        <div className="bg-white rounded-xl md:rounded-2xl shadow-xl border border-gray-100 p-4 md:p-6 lg:p-8">
          {/* Vertical Layout on Mobile, Horizontal on Desktop */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 md:gap-6">
            {trustBar.items.map((item, index) => (
              <div
                key={index}
                className="flex items-center gap-3 md:gap-4 group cursor-default"
              >
                {/* Icon */}
                <div className="w-10 h-10 md:w-12 md:h-12 bg-indigo-100 rounded-lg md:rounded-xl flex items-center justify-center flex-shrink-0 group-hover:bg-indigo-600 group-hover:scale-110 transition-all duration-300">
                  <Icon
                    name={item.icon as IconName}
                    size={20}
                    className="text-indigo-600 group-hover:text-white transition-colors"
                  />
                </div>
                
                {/* Text */}
                <div className="flex-1">
                  <p className="font-semibold text-sm md:text-base text-slate-900">{item.title}</p>
                  <p className="text-xs md:text-sm text-slate-500">{item.subtitle}</p>
                </div>

                {/* Checkmark on mobile */}
                <div className="md:hidden w-6 h-6 rounded-full bg-green-100 flex items-center justify-center">
                  <Icon name="check" size={12} className="text-green-600" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </Container>
    </div>
  );
};
