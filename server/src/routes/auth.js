import express from 'express';
import bcrypt from 'bcryptjs';
import { getDb, saveStore, syncCollectionToMongo, pushActivity } from '../data/store.js';
import { signToken, sanitizeUser, requireAuth } from '../middleware/auth.js';
import { HUB_LOCATION } from '../data/seedData.js';

const router = express.Router();

function normalizeMobile(val) {
  const digits = String(val || '').replace(/\D/g, '');
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

// POST /api/auth/login (demo-friendly: accepts any non-empty identifier & password)
router.post('/login', (req, res) => {
  const { role, identifier, password } = req.body || {};
  const rawId = String(identifier || '').trim();
  if (!role || !rawId || !password) {
    return res.status(400).json({ error: 'Please enter both your account identifier and password.' });
  }
  if (role !== 'admin' && role !== 'driver') {
    return res.status(400).json({ error: 'Invalid login role.' });
  }

  const normalizedId = rawId.toLowerCase();
  const normalizedMob = normalizeMobile(rawId);
  const db = getDb();

  let user = null;
  if (role === 'admin') {
    user = db.users.find(
      (u) =>
        u.role === 'admin' &&
        ((u.email && u.email.toLowerCase() === normalizedId) ||
          (normalizedMob.length >= 10 && normalizeMobile(u.mobile) === normalizedMob))
    );
  } else {
    user = db.users.find(
      (u) =>
        u.role === 'driver' &&
        ((u.driverId && u.driverId.toLowerCase() === normalizedId) ||
          (normalizedMob.length >= 10 && normalizeMobile(u.mobile) === normalizedMob))
    );
  }

  // If no exact match exists, fall back to a demo session linked to the user's input
  // so anyone can immediately explore the app without credential blockers.
  if (!user) {
    const primaryCompany = db.companies[0] || {
      id: 'comp-1',
      name: 'SankalpEV Demo Logistics',
    };

    if (role === 'admin') {
      const existingAdmin = db.users.find((u) => u.role === 'admin');
      user = {
        ...(existingAdmin || {}),
        id: `demo-admin-${Date.now()}`,
        role: 'admin',
        companyId: primaryCompany.id,
        name: rawId.includes('@') ? rawId.split('@')[0] : rawId,
        email: rawId.includes('@') ? rawId : 'admin@sankalpev.demo',
        mobile: normalizedMob.length >= 10 ? normalizedMob : '9876543210',
        passwordHash: existingAdmin?.passwordHash || bcrypt.hashSync(String(password), 10),
        createdAt: new Date().toISOString(),
      };
    } else {
      const templateDriver = db.users.find((u) => u.role === 'driver' && u.driverId === 'DRV-101')
        || db.users.find((u) => u.role === 'driver');
      const templateVehicle = db.vehicles.find((v) => v.id === templateDriver?.vehicleId) || db.vehicles[0];
      user = {
        id: templateDriver?.id || `user-drv-demo`,
        role: 'driver',
        companyId: templateDriver?.companyId || primaryCompany.id,
        driverId: templateDriver?.driverId || 'DRV-101',
        name: normalizedMob.length >= 10 ? `Driver (${normalizedMob.slice(-4)})` : rawId,
        mobile: normalizedMob.length >= 10 ? normalizedMob : (templateDriver?.mobile || '9811100101'),
        email: templateDriver?.email || 'driver@sankalpev.demo',
        vehicleId: templateVehicle?.id || 'veh-1',
        passwordHash: templateDriver?.passwordHash || bcrypt.hashSync(String(password), 10),
        createdAt: new Date().toISOString(),
      };
      // Note: use templateDriver.id in db.users so /auth/me resolves cleanly across reloads
      if (!db.users.find((u) => u.id === user.id)) {
        db.users.push(user);
        saveStore();
      }
    }

    // Persist demo admin if not in db.users so /auth/me succeeds across refreshes
    if (!db.users.find((u) => u.id === user.id)) {
      db.users.push(user);
      saveStore();
    }
  }

  const company = db.companies.find((c) => c.id === user.companyId) || db.companies[0] || null;
  const token = signToken(user);

  res.json({
    token,
    user: sanitizeUser(user),
    company,
  });
});

// POST /api/auth/register-company
router.post('/register-company', async (req, res) => {
  const { fullName, email, mobile, companyName, password, vehicles } = req.body || {};

  if (!fullName?.trim() || !email?.trim() || !mobile?.trim() || !companyName?.trim()) {
    return res.status(400).json({ error: 'Full Name, Email, Mobile Number, and Company Name are required.' });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email.trim())) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  const cleanedMobile = String(mobile).replace(/\D/g, '');
  if (cleanedMobile.length < 10) {
    return res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
  }

  if (!Array.isArray(vehicles) || vehicles.length === 0) {
    return res.status(400).json({ error: 'Please register at least one electric vehicle.' });
  }

  for (let i = 0; i < vehicles.length; i += 1) {
    const v = vehicles[i];
    if (!v.plateNumber?.trim() || !v.driverName?.trim() || !v.purchaseYear) {
      return res.status(400).json({ error: `Vehicle ${i + 1}: Plate number, driver name, and purchase year are required.` });
    }
    if (v.batteryOriginal === false) {
      if (!v.batteryPurchaseDate || !v.batteryCapacityKwh || Number(v.batteryCapacityKwh) <= 0) {
        return res.status(400).json({
          error: `Vehicle ${i + 1}: Battery purchase date and capacity (kW/kWh) are required when battery is not original.`,
        });
      }
    }
  }

  const db = getDb();
  const normalizedEmail = email.trim().toLowerCase();
  const existingAdmin = db.users.find(
    (u) => u.role === 'admin' && u.email?.toLowerCase() === normalizedEmail
  );
  if (existingAdmin) {
    return res.status(409).json({ error: 'A company admin account with this email already exists.' });
  }

  const companyId = `comp-${Date.now()}`;
  const adminId = `user-admin-${Date.now()}`;
  const adminPassword = password && String(password).length >= 6 ? String(password) : 'admin123';
  const adminPasswordHash = bcrypt.hashSync(adminPassword, 10);
  const driverPasswordHash = bcrypt.hashSync('driver123', 10);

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
    passwordHash: adminPasswordHash,
    createdAt: new Date().toISOString(),
  };

  db.companies.push(company);
  db.users.push(adminUser);
  await syncCollectionToMongo('companies', company);
  await syncCollectionToMongo('users', adminUser);

  const createdVehicles = [];
  const generatedDrivers = [];
  const baseDriverNum = 200 + db.users.filter((u) => u.role === 'driver').length;

  for (let i = 0; i < vehicles.length; i += 1) {
    const raw = vehicles[i];
    const vehId = `veh-${Date.now()}-${i + 1}`;
    const driverId = `DRV-${baseDriverNum + i + 1}`;
    const isOriginal = raw.batteryOriginal !== false;
    const capacity = Number(raw.batteryCapacityKwh) > 0 ? Number(raw.batteryCapacityKwh) : 42;
    const claimedRange = Number(raw.claimedRangeKm) > 0 ? Number(raw.claimedRangeKm) : null;
    const derivedEfficiency =
      claimedRange && capacity ? Number((claimedRange / capacity).toFixed(2)) : 5.0;
    const ageYears = Math.max(0, new Date().getFullYear() - Number(raw.purchaseYear));
    const estimatedHealth = isOriginal
      ? Math.max(72, Math.min(99, 98 - ageYears * 4))
      : Math.max(82, Math.min(99, 97 - Math.max(0, new Date().getFullYear() - new Date(raw.batteryPurchaseDate).getFullYear()) * 3));

    const jitterLat = ((i % 4) - 1.5) * 0.015;
    const jitterLng = (Math.floor(i / 4) - 0.5) * 0.02 + (i % 3) * 0.008;

    const newVehicle = {
      id: vehId,
      companyId,
      plateNumber: raw.plateNumber.trim().toUpperCase(),
      manufacturer: raw.manufacturer?.trim() || '',
      model: raw.model?.trim() || 'Electric Cargo Van',
      vehicleClass: raw.vehicleClass?.trim() || '',
      logisticsUse: raw.logisticsUse?.trim() || '',
      claimedRangeKm: claimedRange,
      payloadKg: raw.payloadKg ?? null,
      gvwKg: raw.gvwKg ?? null,
      maxSpeedKmph: raw.maxSpeedKmph ?? null,
      motorPowerKw: raw.motorPowerKw ?? null,
      chargingTimeHours: raw.chargingTimeHours ?? null,
      specSource: raw.specSource?.trim() || '',
      driverId,
      driverName: raw.driverName.trim(),
      purchaseYear: Number(raw.purchaseYear),
      batteryOriginal: isOriginal,
      batteryPurchaseDate: isOriginal
        ? `${raw.purchaseYear}-01-15`
        : raw.batteryPurchaseDate,
      batteryCapacityKwh: capacity,
      batteryPercent: Math.max(60, 92 - i * 6),
      batteryHealth: estimatedHealth,
      efficiencyKmPerKwh: derivedEfficiency,
      cycleCount: isOriginal ? ageYears * 140 + 40 : 60,
      status: 'available',
      currentLocation: {
        name: HUB_LOCATION.name,
        lat: Number((HUB_LOCATION.lat + jitterLat).toFixed(4)),
        lng: Number((HUB_LOCATION.lng + jitterLng).toFixed(4)),
      },
      speedKmh: 0,
      destination: null,
      etaMinutes: null,
      odometerKm: isOriginal ? ageYears * 11500 + 1200 : ageYears * 9500 + 800,
      lastUpdated: new Date().toISOString(),
      dataSource: 'simulated',
    };

    const driverUser = {
      id: `user-drv-${Date.now()}-${i + 1}`,
      role: 'driver',
      companyId,
      driverId,
      name: raw.driverName.trim(),
      mobile: `98000${String(10000 + baseDriverNum + i).slice(-5)}`,
      email: `${driverId.toLowerCase()}@${companyName.trim().toLowerCase().replace(/[^a-z0-9]/g, '') || 'fleet'}.com`,
      vehicleId: vehId,
      passwordHash: driverPasswordHash,
      createdAt: new Date().toISOString(),
    };

    db.vehicles.push(newVehicle);
    db.users.push(driverUser);
    createdVehicles.push(newVehicle);
    generatedDrivers.push({
      driverId,
      driverName: driverUser.name,
      plateNumber: newVehicle.plateNumber,
      tempPassword: 'driver123',
    });

    await syncCollectionToMongo('vehicles', newVehicle);
    await syncCollectionToMongo('users', driverUser);
  }

  const welcomeNotif = {
    id: `notif-${Date.now()}`,
    targetRole: 'admin',
    driverId: null,
    title: 'Fleet Registered Successfully',
    message: `${company.name} registered with ${createdVehicles.length} electric vehicle(s). Ready for smart allocation.`,
    type: 'system',
    severity: 'info',
    read: false,
    createdAt: new Date().toISOString(),
  };
  db.notifications.unshift(welcomeNotif);
  await syncCollectionToMongo('notifications', welcomeNotif);

  pushActivity(
    `${company.name} onboarded`,
    `${createdVehicles.length} EVs registered by ${company.adminName}`,
    'completed'
  );

  saveStore();

  const token = signToken(adminUser);
  res.status(201).json({
    token,
    user: sanitizeUser(adminUser),
    company,
    vehicles: createdVehicles,
    generatedDrivers,
    adminPasswordNote: password ? undefined : 'Default password set to admin123 (change in Settings)',
  });
});

// POST /api/auth/forgot-password (mock reset confirmation)
router.post('/forgot-password', (req, res) => {
  const { identifier } = req.body || {};
  if (!identifier?.trim()) {
    return res.status(400).json({ error: 'Please provide your registered email or mobile number.' });
  }
  res.json({
    message: `If an account matches "${identifier.trim()}", password reset instructions have been queued. (Demo accounts use admin123 / driver123.)`,
  });
});

// GET /api/auth/me
router.get('/me', requireAuth, (req, res) => {
  const db = getDb();
  const company = db.companies.find((c) => c.id === req.user.companyId) || null;
  const vehicle = req.user.vehicleId
    ? db.vehicles.find((v) => v.id === req.user.vehicleId) || null
    : null;
  res.json({
    user: sanitizeUser(req.user),
    company,
    vehicle,
  });
});

export default router;
