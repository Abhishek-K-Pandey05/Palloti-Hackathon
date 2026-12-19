import express from 'express';
import bcrypt from 'bcryptjs';
import { getDb, saveStore, syncCollectionToMongo, pushActivity, getStoreMode } from '../data/store.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import {
  classifyBatteryHealth,
  estimateRangeKm,
  getBatteryRecommendation,
  haversineKm,
  optimizeRoutes,
  recommendChargingStations,
  recommendVehicles,
  resolveCoords,
} from '../services/optimization.js';
import { HUB_LOCATION, NAMED_LOCATIONS } from '../data/seedData.js';

const router = express.Router();

function getScopedVehicles(user) {
  const all = getDb().vehicles;
  const scoped = all.filter((v) => v.companyId === user.companyId);
  return scoped.length ? scoped : all;
}

function getScopedDeliveries(user) {
  const all = getDb().deliveries;
  const scoped = all.filter((d) => d.companyId === user.companyId);
  return scoped.length ? scoped : all;
}

// Public reference locations for pickers
router.get('/locations', (req, res) => {
  res.json({ locations: NAMED_LOCATIONS, hub: HUB_LOCATION });
});

// All remaining routes require authentication
router.use(requireAuth);

// GET /api/dashboard/overview
router.get('/dashboard/overview', requireRole('admin'), (req, res) => {
  const db = getDb();
  const vehicles = getScopedVehicles(req.user);
  const deliveries = getScopedDeliveries(req.user);

  const totalVehicles = vehicles.length;
  const availableVehicles = vehicles.filter((v) => v.status === 'available').length;
  const onDeliveryVehicles = vehicles.filter((v) => v.status === 'on_delivery').length;
  const chargingVehicles = vehicles.filter((v) => v.status === 'charging').length;
  const maintenanceVehicles = vehicles.filter((v) => v.status === 'maintenance').length;

  const totalEnergyConsumption = Number(
    db.energyLogs.daily.reduce((sum, item) => sum + item.consumptionKwh, 0).toFixed(1)
  );

  const batteryBuckets = { good: 0, moderate: 0, critical: 0 };
  vehicles.forEach((v) => {
    const status = classifyBatteryHealth(v.batteryHealth, v.batteryPercent);
    batteryBuckets[status] += 1;
  });

  const avgBatteryPercent = totalVehicles
    ? Math.round(vehicles.reduce((s, v) => s + v.batteryPercent, 0) / totalVehicles)
    : 0;
  const avgBatteryHealth = totalVehicles
    ? Math.round(vehicles.reduce((s, v) => s + v.batteryHealth, 0) / totalVehicles)
    : 0;

  const statusDistribution = [
    { name: 'Available', value: availableVehicles, color: '#10B981' },
    { name: 'On Delivery', value: onDeliveryVehicles, color: '#0EA5E9' },
    { name: 'Charging', value: chargingVehicles, color: '#F59E0B' },
    { name: 'Maintenance', value: maintenanceVehicles, color: '#EF4444' },
  ];

  const deliveryStats = {
    total: deliveries.length,
    completed: deliveries.filter((d) => d.status === 'completed').length,
    inTransit: deliveries.filter((d) => d.status === 'in_transit').length,
    pickedUp: deliveries.filter((d) => d.status === 'picked_up').length,
    assigned: deliveries.filter((d) => d.status === 'assigned').length,
    pending: deliveries.filter((d) => d.status === 'pending').length,
  };

  const unreadAlerts = db.notifications.filter(
    (n) => (n.targetRole === 'admin' || n.targetRole === 'all') && !n.read
  ).length;

  // Battery utilization: daily fleet energy consumed relative to total fleet pack capacity
  const totalPackCapacityKwh = vehicles.reduce(
    (sum, v) => sum + (Number(v.batteryCapacityKwh) || 40),
    0
  );
  const batteryUtilization = totalPackCapacityKwh
    ? Math.min(100, Math.round((totalEnergyConsumption / totalPackCapacityKwh) * 100))
    : 0;

  // Simulated charging efficiency derived from batteryHealth & pack age (energy into battery / energy from charger)
  const chargingEffPerVehicle = vehicles.map((v) => {
    const eff = Math.min(
      95,
      Math.max(82, Math.round(84 + ((v.batteryHealth || 85) - 60) * 0.25))
    );
    return {
      vehicleId: v.id,
      plateNumber: v.plateNumber,
      model: v.model,
      efficiencyPct: eff,
    };
  });
  const chargingEfficiencyAvg = chargingEffPerVehicle.length
    ? Number(
        (
          chargingEffPerVehicle.reduce((s, r) => s + r.efficiencyPct, 0) /
          chargingEffPerVehicle.length
        ).toFixed(1)
      )
    : 90;

  // Energy by vehicle (kWh per 100 km — lower is better), sorted most -> least efficient
  const energyByVehicleRaw = vehicles.map((v) => {
    const vehDeliveries = deliveries.filter((d) => d.vehicleId === v.id);
    const kWhPer100km = Number(
      (100 / Math.max(Number(v.efficiencyKmPerKwh) || 4.8, 2.5)).toFixed(1)
    );
    const deliveryKwh = vehDeliveries.reduce(
      (s, d) => s + (Number(d.estimatedEnergyKwh) || 0),
      0
    );
    const derivedDailyKwh =
      deliveryKwh > 0
        ? Number(deliveryKwh.toFixed(1))
        : Number(((v.batteryCapacityKwh || 40) * ((100 - (v.batteryPercent || 70)) / 100)).toFixed(1));
    return {
      vehicleId: v.id,
      plateNumber: v.plateNumber,
      model: v.model,
      kWhPer100km,
      kWh: derivedDailyKwh,
      deliveries: vehDeliveries.length,
    };
  });
  energyByVehicleRaw.sort((a, b) => a.kWhPer100km - b.kWhPer100km);
  const maxKwhPer100 =
    energyByVehicleRaw.length > 0
      ? Math.max(...energyByVehicleRaw.map((r) => r.kWhPer100km))
      : 0;
  const energyByVehicle = energyByVehicleRaw.map((r) => ({
    ...r,
    isLeastEfficient: energyByVehicleRaw.length > 1 && r.kWhPer100km === maxKwhPer100,
  }));

  // 24-hour simulated charging schedule derived from each vehicle's status & battery level
  const currentHour = new Date().getHours();
  const chargingStationsList = db.chargingStations || [];
  const chargingSchedule = vehicles.map((v, idx) => {
    const defaultHub =
      chargingStationsList[idx % Math.max(chargingStationsList.length, 1)]?.name ||
      'Sitabuldi Central Hub';
    const isChargingNow = v.status === 'charging';
    const isLow = (v.batteryPercent ?? 50) < 35;
    const isMaint = v.status === 'maintenance';

    let startHour = 1 + (idx % 4); // off-peak overnight slot
    let durationHours = Math.max(
      1,
      Math.min(3.5, Number((((100 - (v.batteryPercent || 60)) / 100) * 3.5).toFixed(1)))
    );
    let period = 'off_peak';
    let stationName = v.currentLocation?.name || defaultHub;

    if (isChargingNow) {
      startHour = Math.max(0, Math.min(21, currentHour - 0.5));
      durationHours = Math.max(1.2, Math.min(2.5, (v.etaMinutes || 45) / 30));
      period = 'active';
    } else if (isMaint) {
      startHour = 14 + (idx % 2);
      durationHours = 2.0;
      period = 'maintenance';
    } else if (isLow) {
      startHour = Math.max(0, Math.min(21.5, currentHour + 1));
      durationHours = 2.2;
      period = 'priority';
      stationName = defaultHub;
    } else {
      stationName = defaultHub;
    }

    return {
      vehicleId: v.id,
      plateNumber: v.plateNumber,
      driverName: v.driverName,
      status: v.status,
      batteryPercent: v.batteryPercent,
      startHour: Number(startHour.toFixed(1)),
      durationHours: Number(durationHours.toFixed(1)),
      stationName,
      period, // active | priority | off_peak | maintenance
    };
  });

  const regenRecoveredKwh = Number(
    db.energyLogs.daily.reduce((sum, item) => sum + (item.recoveredKwh || 0), 0).toFixed(1)
  );

  res.json({
    summary: {
      totalVehicles,
      availableVehicles,
      onDeliveryVehicles,
      chargingVehicles,
      maintenanceVehicles,
      totalEnergyConsumption,
      regenRecoveredKwh,
      batteryUtilization,
      chargingEfficiency: chargingEfficiencyAvg,
      avgBatteryPercent,
      avgBatteryHealth,
      unreadAlerts,
    },
    statusDistribution,
    batteryOverview: {
      ...batteryBuckets,
      avgHealth: avgBatteryHealth,
      avgCharge: avgBatteryPercent,
    },
    chargingEfficiency: {
      average: chargingEfficiencyAvg,
      perVehicle: chargingEffPerVehicle,
      isSimulated: true,
      note: 'Simulated estimate derived from pack health (no charger wall-meter telemetry connected).',
    },
    energyByVehicle,
    chargingSchedule,
    energyLogs: db.energyLogs,
    dailyEnergy: db.energyLogs.daily,
    weeklyUtilization: db.energyLogs.weekly,
    sparks: {
      energy: db.energyLogs.daily.map((d) => d.consumptionKwh),
      utilization: db.energyLogs.weekly.map((w) => w.utilization),
      efficiency: chargingEffPerVehicle.map((e) => e.efficiencyPct),
      deliveries: db.energyLogs.daily.map((d) => d.deliveries),
    },
    trends: {
      energy: -4.2, // lower consumption vs prior period (simulated)
      batteryUtilization: 3.1,
      chargingEfficiency: 1.4,
      available: 0,
    },
    deliveryStats,
    recentActivities: db.activities.slice(0, 8),
    storageMode: getStoreMode(),
    dataSource: 'simulated',
  });
});

// GET /api/vehicles
router.get('/vehicles', requireRole('admin'), (req, res) => {
  const vehicles = getScopedVehicles(req.user).map((v) => ({
    ...v,
    estimatedRangeKm: estimateRangeKm(v),
    healthStatus: classifyBatteryHealth(v.batteryHealth, v.batteryPercent),
  }));
  res.json({ vehicles, dataSource: 'simulated' });
});

// POST /api/vehicles
router.post('/vehicles', requireRole('admin'), async (req, res) => {
  const {
    plateNumber,
    manufacturer,
    model,
    vehicleClass,
    logisticsUse,
    claimedRangeKm,
    payloadKg,
    gvwKg,
    maxSpeedKmph,
    motorPowerKw,
    chargingTimeHours,
    specSource,
    driverName,
    purchaseYear,
    batteryOriginal = true,
    batteryPurchaseDate,
    batteryCapacityKwh = 42,
  } = req.body || {};

  if (!plateNumber?.trim() || !driverName?.trim() || !purchaseYear) {
    return res.status(400).json({ error: 'Plate number, driver name, and purchase year are required.' });
  }

  const db = getDb();
  const driverNum = 100 + db.users.filter((u) => u.role === 'driver').length + 1;
  const driverId = `DRV-${driverNum}`;
  const vehId = `veh-${Date.now()}`;
  const isOrig = batteryOriginal !== false;
  const capacity = Number(batteryCapacityKwh) > 0 ? Number(batteryCapacityKwh) : 42;
  const claimedRange = Number(claimedRangeKm) > 0 ? Number(claimedRangeKm) : null;
  const derivedEfficiency =
    claimedRange && capacity ? Number((claimedRange / capacity).toFixed(2)) : 5.1;

  const vehicle = {
    id: vehId,
    companyId: req.user.companyId,
    plateNumber: plateNumber.trim().toUpperCase(),
    manufacturer: manufacturer?.trim() || '',
    model: model?.trim() || 'Electric Cargo Van',
    vehicleClass: vehicleClass?.trim() || '',
    logisticsUse: logisticsUse?.trim() || '',
    claimedRangeKm: claimedRange,
    payloadKg: payloadKg ?? null,
    gvwKg: gvwKg ?? null,
    maxSpeedKmph: maxSpeedKmph ?? null,
    motorPowerKw: motorPowerKw ?? null,
    chargingTimeHours: chargingTimeHours ?? null,
    specSource: specSource?.trim() || '',
    driverId,
    driverName: driverName.trim(),
    purchaseYear: Number(purchaseYear),
    batteryOriginal: isOrig,
    batteryPurchaseDate: isOrig ? `${purchaseYear}-02-01` : batteryPurchaseDate || `${purchaseYear}-02-01`,
    batteryCapacityKwh: capacity,
    batteryPercent: 90,
    batteryHealth: isOrig ? 94 : 97,
    efficiencyKmPerKwh: derivedEfficiency,
    cycleCount: isOrig ? 120 : 25,
    status: 'available',
    currentLocation: { ...HUB_LOCATION },
    speedKmh: 0,
    destination: null,
    etaMinutes: null,
    odometerKm: 2400,
    lastUpdated: new Date().toISOString(),
    dataSource: 'simulated',
  };

  const driverUser = {
    id: `user-drv-${Date.now()}`,
    role: 'driver',
    companyId: req.user.companyId,
    driverId,
    name: driverName.trim(),
    mobile: `98222${String(10000 + driverNum).slice(-5)}`,
    email: `${driverId.toLowerCase()}@evfleet.com`,
    vehicleId: vehId,
    passwordHash: bcrypt.hashSync('driver123', 10),
    createdAt: new Date().toISOString(),
  };

  db.vehicles.push(vehicle);
  db.users.push(driverUser);
  await syncCollectionToMongo('vehicles', vehicle);
  await syncCollectionToMongo('users', driverUser);
  pushActivity('New EV added to fleet', `${vehicle.plateNumber} assigned to ${driverName} (${driverId})`, 'info');
  saveStore();

  res.status(201).json({
    vehicle: {
      ...vehicle,
      estimatedRangeKm: estimateRangeKm(vehicle),
      healthStatus: classifyBatteryHealth(vehicle.batteryHealth, vehicle.batteryPercent),
    },
    generatedDriver: { driverId, tempPassword: 'driver123' },
  });
});

// PUT /api/vehicles/:id
router.put('/vehicles/:id', requireRole('admin'), async (req, res) => {
  const db = getDb();
  const idx = db.vehicles.findIndex((v) => v.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Vehicle not found' });

  const allowed = [
    'plateNumber',
    'model',
    'driverName',
    'purchaseYear',
    'batteryOriginal',
    'batteryPurchaseDate',
    'batteryCapacityKwh',
    'batteryPercent',
    'batteryHealth',
    'status',
  ];
  allowed.forEach((key) => {
    if (req.body[key] !== undefined) {
      db.vehicles[idx][key] = req.body[key];
    }
  });
  db.vehicles[idx].lastUpdated = new Date().toISOString();
  await syncCollectionToMongo('vehicles', db.vehicles[idx]);
  saveStore();

  res.json({
    vehicle: {
      ...db.vehicles[idx],
      estimatedRangeKm: estimateRangeKm(db.vehicles[idx]),
      healthStatus: classifyBatteryHealth(db.vehicles[idx].batteryHealth, db.vehicles[idx].batteryPercent),
    },
  });
});

// DELETE /api/vehicles/:id
router.delete('/vehicles/:id', requireRole('admin'), async (req, res) => {
  const db = getDb();
  const idx = db.vehicles.findIndex((v) => v.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Vehicle not found' });
  const [removed] = db.vehicles.splice(idx, 1);
  await syncCollectionToMongo('vehicles', removed, 'delete');
  pushActivity('Vehicle removed', `${removed.plateNumber} removed from active fleet`, 'alert');
  saveStore();
  res.json({ deleted: true, id: removed.id });
});

// POST /api/deliveries/recommend
router.post('/deliveries/recommend', requireRole('admin'), (req, res) => {
  const { pickupLocation, dropLocation, priority = 'medium' } = req.body || {};
  if (!pickupLocation?.trim() || !dropLocation?.trim()) {
    return res.status(400).json({ error: 'Pickup and drop locations are required.' });
  }
  const vehicles = getScopedVehicles(req.user);
  const result = recommendVehicles({ vehicles, pickupLocation, dropLocation, priority });
  res.json(result);
});

// GET /api/deliveries
router.get('/deliveries', requireRole('admin'), (req, res) => {
  const deliveries = [...getScopedDeliveries(req.user)].sort(
    (a, b) => new Date(b.assignedAt || 0) - new Date(a.assignedAt || 0)
  );
  res.json({ deliveries });
});

// POST /api/deliveries (allot vehicle & driver)
router.post('/deliveries', requireRole('admin'), async (req, res) => {
  const {
    vehicleId,
    pickupLocation,
    dropLocation,
    priority = 'medium',
    cargoWeightKg = 250,
    notes = '',
  } = req.body || {};

  if (!vehicleId || !pickupLocation?.trim() || !dropLocation?.trim()) {
    return res.status(400).json({ error: 'Vehicle, pickup location, and drop location are required.' });
  }

  const db = getDb();
  const vehicle = db.vehicles.find((v) => v.id === vehicleId);
  if (!vehicle) return res.status(404).json({ error: 'Selected vehicle not found.' });

  const pickup = resolveCoords(pickupLocation);
  const drop = resolveCoords(dropLocation);
  const distanceKm = Math.max(
    2.4,
    Number((haversineKm(pickup.lat, pickup.lng, drop.lat, drop.lng) * 1.28).toFixed(1))
  );
  const estimatedEnergyKwh = Number((distanceKm / Math.max(vehicle.efficiencyKmPerKwh || 5.0, 3)).toFixed(2));
  const etaMinutes = Math.max(10, Math.round((distanceKm / 32) * 60));

  const codeNum = 2045 + db.deliveries.length;
  const delivery = {
    id: `del-${Date.now()}`,
    code: `DLV-${codeNum}`,
    companyId: req.user.companyId,
    vehicleId: vehicle.id,
    vehiclePlate: vehicle.plateNumber,
    driverId: vehicle.driverId,
    driverName: vehicle.driverName,
    pickupLocation: pickup.name || pickupLocation.trim(),
    pickupCoords: { lat: pickup.lat, lng: pickup.lng },
    dropLocation: drop.name || dropLocation.trim(),
    dropCoords: { lat: drop.lat, lng: drop.lng },
    distanceKm,
    priority,
    status: 'assigned',
    cargoWeightKg: Number(cargoWeightKg) || 250,
    estimatedEnergyKwh,
    etaMinutes,
    assignedAt: new Date().toISOString(),
    pickedUpAt: null,
    completedAt: null,
    notes: notes.trim(),
  };

  db.deliveries.unshift(delivery);
  vehicle.status = 'on_delivery';
  vehicle.destination = delivery.dropLocation;
  vehicle.etaMinutes = etaMinutes;
  vehicle.lastUpdated = new Date().toISOString();

  const notif = {
    id: `notif-${Date.now()}`,
    targetRole: 'driver',
    driverId: vehicle.driverId,
    title: 'New Delivery Assigned',
    message: `${delivery.code}: ${delivery.pickupLocation} → ${delivery.dropLocation} (${distanceKm} km, ${priority.toUpperCase()} priority).`,
    type: 'delivery',
    severity: priority === 'high' ? 'warning' : 'info',
    read: false,
    createdAt: new Date().toISOString(),
  };
  db.notifications.unshift(notif);

  await syncCollectionToMongo('deliveries', delivery);
  await syncCollectionToMongo('vehicles', vehicle);
  await syncCollectionToMongo('notifications', notif);

  pushActivity(
    `Vehicle allotted (${delivery.code})`,
    `${vehicle.plateNumber} (${vehicle.driverName}) assigned ${delivery.pickupLocation} → ${delivery.dropLocation}`,
    'delivery'
  );
  saveStore();

  res.status(201).json({ delivery });
});

// PATCH /api/deliveries/:id/status
router.patch('/deliveries/:id/status', requireRole('admin', 'driver'), async (req, res) => {
  const { status } = req.body || {};
  const valid = ['pending', 'assigned', 'picked_up', 'in_transit', 'completed'];
  if (!valid.includes(status)) {
    return res.status(400).json({ error: 'Invalid delivery status.' });
  }

  const db = getDb();
  const delivery = db.deliveries.find((d) => d.id === req.params.id);
  if (!delivery) return res.status(404).json({ error: 'Delivery not found.' });

  if (req.user.role === 'driver' && delivery.driverId !== req.user.driverId) {
    return res.status(403).json({ error: 'You can only update your own assigned deliveries.' });
  }

  delivery.status = status;
  const now = new Date().toISOString();
  const vehicle = db.vehicles.find((v) => v.id === delivery.vehicleId);

  if (status === 'picked_up' && !delivery.pickedUpAt) {
    delivery.pickedUpAt = now;
    if (vehicle) {
      vehicle.status = 'on_delivery';
      vehicle.currentLocation = { name: delivery.pickupLocation, ...delivery.pickupCoords };
      vehicle.speedKmh = 28;
      vehicle.lastUpdated = now;
    }
  } else if (status === 'in_transit') {
    if (vehicle) {
      vehicle.status = 'on_delivery';
      vehicle.speedKmh = 36;
      vehicle.destination = delivery.dropLocation;
      vehicle.etaMinutes = delivery.etaMinutes || 18;
      vehicle.lastUpdated = now;
    }
  } else if (status === 'completed') {
    delivery.completedAt = now;
    delivery.etaMinutes = 0;
    if (vehicle) {
      const remainingActive = db.deliveries.some(
        (d) => d.vehicleId === vehicle.id && d.id !== delivery.id && ['assigned', 'picked_up', 'in_transit'].includes(d.status)
      );
      vehicle.status = remainingActive ? 'on_delivery' : 'available';
      vehicle.currentLocation = { name: delivery.dropLocation, ...delivery.dropCoords };
      vehicle.speedKmh = 0;
      vehicle.destination = remainingActive ? vehicle.destination : null;
      vehicle.etaMinutes = remainingActive ? vehicle.etaMinutes : null;
      vehicle.odometerKm = Math.round((vehicle.odometerKm || 0) + delivery.distanceKm);
      const batteryUsed = Math.round(((delivery.estimatedEnergyKwh || 2) / Math.max(vehicle.batteryCapacityKwh || 40, 20)) * 100);
      vehicle.batteryPercent = Math.max(8, vehicle.batteryPercent - batteryUsed);
      vehicle.lastUpdated = now;
    }
  }

  await syncCollectionToMongo('deliveries', delivery);
  if (vehicle) await syncCollectionToMongo('vehicles', vehicle);

  pushActivity(
    `Delivery ${delivery.code} → ${status.replace('_', ' ')}`,
    `Updated by ${req.user.name} (${delivery.vehiclePlate})`,
    status === 'completed' ? 'completed' : 'delivery'
  );
  saveStore();

  res.json({ delivery, vehicle });
});

// GET /api/tracking
router.get('/tracking', requireRole('admin'), (req, res) => {
  const vehicles = getScopedVehicles(req.user).map((v) => ({
    ...v,
    estimatedRangeKm: estimateRangeKm(v),
    healthStatus: classifyBatteryHealth(v.batteryHealth, v.batteryPercent),
  }));
  const stations = getDb().chargingStations;
  res.json({
    vehicles,
    stations,
    center: HUB_LOCATION,
    dataSource: 'simulated',
    disclaimer: 'Simulated GPS telemetry is active. Connect a live telematics webhook or API key in Settings for real-time feeds.',
  });
});

// GET /api/battery/health
router.get('/battery/health', requireRole('admin'), (req, res) => {
  const vehicles = getScopedVehicles(req.user).map((v) => {
    const status = classifyBatteryHealth(v.batteryHealth, v.batteryPercent);
    return {
      ...v,
      estimatedRangeKm: estimateRangeKm(v),
      batteryStatus: status,
      recommendation: getBatteryRecommendation(v),
    };
  });

  const alerts = vehicles
    .filter((v) => v.batteryStatus !== 'good')
    .map((v) => ({
      vehicleId: v.id,
      plateNumber: v.plateNumber,
      driverName: v.driverName,
      batteryPercent: v.batteryPercent,
      batteryHealth: v.batteryHealth,
      severity: v.batteryStatus === 'critical' ? 'critical' : 'warning',
      message: v.recommendation,
    }));

  const summary = {
    good: vehicles.filter((v) => v.batteryStatus === 'good').length,
    moderate: vehicles.filter((v) => v.batteryStatus === 'moderate').length,
    critical: vehicles.filter((v) => v.batteryStatus === 'critical').length,
    avgHealth: vehicles.length
      ? Math.round(vehicles.reduce((s, v) => s + v.batteryHealth, 0) / vehicles.length)
      : 0,
    avgCharge: vehicles.length
      ? Math.round(vehicles.reduce((s, v) => s + v.batteryPercent, 0) / vehicles.length)
      : 0,
  };

  res.json({ vehicles, alerts, summary, dataSource: 'simulated' });
});

// GET /api/charging-stations
router.get('/charging-stations', requireRole('admin', 'driver'), (req, res) => {
  const db = getDb();
  let stations = db.chargingStations;

  if (req.query.lat && req.query.lng) {
    stations = recommendChargingStations({
      stations,
      lat: Number(req.query.lat),
      lng: Number(req.query.lng),
      batteryPercent: Number(req.query.batteryPercent || 40),
      capacityKwh: Number(req.query.capacityKwh || 42),
    });
  } else {
    stations = recommendChargingStations({
      stations,
      lat: HUB_LOCATION.lat,
      lng: HUB_LOCATION.lng,
      batteryPercent: Number(req.query.batteryPercent || 40),
      capacityKwh: Number(req.query.capacityKwh || 42),
    });
  }

  res.json({ stations, dataSource: 'simulated' });
});

// POST /api/charging-stations/recommend
router.post('/charging-stations/recommend', requireRole('admin', 'driver'), (req, res) => {
  const db = getDb();
  const { vehicleId, lat, lng, batteryPercent, capacityKwh, targetPercent = 85 } = req.body || {};
  const vehicle = vehicleId ? db.vehicles.find((v) => v.id === vehicleId) : null;

  const ranked = recommendChargingStations({
    stations: db.chargingStations,
    lat: vehicle ? vehicle.currentLocation.lat : lat ?? HUB_LOCATION.lat,
    lng: vehicle ? vehicle.currentLocation.lng : lng ?? HUB_LOCATION.lng,
    batteryPercent: vehicle ? vehicle.batteryPercent : Number(batteryPercent ?? 40),
    capacityKwh: vehicle ? vehicle.batteryCapacityKwh : Number(capacityKwh ?? 42),
    targetPercent: Number(targetPercent),
  });

  res.json({
    vehicle: vehicle
      ? { id: vehicle.id, plateNumber: vehicle.plateNumber, batteryPercent: vehicle.batteryPercent, batteryCapacityKwh: vehicle.batteryCapacityKwh }
      : null,
    stations: ranked,
    dataSource: 'simulated',
  });
});

// POST /api/routes/optimize
router.post('/routes/optimize', requireRole('admin', 'driver'), (req, res) => {
  const db = getDb();
  const { vehicleId, pickupLocation, dropLocation, currentBatteryPercent } = req.body || {};
  if (!pickupLocation?.trim() || !dropLocation?.trim()) {
    return res.status(400).json({ error: 'Pickup and drop locations are required.' });
  }
  const vehicle =
    db.vehicles.find((v) => v.id === vehicleId) ||
    getScopedVehicles(req.user)[0];

  if (!vehicle) {
    return res.status(404).json({ error: 'No vehicle available for route optimization.' });
  }

  const result = optimizeRoutes({
    vehicle,
    pickupLocation,
    dropLocation,
    currentBatteryPercent:
      currentBatteryPercent !== undefined && currentBatteryPercent !== ''
        ? Number(currentBatteryPercent)
        : vehicle.batteryPercent,
    stations: db.chargingStations,
  });

  res.json(result);
});

// GET /api/analytics
router.get('/analytics', requireRole('admin'), (req, res) => {
  const db = getDb();
  const range = ['daily', 'weekly', 'monthly'].includes(req.query.range) ? req.query.range : 'weekly';
  const vehicles = getScopedVehicles(req.user);
  const deliveries = getScopedDeliveries(req.user);
  const series = db.energyLogs[range];

  const totalConsumption = series.reduce((s, r) => s + r.consumptionKwh, 0);
  const totalRecovered = series.reduce((s, r) => s + r.recoveredKwh, 0);
  const totalDeliveries = series.reduce((s, r) => s + r.deliveries, 0);
  const avgUtilization = Math.round(series.reduce((s, r) => s + r.utilization, 0) / series.length);

  const batteryPerformance = vehicles.map((v) => ({
    plate: v.plateNumber.replace('MH-31-EV-', 'EV-'),
    health: v.batteryHealth,
    soc: v.batteryPercent,
    efficiency: v.efficiencyKmPerKwh || 5.0,
  }));

  const chargingEfficiency = [
    { hub: 'Wardha Rd', sessions: 42, avgMinutes: 31, utilizationPct: 86 },
    { hub: 'MIHAN Depot', sessions: 38, avgMinutes: 26, utilizationPct: 79 },
    { hub: 'Sadar Plaza', sessions: 29, avgMinutes: 44, utilizationPct: 72 },
    { hub: 'Kamptee Hwy', sessions: 24, avgMinutes: 36, utilizationPct: 68 },
    { hub: 'Sitabuldi Hub', sessions: 35, avgMinutes: 52, utilizationPct: 82 },
  ];

  res.json({
    range,
    kpis: {
      totalConsumptionKwh: totalConsumption,
      regenRecoveredKwh: totalRecovered,
      totalDeliveries,
      avgUtilization,
      completedRate: deliveries.length
        ? Math.round((deliveries.filter((d) => d.status === 'completed').length / deliveries.length) * 100)
        : 0,
      fleetEfficiencyKmPerKwh: vehicles.length
        ? Number((vehicles.reduce((s, v) => s + (v.efficiencyKmPerKwh || 5), 0) / vehicles.length).toFixed(2))
        : 0,
    },
    energySeries: series,
    batteryPerformance,
    chargingEfficiency,
    dataSource: 'simulated',
  });
});

// GET /api/analytics/export (CSV download)
router.get('/analytics/export', requireRole('admin'), (req, res) => {
  const db = getDb();
  const range = ['daily', 'weekly', 'monthly'].includes(req.query.range) ? req.query.range : 'weekly';
  const rows = db.energyLogs[range];
  const header = 'Period,Energy Consumption (kWh),Regen Recovered (kWh),Deliveries,Utilization (%)\n';
  const body = rows
    .map((r) => `${r.label},${r.consumptionKwh},${r.recoveredKwh},${r.deliveries},${r.utilization}`)
    .join('\n');

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="ev-fleet-report-${range}.csv"`);
  res.send(header + body + '\n');
});

// GET /api/notifications
router.get('/notifications', (req, res) => {
  const db = getDb();
  const list = db.notifications
    .filter((n) => {
      if (req.user.role === 'admin') {
        return n.targetRole === 'admin' || n.targetRole === 'all' || req.query.all === 'true';
      }
      return n.targetRole === 'all' || (n.targetRole === 'driver' && n.driverId === req.user.driverId);
    })
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  res.json({ notifications: list });
});

// POST /api/notifications (admin broadcasts or messages driver)
router.post('/notifications', requireRole('admin'), async (req, res) => {
  const { targetRole = 'driver', driverId = null, title, message, type = 'instruction', severity = 'info' } =
    req.body || {};
  if (!title?.trim() || !message?.trim()) {
    return res.status(400).json({ error: 'Notification title and message are required.' });
  }
  const db = getDb();
  const notif = {
    id: `notif-${Date.now()}`,
    targetRole,
    driverId: targetRole === 'driver' ? driverId : null,
    title: title.trim(),
    message: message.trim(),
    type,
    severity,
    read: false,
    createdAt: new Date().toISOString(),
  };
  db.notifications.unshift(notif);
  await syncCollectionToMongo('notifications', notif);
  pushActivity('Notification dispatched', `${title.trim()} → ${driverId || targetRole}`, 'info');
  saveStore();
  res.status(201).json({ notification: notif });
});

// PATCH /api/notifications/:id/read
router.patch('/notifications/:id/read', async (req, res) => {
  const db = getDb();
  const notif = db.notifications.find((n) => n.id === req.params.id);
  if (!notif) return res.status(404).json({ error: 'Notification not found.' });
  notif.read = true;
  await syncCollectionToMongo('notifications', notif);
  saveStore();
  res.json({ notification: notif });
});

// GET /api/settings & PUT /api/settings
router.get('/settings', requireRole('admin'), (req, res) => {
  const db = getDb();
  const company = db.companies.find((c) => c.id === req.user.companyId) || db.companies[0];
  res.json({
    settings: db.settings,
    company,
    storageMode: getStoreMode(),
  });
});

router.put('/settings', requireRole('admin'), (req, res) => {
  const db = getDb();
  const allowed = [
    'lowBatteryThreshold',
    'criticalHealthThreshold',
    'minSafetyReservePercent',
    'defaultChargingTargetPercent',
    'mapProvider',
    'notificationsEnabled',
    'emailAlerts',
    'smsAlerts',
  ];
  allowed.forEach((k) => {
    if (req.body[k] !== undefined) db.settings[k] = req.body[k];
  });
  if (req.body.companyName?.trim()) {
    const company = db.companies.find((c) => c.id === req.user.companyId);
    if (company) company.name = req.body.companyName.trim();
  }
  saveStore();
  res.json({ settings: db.settings, saved: true });
});

export default router;
