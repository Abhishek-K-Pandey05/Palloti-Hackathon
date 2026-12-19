import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { Truck, CarFront } from 'lucide-react';
import AllotVehiclePage from './AllotVehiclePage';
import FleetManagementPage from './FleetManagementPage';

const TABS = [
  { id: 'allot', label: 'Allot Vehicle', icon: Truck },
  { id: 'manage', label: 'Fleet Management', icon: CarFront },
];

export default function FleetAndAllocationPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') === 'manage' ? 'manage' : 'allot';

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
      {activeTab === 'allot' ? <AllotVehiclePage /> : <FleetManagementPage />}
    </div>
  );
}
