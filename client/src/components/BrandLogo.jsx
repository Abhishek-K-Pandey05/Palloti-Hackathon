import React from 'react';
import { Zap } from 'lucide-react';

export function BrandLogo({ dark = false, size = 'md' }) {
  const iconBox = size === 'sm' ? 'h-8 w-8 rounded-lg' : 'h-9 w-9 rounded-xl';
  const textClass = size === 'sm' ? 'text-base' : 'text-lg';
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className={`${iconBox} bg-electric-500 flex items-center justify-center shadow-sm`}>
        <Zap className="h-5 w-5 text-white fill-white/20" strokeWidth={2.2} />
      </div>
      <span className={`${textClass} font-display font-semibold tracking-tight ${dark ? 'text-white' : 'text-navy-900'}`}>
        EV Fleet <span className="text-electric-500">Optimizer</span>
      </span>
    </div>
  );
}
