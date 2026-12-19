import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, Plus, ArrowRight } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { StatusBadge } from '../../components/UI';

const STATUS_TABS = ['all', 'assigned', 'picked_up', 'in_transit', 'completed'];

export default function DeliveryManagementPage() {
  const [deliveries, setDeliveries] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    apiRequest('/deliveries')
      .then((res) => setDeliveries(res.deliveries || []))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const updateStatus = async (id, status) => {
    await apiRequest(`/deliveries/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    load();
  };

  const visible =
    filter === 'all' ? deliveries : deliveries.filter((d) => d.status === filter);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 bg-white border border-slate-200 p-1 rounded-xl">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${
                filter === tab
                  ? 'bg-skyaccent-500 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab.replace('_', ' ')}
            </button>
          ))}
        </div>

        <Link
          to="/admin/fleet?tab=allot"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-electric-500 hover:bg-electric-600 text-white text-sm font-semibold shadow-sm"
        >
          <Plus className="h-4 w-4" />
          New Delivery
        </Link>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wide border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">Order</th>
                <th className="px-5 py-3">Route</th>
                <th className="px-5 py-3">Vehicle / Driver</th>
                <th className="px-5 py-3">Priority</th>
                <th className="px-5 py-3">Energy / Dist</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Update</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-slate-400 text-sm">
                    Loading deliveries...
                  </td>
                </tr>
              ) : visible.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-slate-500 text-sm">
                    <Package className="h-6 w-6 mx-auto mb-2 text-slate-300" />
                    No deliveries match this filter.
                  </td>
                </tr>
              ) : (
                visible.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-mono font-semibold text-navy-900">{d.code}</p>
                      <p className="text-xs text-slate-400">{d.cargoWeightKg} kg cargo</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="text-xs font-medium text-navy-900 flex items-center gap-1 flex-wrap">
                        <span>{d.pickupLocation}</span>
                        <ArrowRight className="h-3 w-3 text-slate-400" />
                        <span>{d.dropLocation}</span>
                      </p>
                      {d.notes && <p className="text-[11px] text-slate-400 mt-0.5 truncate max-w-[260px]">{d.notes}</p>}
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-navy-900 text-xs">{d.vehiclePlate}</p>
                      <p className="text-xs text-slate-500">{d.driverName}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={d.priority} />
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600 tabular-nums">
                      <p className="font-semibold text-navy-900">{d.distanceKm} km</p>
                      <p>{d.estimatedEnergyKwh} kWh est.</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={d.status} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {d.status !== 'completed' ? (
                        <select
                          value={d.status}
                          onChange={(e) => updateStatus(d.id, e.target.value)}
                          className="text-xs rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-electric-500/30"
                        >
                          <option value="assigned">Assigned</option>
                          <option value="picked_up">Picked Up</option>
                          <option value="in_transit">In Transit</option>
                          <option value="completed">Completed</option>
                        </select>
                      ) : (
                        <span className="text-xs text-emerald-600 font-medium">Done</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
