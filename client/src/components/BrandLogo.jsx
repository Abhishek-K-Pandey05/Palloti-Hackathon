import React from 'react';

export function BrandLogo({ dark = false, size = 'md' }) {
  const imgClass = size === 'sm' ? 'h-5 w-auto' : 'h-6 w-auto';
  const textClass = size === 'sm' ? 'text-base' : 'text-lg';
  return (
    <div className="flex items-center gap-2.5 select-none">
      <img
        src="/sankalpev-logo.png"
        alt="SankalpEV logo"
        className={`${imgClass} object-contain shrink-0`}
      />
      <span className={`${textClass} font-display font-semibold tracking-tight ${dark ? 'text-white' : 'text-navy-900'}`}>
        Sankalp<span className="text-electric-500">EV</span>
      </span>
    </div>
  );
}
