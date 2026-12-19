import L from 'leaflet';

export const NAGPUR_CENTER = [21.1458, 79.0882];

export function createVehicleIcon(status = 'available', selected = false) {
  const colors = {
    available: '#10B981',
    on_delivery: '#0EA5E9',
    charging: '#F59E0B',
    maintenance: '#EF4444',
  };
  const bg = colors[status] || '#0F172A';
  const size = selected ? 38 : 30;
  const ring = selected ? 'box-shadow: 0 0 0 4px rgba(14,165,233,0.35), 0 4px 12px rgba(15,23,42,0.35);' : '';

  return L.divIcon({
    className: '',
    html: `<div class="ev-marker-pin" style="width:${size}px;height:${size}px;background:${bg};${ring}">
      <svg width="${size * 0.52}" height="${size * 0.52}" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
        <path d="M5 17H3v-5l2-5h10l2 5v5h-2"/>
        <circle cx="7.5" cy="17.5" r="2"/>
        <circle cx="16.5" cy="17.5" r="2"/>
        <path d="M17 10h2.5l1.5 3v4h-2"/>
      </svg>
    </div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
}

export function createStationIcon(status = 'available') {
  const colors = {
    available: '#059669',
    busy: '#D97706',
    full: '#DC2626',
  };
  const bg = colors[status] || '#059669';

  return L.divIcon({
    className: '',
    html: `<div class="ev-marker-pin" style="width:30px;height:30px;background:${bg};border-radius:10px;">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
      </svg>
    </div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -16],
  });
}

export function createPinIcon(color = '#0F172A', label = 'A') {
  return L.divIcon({
    className: '',
    html: `<div class="ev-marker-pin" style="width:28px;height:28px;background:${color};color:white;font-size:12px;font-weight:700;">
      ${label}
    </div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  });
}
