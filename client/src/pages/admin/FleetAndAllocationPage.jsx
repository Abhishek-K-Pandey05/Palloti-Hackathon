import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { Truck, PlusCircle } from 'lucide-react';
import AllotVehiclePage from './AllotVehiclePage';
import AddEVPage from './AddEVPage';

const TABS = [
  { id: 'allot', label: 'Allot Vehicle', icon: Truck },
  { id: 'add', label: 'Add EV', icon: PlusCircle },
];

export default function FleetAndAllocationPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab =
    searchParams.get('tab') === 'add' || searchParams.get('tab') === 'manage' ? 'add' : 'allot';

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
      {activeTab === 'allot' ? <AllotVehiclePage /> : <AddEVPage />}
    </div>
  );
}
