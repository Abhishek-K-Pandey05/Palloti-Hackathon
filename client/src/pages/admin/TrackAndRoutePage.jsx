import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { MapPin, Route } from 'lucide-react';
import TrackLocationPage from './TrackLocationPage';
import RouteOptimizationPage from './RouteOptimizationPage';

const TABS = [
  { id: 'track', label: 'Track Location', icon: MapPin },
  { id: 'route', label: 'Route Optimization', icon: Route },
];

export default function TrackAndRoutePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') === 'route' ? 'route' : 'track';

  const switchTab = (tabId) => {
    setSearchParams({ tab: tabId }, { replace: true });
  };

  return (
    <div className="space-y-5">
      {/* Clean Tab Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1.5 bg-white border border-slate-200 p-1.5 rounded-2xl shadow-sm">
          {TABS.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => switchTab(id)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
                  isActive
                    ? 'bg-electric-500 text-white shadow-sm'
                    : 'text-slate-600 hover:text-navy-900 hover:bg-slate-100'
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active View */}
      {activeTab === 'track' ? <TrackLocationPage /> : <RouteOptimizationPage />}
    </div>
  );
}
