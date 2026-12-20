// Standalone On-Device Demo API used only inside native Android / unbacked builds
// when no live backend URL (VITE_API_URL or user-configured server) is reachable.
// All data is persisted locally in localStorage and clearly labeled as on-device demo data.

const STORE_KEY = 'sankalpev_offline_db_v1';
const NOW = Date.now();
const hoursAgo = (h) => new Date(NOW - h * 3600 * 1000).toISOString();
const daysAgo = (d) => new Date(NOW - d * 24 * 3600 * 1000).toISOString();

const HUB_LOCATION = {
  name: 'Sitabuldi Central Logistics Hub',
  address: 'Central Avenue, Sitabuldi, Nagpur',
  lat: 21.1458,
  lng: 79.0882,
};

const NAMED_LOCATIONS = [
  { name: 'Sitabuldi Central Hub', lat: 21.1458, lng: 79.0882 },
  { name: 'MIHAN SEZ Cargo Terminal', lat: 21.0637, lng: 79.0488 },
  { name: 'Hingna MIDC Warehouse', lat: 21.0977, lng: 78.9721 },
  { name: 'Dharampeth Fulfillment Point', lat: 21.1404, lng: 79.0612 },
  { name: 'Wardha Road Distribution Depot', lat: 21.1015, lng: 79.0695 },
  { name: 'Kamptee Industrial Park', lat: 21.2215, lng: 79.1932 },
  { name: 'Butibori Logistics Zone', lat: 20.9317, lng: 78.9949 },
  { name: 'Itwari Wholesale Market', lat: 21.1539, lng: 79.1105 },
  { name: 'Manish Nagar Retail Hub', lat: 21.0912, lng: 79.0604 },
  { name: 'Sadar Express Dock', lat: 21.1612, lng: 79.0806 },
  { name: 'Civil Lines Corporate Park', lat: 21.1532, lng: 79.0699 },
  { name: 'Koradi Energy Depot', lat: 21.2468, lng: 79.0928 },
];

function haversineKm(lat1, lon1, lat2, lon2) {
  const toRad = (d) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Number((2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(2));
}

function classifyBatteryHealth(health = 90, soc = 70) {
  if (health < 75 || soc < 20) return 'critical';
  if (health < 88 || soc < 40) return 'moderate';
  return 'good';
}

function estimateRangeKm(v) {
  const cap = Number(v?.batteryCapacityKwh) || 40;
  const eff = Number(v?.efficiencyKmPerKwh) || 5.0;
  const soc = Number(v?.batteryPercent) || 0;
  const soh = Number(v?.batteryHealth) || 90;
  return Math.max(0, Math.round(cap * (soc / 100) * (soh / 100) * eff));
}

function getBatteryRecommendation(v) {
  const soc = Number(v?.batteryPercent) || 0;
  const soh = Number(v?.batteryHealth) || 90;
  if (soc < 20) return 'Urgent: Route to the nearest fast charging station immediately.';
  if (soh < 75) return 'Schedule battery diagnostics and cell balancing inspection.';
  if (soc < 40) return 'Plan a charging stop before accepting long-distance deliveries.';
  return 'Battery operating within normal parameters.';
}

function resolveCoords(name) {
  if (!name) return HUB_LOCATION;
  const lower = String(name).toLowerCase();
  const match = NAMED_LOCATIONS.find((l) => lower.includes(l.name.split(' ')[0].toLowerCase()));
  return match || HUB_LOCATION;
}

function rankStations(stations, lat, lng, batteryPercent = 40, capacityKwh = 42) {
  return stations
    .map((s) => {
      const distanceKm = haversineKm(lat, lng, s.lat, s.lng);
      const neededKwh = Math.max(2, ((85 - batteryPercent) / 100) * capacityKwh);
      const estimatedChargeMinutes = Math.max(
        10,
        Math.round((neededKwh / Math.max(s.chargingSpeedKw || 50, 10)) * 60)
      );
      const score = Math.round(
        Math.max(10, 100 - distanceKm * 3.5 + s.availablePoints * 4 + (s.status === 'available' ? 12 : -15))
      );
      return { ...s, distanceKm, estimatedChargeMinutes, score };
    })
    .sort((a, b) => b.score - a.score);
}

function sanitizeUser(u) {
  if (!u) return null;
  const { password, ...rest } = u;
  return rest;
}

function buildInitialDb() {
  return {
    companies: [
      {
        id: 'comp-1',
        name: 'Apex Green Logistics',
        adminName: 'Aarav Sharma',
        email: 'admin@evfleet.com',
        mobile: '9876543210',
        city: 'Nagpur',
        createdAt: daysAgo(120),
      },
    ],
    users: [
      {
        id: 'user-admin-1',
        role: 'admin',
        companyId: 'comp-1',
        name: 'Aarav Sharma',
        email: 'admin@evfleet.com',
        mobile: '9876543210',
        password: 'admin123',
        createdAt: daysAgo(120),
      },
      {
        id: 'user-drv-1',
        role: 'driver',
        companyId: 'comp-1',
        driverId: 'DRV-101',
        name: 'Rohan Deshmukh',
        mobile: '9811100101',
        email: 'rohan@evfleet.com',
        vehicleId: 'veh-1',
        password: 'driver123',
        createdAt: daysAgo(110),
      },
      {
        id: 'user-drv-2',
        role: 'driver',
        companyId: 'comp-1',
        driverId: 'DRV-102',
        name: 'Priya Nair',
        mobile: '9811100102',
        email: 'priya@evfleet.com',
        vehicleId: 'veh-2',
        password: 'driver123',
        createdAt: daysAgo(105),
      },
      {
        id: 'user-drv-3',
        role: 'driver',
        companyId: 'comp-1',
        driverId: 'DRV-103',
        name: 'Vikram Kulkarni',
        mobile: '9811100103',
        email: 'vikram@evfleet.com',
        vehicleId: 'veh-3',
        password: 'driver123',
        createdAt: daysAgo(98),
      },
      {
        id: 'user-drv-4',
        role: 'driver',
        companyId: 'comp-1',
        driverId: 'DRV-104',
        name: 'Sneha Patil',
        mobile: '9811100104',
        email: 'sneha@evfleet.com',
        vehicleId: 'veh-4',
        password: 'driver123',
        createdAt: daysAgo(90),
      },
    ],
    vehicles: [
      {
        id: 'veh-1',
        companyId: 'comp-1',
        plateNumber: 'MH-31-EV-1024',
        model: 'Tata Ace EV',
        driverId: 'DRV-101',
        driverName: 'Rohan Deshmukh',
        purchaseYear: 2024,
        batteryOriginal: true,
        batteryPurchaseDate: '2024-03-14',
        batteryCapacityKwh: 42,
        batteryPercent: 84,
        batteryHealth: 96,
        efficiencyKmPerKwh: 5.2,
        cycleCount: 185,
        status: 'on_delivery',
        currentLocation: { name: 'Dharampeth Fulfillment Point', lat: 21.1404, lng: 79.0612 },
        speedKmh: 38,
        destination: 'MIHAN SEZ Cargo Terminal',
        etaMinutes: 22,
        odometerKm: 18420,
        lastUpdated: hoursAgo(0.1),
        dataSource: 'simulated',
      },
      {
        id: 'veh-2',
        companyId: 'comp-1',
        plateNumber: 'MH-31-EV-1088',
        model: 'Mahindra Zor Grand',
        driverId: 'DRV-102',
        driverName: 'Priya Nair',
        purchaseYear: 2024,
        batteryOriginal: true,
        batteryPurchaseDate: '2024-05-22',
        batteryCapacityKwh: 40,
        batteryPercent: 92,
        batteryHealth: 98,
        efficiencyKmPerKwh: 5.4,
        cycleCount: 132,
        status: 'available',
        currentLocation: { name: 'Sitabuldi Central Hub', lat: 21.1458, lng: 79.0882 },
        speedKmh: 0,
        destination: null,
        etaMinutes: null,
        odometerKm: 11250,
        lastUpdated: hoursAgo(0.05),
        dataSource: 'simulated',
      },
      {
        id: 'veh-3',
        companyId: 'comp-1',
        plateNumber: 'MH-31-EV-2015',
        model: 'Euler HiLoad EV',
        driverId: 'DRV-103',
        driverName: 'Vikram Kulkarni',
        purchaseYear: 2022,
        batteryOriginal: false,
        batteryPurchaseDate: '2024-08-10',
        batteryCapacityKwh: 48,
        batteryPercent: 76,
        batteryHealth: 88,
        efficiencyKmPerKwh: 4.9,
        cycleCount: 410,
        status: 'available',
        currentLocation: { name: 'Civil Lines Corporate Park', lat: 21.1532, lng: 79.0699 },
        speedKmh: 0,
        destination: null,
        etaMinutes: null,
        odometerKm: 39640,
        lastUpdated: hoursAgo(0.15),
        dataSource: 'simulated',
      },
      {
        id: 'veh-4',
        companyId: 'comp-1',
        plateNumber: 'MH-31-EV-2041',
        model: 'Piaggio Ape E-Xtra',
        driverId: 'DRV-104',
        driverName: 'Sneha Patil',
        purchaseYear: 2023,
        batteryOriginal: true,
        batteryPurchaseDate: '2023-06-18',
        batteryCapacityKwh: 36,
        batteryPercent: 22,
        batteryHealth: 79,
        efficiencyKmPerKwh: 4.7,
        cycleCount: 365,
        status: 'charging',
        currentLocation: { name: 'Wardha Road Fast Charge Hub', lat: 21.1045, lng: 79.0681 },
        speedKmh: 0,
        destination: null,
        etaMinutes: 35,
        odometerKm: 28100,
        lastUpdated: hoursAgo(0.1),
        dataSource: 'simulated',
      },
    ],
    chargingStations: [
      { id: 'chg-1', name: 'Wardha Road Fast Charge Hub', location: 'Wardha Road, Near Airport South, Nagpur', lat: 21.1045, lng: 79.0681, availablePoints: 5, totalPoints: 8, chargingSpeedKw: 120, chargerType: 'DC Fast (CCS2)', pricePerKwh: 14.5, status: 'available', operatingHours: '24/7', dataSource: 'simulated' },
      { id: 'chg-2', name: 'Sadar Metro Charging Plaza', location: 'Residency Road, Sadar, Nagpur', lat: 21.1605, lng: 79.0789, availablePoints: 2, totalPoints: 6, chargingSpeedKw: 60, chargerType: 'DC Fast (CCS2)', pricePerKwh: 12.8, status: 'busy', operatingHours: '06:00 - 23:00', dataSource: 'simulated' },
      { id: 'chg-3', name: 'MIHAN Freight EV Depot', location: 'MIHAN SEZ Sector B, Nagpur', lat: 21.0612, lng: 79.0512, availablePoints: 7, totalPoints: 10, chargingSpeedKw: 150, chargerType: 'Ultra-Fast DC', pricePerKwh: 15.2, status: 'available', operatingHours: '24/7', dataSource: 'simulated' },
      { id: 'chg-4', name: 'Hingna Industrial Charge Point', location: 'MIDC Phase 2, Hingna Road, Nagpur', lat: 21.1021, lng: 78.9815, availablePoints: 0, totalPoints: 4, chargingSpeedKw: 50, chargerType: 'DC Standard', pricePerKwh: 11.9, status: 'full', operatingHours: '24/7', dataSource: 'simulated' },
      { id: 'chg-5', name: 'Kamptee Highway Green Station', location: 'NH-44, Kamptee Bypass, Nagpur', lat: 21.2145, lng: 79.1812, availablePoints: 4, totalPoints: 6, chargingSpeedKw: 90, chargerType: 'DC Fast (CCS2)', pricePerKwh: 13.5, status: 'available', operatingHours: '24/7', dataSource: 'simulated' },
      { id: 'chg-6', name: 'Sitabuldi Hub Depot Chargers', location: 'Central Avenue, Sitabuldi, Nagpur', lat: 21.1471, lng: 79.0865, availablePoints: 3, totalPoints: 6, chargingSpeedKw: 60, chargerType: 'DC Fast (CCS2)', pricePerKwh: 12.2, status: 'available', operatingHours: '24/7', dataSource: 'simulated' },
      { id: 'chg-7', name: 'Manish Nagar EV Park', location: 'Besa-Manish Nagar Road, Nagpur', lat: 21.0895, lng: 79.0631, availablePoints: 4, totalPoints: 5, chargingSpeedKw: 50, chargerType: 'AC + DC Combo', pricePerKwh: 11.5, status: 'available', operatingHours: '06:00 - 22:00', dataSource: 'simulated' },
      { id: 'chg-8', name: 'Itwari Commercial Grid Hub', location: 'Itwari Grain Market, Nagpur', lat: 21.1544, lng: 79.1135, availablePoints: 3, totalPoints: 6, chargingSpeedKw: 60, chargerType: 'DC Fast (CCS2)', pricePerKwh: 13.0, status: 'available', operatingHours: '24/7', dataSource: 'simulated' },
    ],
    deliveries: [
      {
        id: 'del-101',
        code: 'DLV-2041',
        companyId: 'comp-1',
        vehicleId: 'veh-1',
        vehiclePlate: 'MH-31-EV-1024',
        driverId: 'DRV-101',
        driverName: 'Rohan Deshmukh',
        pickupLocation: 'Sitabuldi Central Hub',
        pickupCoords: { lat: 21.1458, lng: 79.0882 },
        dropLocation: 'MIHAN SEZ Cargo Terminal',
        dropCoords: { lat: 21.0637, lng: 79.0488 },
        distanceKm: 13.4,
        priority: 'high',
        status: 'in_transit',
        cargoWeightKg: 420,
        estimatedEnergyKwh: 2.9,
        etaMinutes: 22,
        assignedAt: hoursAgo(2.2),
        pickedUpAt: hoursAgo(1.3),
        completedAt: null,
        notes: 'Temperature-sensitive medical supplies. Prioritize smooth acceleration.',
      },
      {
        id: 'del-102',
        code: 'DLV-2042',
        companyId: 'comp-1',
        vehicleId: 'veh-1',
        vehiclePlate: 'MH-31-EV-1024',
        driverId: 'DRV-101',
        driverName: 'Rohan Deshmukh',
        pickupLocation: 'Dharampeth Fulfillment Point',
        pickupCoords: { lat: 21.1404, lng: 79.0612 },
        dropLocation: 'Manish Nagar Retail Hub',
        dropCoords: { lat: 21.0912, lng: 79.0604 },
        distanceKm: 7.8,
        priority: 'medium',
        status: 'assigned',
        cargoWeightKg: 260,
        estimatedEnergyKwh: 1.7,
        etaMinutes: 18,
        assignedAt: hoursAgo(1.1),
        pickedUpAt: null,
        completedAt: null,
        notes: 'Standard retail cartons. Loading dock #4.',
      },
      {
        id: 'del-100',
        code: 'DLV-2039',
        companyId: 'comp-1',
        vehicleId: 'veh-1',
        vehiclePlate: 'MH-31-EV-1024',
        driverId: 'DRV-101',
        driverName: 'Rohan Deshmukh',
        pickupLocation: 'Sadar Express Dock',
        pickupCoords: { lat: 21.1612, lng: 79.0806 },
        dropLocation: 'Civil Lines Corporate Park',
        dropCoords: { lat: 21.1532, lng: 79.0699 },
        distanceKm: 4.1,
        priority: 'low',
        status: 'completed',
        cargoWeightKg: 180,
        estimatedEnergyKwh: 0.9,
        etaMinutes: 0,
        assignedAt: hoursAgo(5),
        pickedUpAt: hoursAgo(4.5),
        completedAt: hoursAgo(3.8),
        notes: 'Office stationery consignment.',
      },
    ],
    notifications: [
      {
        id: 'notif-1',
        targetRole: 'driver',
        driverId: 'DRV-101',
        title: 'Priority Route Active',
        message: 'DLV-2041 to MIHAN SEZ is active. Maintain smooth braking for optimal regen.',
        type: 'delivery',
        severity: 'warning',
        read: false,
        createdAt: hoursAgo(1.2),
      },
      {
        id: 'notif-2',
        targetRole: 'all',
        driverId: null,
        title: 'Off-Peak Charging Window',
        message: 'Lowest estimated tariffs are available between 00:00 and 06:00 at Nagpur hubs.',
        type: 'charging',
        severity: 'info',
        read: false,
        createdAt: hoursAgo(3),
      },
      {
        id: 'notif-3',
        targetRole: 'admin',
        driverId: null,
        title: 'Low Battery Alert',
        message: 'MH-31-EV-2041 (Sneha Patil) dropped below 25% and is now charging at Wardha Road Hub.',
        type: 'battery',
        severity: 'warning',
        read: false,
        createdAt: hoursAgo(0.4),
      },
    ],
    energyLogs: {
      daily: [
        { label: '04:00', consumptionKwh: 12, recoveredKwh: 2.1, deliveries: 2, utilization: 25 },
        { label: '08:00', consumptionKwh: 38, recoveredKwh: 5.4, deliveries: 7, utilization: 68 },
        { label: '12:00', consumptionKwh: 46, recoveredKwh: 6.9, deliveries: 11, utilization: 84 },
        { label: '16:00', consumptionKwh: 41, recoveredKwh: 6.1, deliveries: 9, utilization: 76 },
        { label: '20:00', consumptionKwh: 28, recoveredKwh: 3.8, deliveries: 5, utilization: 54 },
      ],
      weekly: [
        { label: 'Mon', consumptionKwh: 158, recoveredKwh: 22, deliveries: 34, utilization: 74 },
        { label: 'Tue', consumptionKwh: 164, recoveredKwh: 24, deliveries: 37, utilization: 78 },
        { label: 'Wed', consumptionKwh: 149, recoveredKwh: 21, deliveries: 31, utilization: 71 },
        { label: 'Thu', consumptionKwh: 171, recoveredKwh: 25, deliveries: 40, utilization: 82 },
        { label: 'Fri', consumptionKwh: 182, recoveredKwh: 27, deliveries: 44, utilization: 86 },
        { label: 'Sat', consumptionKwh: 138, recoveredKwh: 19, deliveries: 28, utilization: 64 },
        { label: 'Sun', consumptionKwh: 96, recoveredKwh: 14, deliveries: 18, utilization: 48 },
      ],
      monthly: [
        { label: 'Wk 1', consumptionKwh: 980, recoveredKwh: 140, deliveries: 212, utilization: 72 },
        { label: 'Wk 2', consumptionKwh: 1040, recoveredKwh: 154, deliveries: 229, utilization: 76 },
        { label: 'Wk 3', consumptionKwh: 1015, recoveredKwh: 148, deliveries: 221, utilization: 74 },
        { label: 'Wk 4', consumptionKwh: 1090, recoveredKwh: 162, deliveries: 245, utilization: 80 },
      ],
    },
    activities: [
      { id: 'act-1', title: 'DLV-2041 in transit', detail: 'MH-31-EV-1024 en route to MIHAN SEZ', type: 'delivery', createdAt: hoursAgo(1.2) },
      { id: 'act-2', title: 'Charging started', detail: 'MH-31-EV-2041 connected at Wardha Road Hub', type: 'charging', createdAt: hoursAgo(0.4) },
    ],
    settings: {
      lowBatteryThreshold: 25,
      criticalHealthThreshold: 75,
      minSafetyReservePercent: 15,
      defaultChargingTargetPercent: 85,
      mapProvider: 'openstreetmap',
      notificationsEnabled: true,
      emailAlerts: true,
      smsAlerts: false,
    },
  };
}

function loadDb() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.vehicles)) {
        return parsed;
      }
    }
  } catch {
    // ignore corrupt storage
  }
  const initial = buildInitialDb();
  saveDb(initial);
  return initial;
}

function saveDb(db) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(db));
  } catch {
    // ignore quota issues
  }
}

function makeError(message, status = 400) {
  const err = new Error(message);
  err.status = status;
  return err;
}

function makeToken(userId) {
  return `local-demo:${userId}`;
}

function getCurrentUser(db) {
  const token = localStorage.getItem('ev_fleet_token') || sessionStorage.getItem('ev_fleet_token') || '';
  if (!token.startsWith('local-demo:')) return null;
  const userId = token.slice('local-demo:'.length);
  return db.users.find((u) => u.id === userId) || null;
}

function parseBody(options) {
  if (!options?.body) return {};
  if (typeof options.body === 'string') {
    try {
      return JSON.parse(options.body);
    } catch {
      return {};
    }
  }
  return options.body;
}

export async function handleOfflineRequest(rawPath, options = {}) {
  const [pathOnly, queryString] = String(rawPath || '').split('?');
  const params = new URLSearchParams(queryString || '');
  const method = (options.method || 'GET').toUpperCase();
  const body = parseBody(options);
  const db = loadDb();

  // --- AUTH (demo-friendly: accepts any non-empty identifier & password) ---
  if (pathOnly === '/auth/login' && method === 'POST') {
    const { role, identifier, password } = body;
    const rawTrimmed = String(identifier || '').trim();
    if (!role || !rawTrimmed || !password) {
      throw makeError('Please enter both your account identifier and password.', 400);
    }
    const normalizedId = rawTrimmed.toLowerCase();
    const digits = rawTrimmed.replace(/\D/g, '');
    const normMob = digits.length >= 10 ? digits.slice(-10) : digits;
    const uMob = (m) => {
      const d = String(m || '').replace(/\D/g, '');
      return d.length >= 10 ? d.slice(-10) : d;
    };

    let user = null;
    if (role === 'admin') {
      user = db.users.find(
        (u) =>
          u.role === 'admin' &&
          ((u.email && u.email.toLowerCase() === normalizedId) || (normMob.length >= 10 && uMob(u.mobile) === normMob))
      );
      if (!user) {
        const primary = db.companies[0] || { id: 'comp-1', name: 'SankalpEV Demo Logistics' };
        user = {
          id: `user-admin-demo`,
          role: 'admin',
          companyId: primary.id,
          name: rawTrimmed.includes('@') ? rawTrimmed.split('@')[0] : rawTrimmed,
          email: rawTrimmed.includes('@') ? rawTrimmed : 'admin@sankalpev.demo',
          mobile: normMob.length >= 10 ? normMob : '9876543210',
          password: String(password),
          createdAt: new Date().toISOString(),
        };
        const idx = db.users.findIndex((u) => u.id === user.id);
        if (idx >= 0) db.users[idx] = user;
        else db.users.push(user);
        saveDb(db);
      }
    } else {
      user = db.users.find(
        (u) =>
          u.role === 'driver' &&
          ((u.driverId && u.driverId.toLowerCase() === normalizedId) || (normMob.length >= 10 && uMob(u.mobile) === normMob))
      );
      if (!user) {
        // Use DRV-101's assigned vehicle, delivery & authority alerts so every feature works right away
        const template = db.users.find((u) => u.role === 'driver' && u.driverId === 'DRV-101') || db.users.find((u) => u.role === 'driver');
        if (template) {
          user = {
            ...template,
            name: normMob.length >= 10 ? `Driver (${normMob.slice(-4)})` : rawTrimmed,
            mobile: normMob.length >= 10 ? normMob : template.mobile,
          };
          const idx = db.users.findIndex((u) => u.id === template.id);
          if (idx >= 0) db.users[idx] = user;
          saveDb(db);
        } else {
          user = {
            id: 'user-drv-1',
            role: 'driver',
            companyId: 'comp-1',
            driverId: 'DRV-101',
            name: rawTrimmed,
            mobile: normMob || '9811100101',
            email: 'driver@sankalpev.demo',
            vehicleId: db.vehicles[0]?.id || 'veh-1',
            password: String(password),
            createdAt: new Date().toISOString(),
          };
          db.users.push(user);
          saveDb(db);
        }
      }
    }

    const company = db.companies.find((c) => c.id === user.companyId) || db.companies[0] || null;
    return { token: makeToken(user.id), user: sanitizeUser(user), company, offlineMode: true };
  }

  if (pathOnly === '/auth/register-company' && method === 'POST') {
    const { fullName, email, mobile, companyName, password, vehicles } = body;
    if (!fullName?.trim() || !email?.trim() || !mobile?.trim() || !companyName?.trim()) {
      throw makeError('Full Name, Email, Mobile Number, and Company Name are required.', 400);
    }
    if (!Array.isArray(vehicles) || vehicles.length === 0) {
      throw makeError('Please register at least one electric vehicle.', 400);
    }
    const normalizedEmail = email.trim().toLowerCase();
    const cleanedMobile = String(mobile).replace(/\D/g, '');
    const existingAdminIdx = db.users.findIndex((u) => u.role === 'admin' && u.email?.toLowerCase() === normalizedEmail);
    if (existingAdminIdx >= 0) {
      db.users.splice(existingAdminIdx, 1);
    }

    const stamp = Date.now();
    const companyId = `comp-${stamp}`;
    const adminId = `user-admin-${stamp}`;
    const adminPassword = password && String(password).length >= 6 ? String(password) : 'admin123';

    const company = {
      id: companyId,
      name: companyName.trim(),
      adminName: fullName.trim(),
      email: normalizedEmail,
      mobile: cleanedMobile,
      city: 'Nagpur',
      createdAt: new Date().toISOString(),
    };
    const adminUser = {
      id: adminId,
      role: 'admin',
      companyId,
      name: fullName.trim(),
      email: normalizedEmail,
      mobile: cleanedMobile,
      password: adminPassword,
      createdAt: new Date().toISOString(),
    };
    db.companies.push(company);
    db.users.push(adminUser);

    const createdVehicles = [];
    const generatedDrivers = [];
    const baseNum = 200 + db.users.filter((u) => u.role === 'driver').length;

    vehicles.forEach((raw, i) => {
      const vehId = `veh-${stamp}-${i + 1}`;
      const driverId = `DRV-${baseNum + i + 1}`;
      const isOriginal = raw.batteryOriginal !== false;
      const cap = Number(raw.batteryCapacityKwh) > 0 ? Number(raw.batteryCapacityKwh) : 42;
      const veh = {
        id: vehId,
        companyId,
        plateNumber: String(raw.plateNumber || `EV-${i + 1}`).trim().toUpperCase(),
        manufacturer: raw.manufacturer || '',
        model: raw.model || 'Electric Cargo Van',
        vehicleClass: raw.vehicleClass || '',
        logisticsUse: raw.logisticsUse || '',
        claimedRangeKm: raw.claimedRangeKm ?? null,
        payloadKg: raw.payloadKg ?? null,
        gvwKg: raw.gvwKg ?? null,
        maxSpeedKmph: raw.maxSpeedKmph ?? null,
        motorPowerKw: raw.motorPowerKw ?? null,
        chargingTimeHours: raw.chargingTimeHours ?? null,
        driverId,
        driverName: String(raw.driverName || `Driver ${i + 1}`).trim(),
        purchaseYear: Number(raw.purchaseYear) || new Date().getFullYear(),
        batteryOriginal: isOriginal,
        batteryPurchaseDate: isOriginal ? `${raw.purchaseYear || new Date().getFullYear()}-01-15` : raw.batteryPurchaseDate,
        batteryCapacityKwh: cap,
        batteryPercent: Math.max(60, 92 - i * 6),
        batteryHealth: 95,
        efficiencyKmPerKwh: 5.0,
        cycleCount: 40,
        status: 'available',
        currentLocation: { ...HUB_LOCATION },
        speedKmh: 0,
        destination: null,
        etaMinutes: null,
        odometerKm: 1200,
        lastUpdated: new Date().toISOString(),
        dataSource: 'simulated',
      };
      const drvUser = {
        id: `user-drv-${stamp}-${i + 1}`,
        role: 'driver',
        companyId,
        driverId,
        name: veh.driverName,
        mobile: `98000${String(10000 + baseNum + i).slice(-5)}`,
        email: `${driverId.toLowerCase()}@local.sankalpev`,
        vehicleId: vehId,
        password: 'driver123',
        createdAt: new Date().toISOString(),
      };
      db.vehicles.push(veh);
      db.users.push(drvUser);
      createdVehicles.push(veh);
      generatedDrivers.push({
        driverId,
        driverName: drvUser.name,
        plateNumber: veh.plateNumber,
        tempPassword: 'driver123',
      });
    });

    db.notifications.unshift({
      id: `notif-${stamp}`,
      targetRole: 'admin',
      driverId: null,
      title: 'Fleet Registered (On-Device)',
      message: `${company.name} registered with ${createdVehicles.length} vehicle(s) in on-device mode.`,
      type: 'system',
      severity: 'info',
      read: false,
      createdAt: new Date().toISOString(),
    });
    saveDb(db);

    return {
      token: makeToken(adminUser.id),
      user: sanitizeUser(adminUser),
      company,
      vehicles: createdVehicles,
      generatedDrivers,
      adminPasswordNote: password ? undefined : 'Default password set to admin123 (stored locally on this device).',
      offlineMode: true,
    };
  }

  if (pathOnly === '/auth/forgot-password' && method === 'POST') {
    return {
      message: 'On-device demo mode: use admin123 (Logistics Admin) or driver123 (Delivery Partner).',
    };
  }

  if (pathOnly === '/locations') {
    return { locations: NAMED_LOCATIONS, hub: HUB_LOCATION };
  }

  // Protected endpoints
  const user = getCurrentUser(db);
  if (!user) throw makeError('Session expired. Please log in again.', 401);

  if (pathOnly === '/auth/me') {
    const company = db.companies.find((c) => c.id === user.companyId) || null;
    const vehicle = user.vehicleId ? db.vehicles.find((v) => v.id === user.vehicleId) || null : null;
    return { user: sanitizeUser(user), company, vehicle, offlineMode: true };
  }

  // --- DRIVER ---
  if (pathOnly === '/driver/dashboard') {
    const vehicle =
      db.vehicles.find((v) => v.id === user.vehicleId) ||
      db.vehicles.find((v) => v.driverId === user.driverId) ||
      db.vehicles[0] ||
      null;
    const myDeliveries = db.deliveries
      .filter((d) => d.driverId === user.driverId)
      .sort((a, b) => new Date(b.assignedAt || 0) - new Date(a.assignedAt || 0));
    const activeDelivery =
      myDeliveries.find((d) => ['in_transit', 'picked_up', 'assigned'].includes(d.status)) || null;
    const unreadNotifications = db.notifications.filter(
      (n) => !n.read && (n.targetRole === 'all' || (n.targetRole === 'driver' && n.driverId === user.driverId))
    ).length;
    const nearbyStations = vehicle
      ? rankStations(db.chargingStations, vehicle.currentLocation.lat, vehicle.currentLocation.lng, vehicle.batteryPercent, vehicle.batteryCapacityKwh).slice(0, 3)
      : [];

    return {
      driver: sanitizeUser(user),
      vehicle: vehicle
        ? {
            ...vehicle,
            estimatedRangeKm: estimateRangeKm(vehicle),
            batteryStatus: classifyBatteryHealth(vehicle.batteryHealth, vehicle.batteryPercent),
            recommendation: getBatteryRecommendation(vehicle),
          }
        : null,
      stats: {
        todayDeliveries: myDeliveries.length,
        completedDeliveries: myDeliveries.filter((d) => d.status === 'completed').length,
        pendingDeliveries: myDeliveries.filter((d) => d.status !== 'completed').length,
        unreadNotifications,
      },
      activeDelivery,
      deliveries: myDeliveries,
      nearbyStations,
      dataSource: 'simulated',
      offlineMode: true,
    };
  }

  if (pathOnly === '/driver/profile') {
    const vehicle =
      db.vehicles.find((v) => v.id === user.vehicleId) ||
      db.vehicles.find((v) => v.driverId === user.driverId) ||
      null;
    const company = db.companies.find((c) => c.id === user.companyId) || null;
    const deliveryHistory = db.deliveries
      .filter((d) => d.driverId === user.driverId)
      .sort((a, b) => new Date(b.assignedAt || 0) - new Date(a.assignedAt || 0));
    return { driver: sanitizeUser(user), company, vehicle, deliveryHistory, offlineMode: true };
  }

  // --- CHARGING STATIONS ---
  if (pathOnly === '/charging-stations') {
    const lat = Number(params.get('lat')) || HUB_LOCATION.lat;
    const lng = Number(params.get('lng')) || HUB_LOCATION.lng;
    const soc = Number(params.get('batteryPercent')) || 40;
    const cap = Number(params.get('capacityKwh')) || 42;
    return { stations: rankStations(db.chargingStations, lat, lng, soc, cap), dataSource: 'simulated' };
  }

  // --- DELIVERIES STATUS ---
  const statusMatch = pathOnly.match(/^\/deliveries\/([^/]+)\/status$/);
  if (statusMatch && method === 'PATCH') {
    const del = db.deliveries.find((d) => d.id === statusMatch[1]);
    if (!del) throw makeError('Delivery not found.', 404);
    del.status = body.status || del.status;
    if (del.status === 'picked_up' && !del.pickedUpAt) del.pickedUpAt = new Date().toISOString();
    if (del.status === 'completed') {
      del.completedAt = new Date().toISOString();
      del.etaMinutes = 0;
    }
    saveDb(db);
    return { delivery: del };
  }

  // --- NOTIFICATIONS ---
  if (pathOnly === '/notifications' && method === 'GET') {
    const list = db.notifications
      .filter((n) => {
        if (user.role === 'admin') return n.targetRole === 'admin' || n.targetRole === 'all' || params.get('all') === 'true';
        return n.targetRole === 'all' || (n.targetRole === 'driver' && n.driverId === user.driverId);
      })
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return { notifications: list };
  }

  if (pathOnly === '/notifications' && method === 'POST') {
    const notif = {
      id: `notif-${Date.now()}`,
      targetRole: body.targetRole || 'driver',
      driverId: body.targetRole === 'driver' ? body.driverId || null : null,
      title: String(body.title || 'Update').trim(),
      message: String(body.message || '').trim(),
      type: body.type || 'instruction',
      severity: body.severity || 'info',
      read: false,
      createdAt: new Date().toISOString(),
    };
    db.notifications.unshift(notif);
    saveDb(db);
    return { notification: notif };
  }

  const readMatch = pathOnly.match(/^\/notifications\/([^/]+)\/read$/);
  if (readMatch && method === 'PATCH') {
    const notif = db.notifications.find((n) => n.id === readMatch[1]);
    if (notif) {
      notif.read = true;
      saveDb(db);
    }
    return { notification: notif || null };
  }

  // --- ADMIN / FLEET ---
  const scopedVehicles = db.vehicles.filter((v) => v.companyId === user.companyId);
  const vehicles = scopedVehicles.length ? scopedVehicles : db.vehicles;

  if (pathOnly === '/vehicles' && method === 'GET') {
    return {
      vehicles: vehicles.map((v) => ({
        ...v,
        estimatedRangeKm: estimateRangeKm(v),
        batteryStatus: classifyBatteryHealth(v.batteryHealth, v.batteryPercent),
      })),
    };
  }

  if (pathOnly === '/vehicles' && method === 'POST') {
    const stamp = Date.now();
    const driverId = `DRV-${200 + db.users.filter((u) => u.role === 'driver').length + 1}`;
    const veh = {
      id: `veh-${stamp}`,
      companyId: user.companyId,
      plateNumber: String(body.plateNumber || 'MH-31-EV-NEW').trim().toUpperCase(),
      manufacturer: body.manufacturer || '',
      model: body.model || 'Electric Cargo Van',
      driverId,
      driverName: String(body.driverName || 'Assigned Driver').trim(),
      purchaseYear: Number(body.purchaseYear) || new Date().getFullYear(),
      batteryOriginal: body.batteryOriginal !== false,
      batteryPurchaseDate: body.batteryPurchaseDate || new Date().toISOString().slice(0, 10),
      batteryCapacityKwh: Number(body.batteryCapacityKwh) || 42,
      batteryPercent: 90,
      batteryHealth: 96,
      efficiencyKmPerKwh: 5.0,
      cycleCount: 10,
      status: 'available',
      currentLocation: { ...HUB_LOCATION },
      speedKmh: 0,
      destination: null,
      etaMinutes: null,
      odometerKm: 500,
      lastUpdated: new Date().toISOString(),
      dataSource: 'simulated',
    };
    db.vehicles.push(veh);
    db.users.push({
      id: `user-drv-${stamp}`,
      role: 'driver',
      companyId: user.companyId,
      driverId,
      name: veh.driverName,
      mobile: `98000${String(stamp).slice(-5)}`,
      email: `${driverId.toLowerCase()}@local.sankalpev`,
      vehicleId: veh.id,
      password: 'driver123',
      createdAt: new Date().toISOString(),
    });
    saveDb(db);
    return { vehicle: veh, driverCredentials: { driverId, tempPassword: 'driver123' } };
  }

  const vehMatch = pathOnly.match(/^\/vehicles\/([^/]+)$/);
  if (vehMatch && method === 'DELETE') {
    db.vehicles = db.vehicles.filter((v) => v.id !== vehMatch[1]);
    saveDb(db);
    return { deleted: true };
  }

  if (pathOnly === '/tracking') {
    return {
      vehicles: vehicles.map((v) => ({
        ...v,
        estimatedRangeKm: estimateRangeKm(v),
        batteryStatus: classifyBatteryHealth(v.batteryHealth, v.batteryPercent),
      })),
      dataSource: 'simulated',
    };
  }

  if (pathOnly === '/battery/health') {
    const mapped = vehicles.map((v) => ({
      ...v,
      estimatedRangeKm: estimateRangeKm(v),
      batteryStatus: classifyBatteryHealth(v.batteryHealth, v.batteryPercent),
      recommendation: getBatteryRecommendation(v),
    }));
    const alerts = mapped
      .filter((v) => v.batteryStatus !== 'good')
      .map((v) => ({
        vehicleId: v.id,
        plateNumber: v.plateNumber,
        severity: v.batteryStatus === 'critical' ? 'critical' : 'warning',
        message: v.recommendation,
      }));
    return {
      vehicles: mapped,
      alerts,
      summary: {
        total: mapped.length,
        good: mapped.filter((v) => v.batteryStatus === 'good').length,
        moderate: mapped.filter((v) => v.batteryStatus === 'moderate').length,
        critical: mapped.filter((v) => v.batteryStatus === 'critical').length,
        avgHealth: mapped.length ? Math.round(mapped.reduce((s, v) => s + v.batteryHealth, 0) / mapped.length) : 0,
        avgCharge: mapped.length ? Math.round(mapped.reduce((s, v) => s + v.batteryPercent, 0) / mapped.length) : 0,
      },
      dataSource: 'simulated',
    };
  }

  if (pathOnly === '/dashboard/overview') {
    const totalVehicles = vehicles.length;
    const totalEnergyConsumption = Number(db.energyLogs.daily.reduce((s, i) => s + i.consumptionKwh, 0).toFixed(1));
    const regenRecoveredKwh = Number(db.energyLogs.daily.reduce((s, i) => s + (i.recoveredKwh || 0), 0).toFixed(1));
    const totalCap = vehicles.reduce((s, v) => s + (Number(v.batteryCapacityKwh) || 40), 0);
    const batteryBuckets = { good: 0, moderate: 0, critical: 0 };
    vehicles.forEach((v) => {
      batteryBuckets[classifyBatteryHealth(v.batteryHealth, v.batteryPercent)] += 1;
    });
    const effPerVeh = vehicles.map((v) => ({
      vehicleId: v.id,
      plateNumber: v.plateNumber,
      model: v.model,
      efficiencyPct: Math.min(95, Math.max(82, Math.round(84 + ((v.batteryHealth || 85) - 60) * 0.25))),
    }));
    const avgEff = effPerVeh.length
      ? Number((effPerVeh.reduce((s, e) => s + e.efficiencyPct, 0) / effPerVeh.length).toFixed(1))
      : 90;
    const energyByVehicle = vehicles
      .map((v) => ({
        vehicleId: v.id,
        plateNumber: v.plateNumber,
        model: v.model,
        kWhPer100km: Number((100 / Math.max(v.efficiencyKmPerKwh || 5, 2.5)).toFixed(1)),
        kWh: Number(((v.batteryCapacityKwh || 40) * ((100 - (v.batteryPercent || 70)) / 100)).toFixed(1)),
        deliveries: db.deliveries.filter((d) => d.vehicleId === v.id).length,
      }))
      .sort((a, b) => a.kWhPer100km - b.kWhPer100km);
    const maxK = energyByVehicle.length ? Math.max(...energyByVehicle.map((r) => r.kWhPer100km)) : 0;

    return {
      summary: {
        totalVehicles,
        availableVehicles: vehicles.filter((v) => v.status === 'available').length,
        onDeliveryVehicles: vehicles.filter((v) => v.status === 'on_delivery').length,
        chargingVehicles: vehicles.filter((v) => v.status === 'charging').length,
        maintenanceVehicles: vehicles.filter((v) => v.status === 'maintenance').length,
        totalEnergyConsumption,
        regenRecoveredKwh,
        batteryUtilization: totalCap ? Math.min(100, Math.round((totalEnergyConsumption / totalCap) * 100)) : 0,
        chargingEfficiency: avgEff,
        avgBatteryPercent: totalVehicles ? Math.round(vehicles.reduce((s, v) => s + v.batteryPercent, 0) / totalVehicles) : 0,
        avgBatteryHealth: totalVehicles ? Math.round(vehicles.reduce((s, v) => s + v.batteryHealth, 0) / totalVehicles) : 0,
        unreadAlerts: db.notifications.filter((n) => !n.read).length,
      },
      statusDistribution: [
        { name: 'Available', value: vehicles.filter((v) => v.status === 'available').length, color: '#10B981' },
        { name: 'On Delivery', value: vehicles.filter((v) => v.status === 'on_delivery').length, color: '#0EA5E9' },
        { name: 'Charging', value: vehicles.filter((v) => v.status === 'charging').length, color: '#F59E0B' },
        { name: 'Maintenance', value: vehicles.filter((v) => v.status === 'maintenance').length, color: '#EF4444' },
      ],
      batteryOverview: {
        ...batteryBuckets,
        avgHealth: totalVehicles ? Math.round(vehicles.reduce((s, v) => s + v.batteryHealth, 0) / totalVehicles) : 0,
        avgCharge: totalVehicles ? Math.round(vehicles.reduce((s, v) => s + v.batteryPercent, 0) / totalVehicles) : 0,
      },
      chargingEfficiency: { average: avgEff, perVehicle: effPerVeh, isSimulated: true },
      energyByVehicle: energyByVehicle.map((r) => ({ ...r, isLeastEfficient: energyByVehicle.length > 1 && r.kWhPer100km === maxK })),
      chargingSchedule: vehicles.map((v, i) => ({
        vehicleId: v.id,
        plateNumber: v.plateNumber,
        driverName: v.driverName,
        status: v.status,
        batteryPercent: v.batteryPercent,
        startHour: v.status === 'charging' ? new Date().getHours() : 1 + (i % 4),
        durationHours: 2.0,
        stationName: v.currentLocation?.name || HUB_LOCATION.name,
        period: v.status === 'charging' ? 'active' : v.batteryPercent < 35 ? 'priority' : 'off_peak',
      })),
      energyLogs: db.energyLogs,
      dailyEnergy: db.energyLogs.daily,
      weeklyUtilization: db.energyLogs.weekly,
      sparks: {
        energy: db.energyLogs.daily.map((d) => d.consumptionKwh),
        utilization: db.energyLogs.weekly.map((w) => w.utilization),
        efficiency: effPerVeh.map((e) => e.efficiencyPct),
        deliveries: db.energyLogs.daily.map((d) => d.deliveries),
      },
      trends: { energy: -4.2, batteryUtilization: 3.1, chargingEfficiency: 1.4, available: 0 },
      deliveryStats: {
        total: db.deliveries.length,
        completed: db.deliveries.filter((d) => d.status === 'completed').length,
        inTransit: db.deliveries.filter((d) => d.status === 'in_transit').length,
        pickedUp: db.deliveries.filter((d) => d.status === 'picked_up').length,
        assigned: db.deliveries.filter((d) => d.status === 'assigned').length,
        pending: db.deliveries.filter((d) => d.status === 'pending').length,
      },
      recentActivities: db.activities.slice(0, 8),
      dataSource: 'simulated',
      offlineMode: true,
    };
  }

  if (pathOnly === '/deliveries/recommend' && method === 'POST') {
    const p = resolveCoords(body.pickupLocation);
    const d = resolveCoords(body.dropLocation);
    const dist = Math.max(2, haversineKm(p.lat, p.lng, d.lat, d.lng));
    const recommendations = vehicles
      .map((v) => ({
        vehicle: v,
        estimatedRangeKm: estimateRangeKm(v),
        estimatedEnergyKwh: Number((dist / (v.efficiencyKmPerKwh || 5)).toFixed(1)),
        score: Math.round((v.batteryPercent || 50) * 0.5 + (v.batteryHealth || 80) * 0.3 + (v.status === 'available' ? 20 : 0)),
        reasons: [
          `Battery at ${v.batteryPercent}% (${estimateRangeKm(v)} km est. range)`,
          v.status === 'available' ? 'Currently available at hub' : `Status: ${v.status}`,
        ],
      }))
      .sort((a, b) => b.score - a.score);
    return { distanceKm: dist, recommendations };
  }

  if (pathOnly === '/deliveries' && method === 'POST') {
    const v = db.vehicles.find((x) => x.id === body.vehicleId) || vehicles[0];
    const p = resolveCoords(body.pickupLocation);
    const d = resolveCoords(body.dropLocation);
    const dist = Math.max(2, haversineKm(p.lat, p.lng, d.lat, d.lng));
    const delivery = {
      id: `del-${Date.now()}`,
      code: `DLV-${Math.floor(2100 + Math.random() * 800)}`,
      companyId: user.companyId,
      vehicleId: v.id,
      vehiclePlate: v.plateNumber,
      driverId: v.driverId,
      driverName: v.driverName,
      pickupLocation: body.pickupLocation || p.name,
      pickupCoords: { lat: p.lat, lng: p.lng },
      dropLocation: body.dropLocation || d.name,
      dropCoords: { lat: d.lat, lng: d.lng },
      distanceKm: dist,
      priority: body.priority || 'medium',
      status: 'assigned',
      cargoWeightKg: Number(body.cargoWeightKg) || 250,
      estimatedEnergyKwh: Number((dist / (v.efficiencyKmPerKwh || 5)).toFixed(1)),
      etaMinutes: Math.max(10, Math.round((dist / 28) * 60)),
      assignedAt: new Date().toISOString(),
      pickedUpAt: null,
      completedAt: null,
      notes: body.notes || '',
    };
    db.deliveries.unshift(delivery);
    v.status = 'on_delivery';
    v.destination = delivery.dropLocation;
    saveDb(db);
    return { delivery };
  }

  if (pathOnly === '/routes/optimize' && method === 'POST') {
    const v = db.vehicles.find((x) => x.id === body.vehicleId) || vehicles[0];
    const p = resolveCoords(body.pickupLocation);
    const d = resolveCoords(body.dropLocation);
    const dist = Math.max(3, haversineKm(p.lat, p.lng, d.lat, d.lng));
    const soc = Number(body.currentBatteryPercent ?? v.batteryPercent ?? 70);
    const energy = Number((dist / (v.efficiencyKmPerKwh || 5)).toFixed(1));
    const endSoc = Math.max(5, Math.round(soc - (energy / (v.batteryCapacityKwh || 40)) * 100));
    const coords = [
      [p.lat, p.lng],
      [(p.lat + d.lat) / 2 + 0.008, (p.lng + d.lng) / 2 - 0.006],
      [d.lat, d.lng],
    ];
    return {
      recommendedRoute: {
        id: 'eco-1',
        name: 'Energy-Optimal Corridor',
        distanceKm: dist,
        estimatedTimeMinutes: Math.round((dist / 30) * 60),
        estimatedEnergyKwh: energy,
        batteryAfterTripPercent: endSoc,
        chargingRequired: endSoc < 20,
        coordinates: coords,
      },
      alternativeRoutes: [
        {
          id: 'fast-1',
          name: 'Direct Arterial Route',
          distanceKm: Number((dist * 1.06).toFixed(1)),
          estimatedTimeMinutes: Math.max(8, Math.round((dist / 35) * 60)),
          estimatedEnergyKwh: Number((energy * 1.12).toFixed(1)),
          batteryAfterTripPercent: Math.max(4, endSoc - 3),
          chargingRequired: endSoc - 3 < 20,
          coordinates: [
            [p.lat, p.lng],
            [(p.lat + d.lat) / 2 - 0.006, (p.lng + d.lng) / 2 + 0.008],
            [d.lat, d.lng],
          ],
        },
      ],
      recommendedChargingStops: endSoc < 25 ? rankStations(db.chargingStations, d.lat, d.lng, endSoc, v.batteryCapacityKwh).slice(0, 2) : [],
      dataSource: 'simulated',
    };
  }

  if (pathOnly === '/settings' && method === 'GET') {
    const company = db.companies.find((c) => c.id === user.companyId) || db.companies[0];
    return { settings: db.settings, company, storageMode: 'on-device demo' };
  }

  if (pathOnly === '/settings' && method === 'PUT') {
    db.settings = { ...db.settings, ...body };
    saveDb(db);
    return { settings: db.settings, saved: true };
  }

  throw makeError(`Endpoint not available in on-device demo mode: ${pathOnly}`, 404);
}
