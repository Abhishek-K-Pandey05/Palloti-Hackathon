import express from 'express';
import { getDb } from '../data/store.js';
import { requireAuth, requireRole, sanitizeUser } from '../middleware/auth.js';
import {
  classifyBatteryHealth,
  estimateRangeKm,
  getBatteryRecommendation,
  recommendChargingStations,
} from '../services/optimization.js';

const router = express.Router();

router.use(requireAuth, requireRole('driver'));

// GET /api/driver/dashboard
router.get('/dashboard', (req, res) => {
  const db = getDb();
  const vehicle =
    db.vehicles.find((v) => v.id === req.user.vehicleId) ||
    db.vehicles.find((v) => v.driverId === req.user.driverId) ||
    null;

  const myDeliveries = db.deliveries
    .filter((d) => d.driverId === req.user.driverId)
    .sort((a, b) => new Date(b.assignedAt || 0) - new Date(a.assignedAt || 0));

  const activeDelivery =
    myDeliveries.find((d) => ['in_transit', 'picked_up', 'assigned'].includes(d.status)) || null;

  const completedCount = myDeliveries.filter((d) => d.status === 'completed').length;
  const pendingCount = myDeliveries.filter((d) => d.status !== 'completed').length;

  const unreadNotifications = db.notifications.filter(
    (n) => !n.read && (n.targetRole === 'all' || (n.targetRole === 'driver' && n.driverId === req.user.driverId))
  ).length;

  const nearbyStations = vehicle
    ? recommendChargingStations({
        stations: db.chargingStations,
        lat: vehicle.currentLocation.lat,
        lng: vehicle.currentLocation.lng,
        batteryPercent: vehicle.batteryPercent,
        capacityKwh: vehicle.batteryCapacityKwh,
      }).slice(0, 3)
    : [];

  res.json({
    driver: sanitizeUser(req.user),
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
      completedDeliveries: completedCount,
      pendingDeliveries: pendingCount,
      unreadNotifications,
    },
    activeDelivery,
    deliveries: myDeliveries,
    nearbyStations,
    dataSource: 'simulated',
  });
});

// GET /api/driver/profile
router.get('/profile', (req, res) => {
  const db = getDb();
  const vehicle =
    db.vehicles.find((v) => v.id === req.user.vehicleId) ||
    db.vehicles.find((v) => v.driverId === req.user.driverId) ||
    null;
  const company = db.companies.find((c) => c.id === req.user.companyId) || null;
  const history = db.deliveries
    .filter((d) => d.driverId === req.user.driverId)
    .sort((a, b) => new Date(b.assignedAt || 0) - new Date(a.assignedAt || 0));

  res.json({
    driver: sanitizeUser(req.user),
    company,
    vehicle,
    deliveryHistory: history,
  });
});

export default router;
