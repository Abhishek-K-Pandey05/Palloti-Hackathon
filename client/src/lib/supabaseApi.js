import { supabase } from './supabase';

export const HUB_LOCATION = {
  name: 'Sitabuldi Central Logistics Hub',
  address: 'Central Avenue, Sitabuldi, Nagpur',
  lat: 21.1458,
  lng: 79.0882,
};

export const NAMED_LOCATIONS = [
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

const DEFAULT_ENERGY_LOGS = {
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
};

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

function resolveCoords(name) {
  if (!name) return HUB_LOCATION;
  const lower = String(name).toLowerCase();
  return NAMED_LOCATIONS.find((l) => lower.includes(l.name.split(' ')[0].toLowerCase())) || HUB_LOCATION;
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

function makeError(message, status = 400) {
  const err = new Error(message);
  err.status = status;
  return err;
}

// --- Row mappers (snake_case Postgres <-> camelCase React UI) ---
const mapCompany = (r) =>
  r
    ? {
        id: r.id,
        name: r.name,
        adminName: r.admin_name,
        email: r.email,
        mobile: r.mobile,
        city: r.city,
        createdAt: r.created_at,
      }
    : null;

const mapProfile = (r) =>
  r
    ? {
        id: r.id,
        companyId: r.company_id,
        role: r.role,
        driverId: r.driver_code || '',
        name: r.full_name,
        email: r.email,
        mobile: r.mobile || '',
        vehicleId: r.vehicle_id || null,
        createdAt: r.created_at,
      }
    : null;

const mapVehicle = (r) => {
  if (!r) return null;
  const base = {
    id: r.id,
    companyId: r.company_id,
    plateNumber: r.plate_number,
    manufacturer: r.manufacturer || '',
    model: r.model || 'Electric Cargo Van',
    vehicleClass: r.vehicle_class || '',
    logisticsUse: r.logistics_use || '',
    claimedRangeKm: r.claimed_range_km,
    payloadKg: r.payload_kg,
    gvwKg: r.gvw_kg,
    maxSpeedKmph: r.max_speed_kmph,
    motorPowerKw: r.motor_power_kw,
    chargingTimeHours: r.charging_time_hours,
    specSource: r.spec_source || '',
    driverId: r.driver_code,
    driverName: r.driver_name,
    driverEmail: r.driver_email || '',
    driverProfileId: r.driver_profile_id || null,
    purchaseYear: r.purchase_year,
    batteryOriginal: r.battery_original,
    batteryPurchaseDate: r.battery_purchase_date,
    batteryCapacityKwh: Number(r.battery_capacity_kwh) || 42,
    batteryPercent: Number(r.battery_percent) || 0,
    batteryHealth: Number(r.battery_health) || 90,
    efficiencyKmPerKwh: Number(r.efficiency_km_per_kwh) || 5.0,
    cycleCount: r.cycle_count || 0,
    status: r.status || 'available',
    currentLocation: {
      name: r.location_name || HUB_LOCATION.name,
      lat: Number(r.lat) || HUB_LOCATION.lat,
      lng: Number(r.lng) || HUB_LOCATION.lng,
    },
    speedKmh: Number(r.speed_kmh) || 0,
    destination: r.destination || null,
    etaMinutes: r.eta_minutes ?? null,
    odometerKm: Number(r.odometer_km) || 0,
    dataSource: r.data_source || 'simulated',
    lastUpdated: r.last_updated,
  };
  return {
    ...base,
    estimatedRangeKm: estimateRangeKm(base),
    batteryStatus: classifyBatteryHealth(base.batteryHealth, base.batteryPercent),
    recommendation: getBatteryRecommendation(base),
  };
};

const mapStation = (r) => ({
  id: r.id,
  name: r.name,
  location: r.location,
  lat: Number(r.lat),
  lng: Number(r.lng),
  availablePoints: r.available_points,
  totalPoints: r.total_points,
  chargingSpeedKw: Number(r.charging_speed_kw),
  chargerType: r.charger_type,
  pricePerKwh: Number(r.price_per_kwh),
  status: r.status,
  operatingHours: r.operating_hours,
  dataSource: r.data_source || 'simulated',
});

const mapDelivery = (r) =>
  r
    ? {
        id: r.id,
        code: r.code,
        companyId: r.company_id,
        vehicleId: r.vehicle_id,
        vehiclePlate: r.vehicle_plate,
        driverProfileId: r.driver_profile_id,
        driverId: r.driver_code,
        driverName: r.driver_name,
        pickupLocation: r.pickup_location,
        pickupCoords: { lat: Number(r.pickup_lat), lng: Number(r.pickup_lng) },
        dropLocation: r.drop_location,
        dropCoords: { lat: Number(r.drop_lat), lng: Number(r.drop_lng) },
        distanceKm: Number(r.distance_km),
        priority: r.priority,
        status: r.status,
        cargoWeightKg: Number(r.cargo_weight_kg),
        estimatedEnergyKwh: Number(r.estimated_energy_kwh),
        etaMinutes: Number(r.eta_minutes),
        assignedAt: r.assigned_at,
        pickedUpAt: r.picked_up_at,
        completedAt: r.completed_at,
        notes: r.notes || '',
      }
    : null;

const mapNotification = (r) => ({
  id: r.id,
  companyId: r.company_id,
  targetRole: r.target_role,
  driverId: r.driver_code,
  title: r.title,
  message: r.message,
  type: r.type,
  severity: r.severity,
  read: r.read,
  createdAt: r.created_at,
});

const mapSettings = (r) =>
  r
    ? {
        lowBatteryThreshold: r.low_battery_threshold,
        criticalHealthThreshold: r.critical_health_threshold,
        minSafetyReservePercent: r.min_safety_reserve_percent,
        defaultChargingTargetPercent: r.default_charging_target_percent,
        mapProvider: r.map_provider,
        notificationsEnabled: r.notifications_enabled,
        emailAlerts: r.email_alerts,
        smsAlerts: r.sms_alerts,
      }
    : {
        lowBatteryThreshold: 25,
        criticalHealthThreshold: 75,
        minSafetyReservePercent: 15,
        defaultChargingTargetPercent: 85,
        mapProvider: 'openstreetmap',
        notificationsEnabled: true,
        emailAlerts: true,
        smsAlerts: false,
      };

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
        Math.max(
          10,
          100 - distanceKm * 3.5 + s.availablePoints * 4 + (s.status === 'available' ? 12 : -15)
        )
      );
      return { ...s, distanceKm, estimatedChargeMinutes, score };
    })
    .sort((a, b) => b.score - a.score);
}

async function getCurrentContext() {
  const { data: userData, error: userErr } = await supabase.auth.getUser();
  if (userErr || !userData?.user) {
    throw makeError('Please sign in to continue.', 401);
  }
  const authUser = userData.user;

  const { data: profileRow, error: profErr } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', authUser.id)
    .maybeSingle();
  if (profErr) throw makeError(profErr.message, 500);
  if (!profileRow) {
    throw makeError('Account profile is not initialized yet. Please complete registration.', 403);
  }

  let companyRow = null;
  if (profileRow.company_id) {
    const { data: c } = await supabase
      .from('companies')
      .select('*')
      .eq('id', profileRow.company_id)
      .maybeSingle();
    companyRow = c || null;
  }

  return {
    authUser,
    profileRow,
    user: mapProfile(profileRow),
    company: mapCompany(companyRow),
  };
}

async function linkDriverVehicleIfMatched(authUser, profileRow) {
  if (profileRow.role !== 'driver') return null;
  // Find vehicle assigned to this driver's auth email or already linked to their UID
  const { data: rows } = await supabase
    .from('vehicles')
    .select('*')
    .or(`driver_profile_id.eq.${authUser.id},driver_email.ilike.${authUser.email}`);

  const vehicleRow = rows?.[0] || null;
  if (vehicleRow && !vehicleRow.driver_profile_id) {
    await supabase
      .from('vehicles')
      .update({ driver_profile_id: authUser.id })
      .eq('id', vehicleRow.id);
    await supabase
      .from('profiles')
      .update({
        company_id: vehicleRow.company_id,
        driver_code: vehicleRow.driver_code,
        vehicle_id: vehicleRow.id,
      })
      .eq('id', authUser.id);
  }
  return vehicleRow;
}

export async function handleSupabaseRequest(rawPath, options = {}) {
  const [pathOnly, queryString] = String(rawPath || '').split('?');
  const params = new URLSearchParams(queryString || '');
  const method = (options.method || 'GET').toUpperCase();
  const body = parseBody(options);

  // --- PUBLIC ---
  if (pathOnly === '/locations') {
    return { locations: NAMED_LOCATIONS, hub: HUB_LOCATION };
  }

  // --- AUTH: STRICT REAL SUPABASE AUTH ---
  if (pathOnly === '/auth/login' && method === 'POST') {
    const { role, identifier, password } = body;
    const email = String(identifier || '').trim().toLowerCase();
    if (!email || !password) {
      throw makeError('Please enter your registered email address and password.', 400);
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw makeError('Please sign in with your registered email address.', 400);
    }

    const { data: authData, error: authErr } = await supabase.auth.signInWithPassword({
      email,
      password: String(password),
    });
    if (authErr || !authData?.session || !authData?.user) {
      throw makeError(authErr?.message || 'Invalid email or password.', 401);
    }

    const { data: profileRow, error: profErr } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', authData.user.id)
      .maybeSingle();
    if (profErr) {
      await supabase.auth.signOut();
      throw makeError(profErr.message, 500);
    }
    if (!profileRow) {
      await supabase.auth.signOut();
      throw makeError('No SankalpEV profile found for this account. Please complete registration.', 403);
    }

    // Strict role enforcement
    if (role && profileRow.role !== role) {
      await supabase.auth.signOut();
      const targetLabel = profileRow.role === 'admin' ? 'Logistics Admin' : 'Delivery Partner';
      throw makeError(`This account is registered as a ${targetLabel}. Please switch to the ${targetLabel} login tab.`, 403);
    }

    if (profileRow.role === 'driver') {
      await linkDriverVehicleIfMatched(authData.user, profileRow);
    }

    const ctx = await getCurrentContext();
    return {
      token: authData.session.access_token,
      user: ctx.user,
      company: ctx.company,
    };
  }

  // Delivery Partner real Supabase sign-up
  if (pathOnly === '/auth/register-driver' && method === 'POST') {
    const { fullName, email, mobile, password } = body;
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!fullName?.trim() || !cleanEmail || !password || String(password).length < 6) {
      throw makeError('Full name, valid email, and a password (min 6 characters) are required.', 400);
    }

    const { data: signUpData, error: signUpErr } = await supabase.auth.signUp({
      email: cleanEmail,
      password: String(password),
      options: { data: { full_name: fullName.trim() } },
    });
    if (signUpErr) throw makeError(signUpErr.message, 400);
    if (!signUpData?.user) throw makeError('Could not create driver account.', 500);

    // Email confirmation enabled in Supabase project -> inform user cleanly
    if (!signUpData.session) {
      return {
        needsEmailConfirmation: true,
        email: cleanEmail,
        message: 'Account created! Please check your email and click the confirmation link, then sign in.',
      };
    }

    // Check if an admin already assigned a vehicle to this email
    const { data: matchedVehicles } = await supabase
      .from('vehicles')
      .select('*')
      .ilike('driver_email', cleanEmail);
    const assignedVeh = matchedVehicles?.[0] || null;

    const { data: insertedProfile, error: profErr } = await supabase
      .from('profiles')
      .insert({
        id: signUpData.user.id,
        company_id: assignedVeh?.company_id || null,
        role: 'driver',
        driver_code: assignedVeh?.driver_code || `DRV-${String(Date.now()).slice(-4)}`,
        full_name: fullName.trim(),
        email: cleanEmail,
        mobile: String(mobile || '').trim(),
        vehicle_id: assignedVeh?.id || null,
      })
      .select()
      .single();
    if (profErr) throw makeError(profErr.message, 400);

    if (assignedVeh) {
      await supabase
        .from('vehicles')
        .update({ driver_profile_id: signUpData.user.id })
        .eq('id', assignedVeh.id);
    }

    let company = null;
    if (insertedProfile.company_id) {
      const { data: c } = await supabase
        .from('companies')
        .select('*')
        .eq('id', insertedProfile.company_id)
        .maybeSingle();
      company = mapCompany(c);
    }

    return {
      token: signUpData.session.access_token,
      user: mapProfile(insertedProfile),
      company,
      vehicle: mapVehicle(assignedVeh),
    };
  }

  // Logistics Admin + Fleet registration
  if (pathOnly === '/auth/register-company' && method === 'POST') {
    const { fullName, email, mobile, companyName, password, vehicles } = body;
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!fullName?.trim() || !cleanEmail || !mobile?.trim() || !companyName?.trim()) {
      throw makeError('Full Name, Email, Mobile Number, and Company Name are required.', 400);
    }
    if (!password || String(password).length < 6) {
      throw makeError('Please set an admin password of at least 6 characters.', 400);
    }
    if (!Array.isArray(vehicles) || vehicles.length === 0) {
      throw makeError('Please register at least one electric vehicle.', 400);
    }

    const { data: signUpData, error: signUpErr } = await supabase.auth.signUp({
      email: cleanEmail,
      password: String(password),
      options: { data: { full_name: fullName.trim(), company_name: companyName.trim() } },
    });
    if (signUpErr) throw makeError(signUpErr.message, 400);
    if (!signUpData?.user) throw makeError('Could not create admin account.', 500);

    if (!signUpData.session) {
      return {
        needsEmailConfirmation: true,
        email: cleanEmail,
        message: 'Admin account created! Please verify your email using the link we sent, then sign in to finish setup.',
      };
    }

    const { data: companyRow, error: compErr } = await supabase
      .from('companies')
      .insert({
        admin_user_id: signUpData.user.id,
        name: companyName.trim(),
        admin_name: fullName.trim(),
        email: cleanEmail,
        mobile: String(mobile).replace(/\D/g, ''),
        city: 'Nagpur',
      })
      .select()
      .single();
    if (compErr) throw makeError(compErr.message, 400);

    const { data: profileRow, error: profErr } = await supabase
      .from('profiles')
      .insert({
        id: signUpData.user.id,
        company_id: companyRow.id,
        role: 'admin',
        full_name: fullName.trim(),
        email: cleanEmail,
        mobile: String(mobile).replace(/\D/g, ''),
      })
      .select()
      .single();
    if (profErr) throw makeError(profErr.message, 400);

    const baseNum = 101;
    const vehPayload = vehicles.map((raw, i) => {
      const driverCode = `DRV-${baseNum + i}`;
      const isOrig = raw.batteryOriginal !== false;
      const cap = Number(raw.batteryCapacityKwh) > 0 ? Number(raw.batteryCapacityKwh) : 42;
      const claimedRange = Number(raw.claimedRangeKm) > 0 ? Number(raw.claimedRangeKm) : null;
      const eff = claimedRange && cap ? Number((claimedRange / cap).toFixed(2)) : 5.0;
      const jitterLat = ((i % 4) - 1.5) * 0.012;
      const jitterLng = (Math.floor(i / 4) - 0.5) * 0.015;
      return {
        company_id: companyRow.id,
        plate_number: String(raw.plateNumber).trim().toUpperCase(),
        manufacturer: raw.manufacturer?.trim() || '',
        model: raw.model?.trim() || 'Electric Cargo Van',
        vehicle_class: raw.vehicleClass?.trim() || '',
        logistics_use: raw.logisticsUse?.trim() || '',
        claimed_range_km: claimedRange,
        payload_kg: raw.payloadKg ?? null,
        gvw_kg: raw.gvwKg ?? null,
        max_speed_kmph: raw.maxSpeedKmph ?? null,
        motor_power_kw: raw.motorPowerKw ?? null,
        charging_time_hours: raw.chargingTimeHours ?? null,
        spec_source: raw.specSource?.trim() || '',
        driver_code: driverCode,
        driver_name: String(raw.driverName).trim(),
        driver_email: raw.driverEmail?.trim().toLowerCase() || null,
        purchase_year: Number(raw.purchaseYear) || new Date().getFullYear(),
        battery_original: isOrig,
        battery_purchase_date: isOrig
          ? `${raw.purchaseYear || new Date().getFullYear()}-01-15`
          : raw.batteryPurchaseDate,
        battery_capacity_kwh: cap,
        battery_percent: Math.max(62, 92 - i * 6),
        battery_health: 96,
        efficiency_km_per_kwh: eff,
        cycle_count: 40,
        status: 'available',
        location_name: HUB_LOCATION.name,
        lat: Number((HUB_LOCATION.lat + jitterLat).toFixed(4)),
        lng: Number((HUB_LOCATION.lng + jitterLng).toFixed(4)),
        speed_kmh: 0,
        odometer_km: 1200,
        data_source: 'simulated',
      };
    });

    const { data: createdVehRows, error: vehErr } = await supabase
      .from('vehicles')
      .insert(vehPayload)
      .select();
    if (vehErr) throw makeError(vehErr.message, 400);

    // Seed company settings, initial energy logs, and welcome alert
    await supabase.from('company_settings').insert({ company_id: companyRow.id });
    const logRows = [];
    Object.entries(DEFAULT_ENERGY_LOGS).forEach(([bucket, items]) => {
      items.forEach((item, idx) => {
        logRows.push({
          company_id: companyRow.id,
          bucket_type: bucket,
          sort_order: idx,
          label: item.label,
          consumption_kwh: item.consumptionKwh,
          recovered_kwh: item.recoveredKwh,
          deliveries: item.deliveries,
          utilization: item.utilization,
        });
      });
    });
    await supabase.from('energy_logs').insert(logRows);
    await supabase.from('notifications').insert({
      company_id: companyRow.id,
      target_role: 'admin',
      title: 'Fleet Registered Successfully',
      message: `${companyRow.name} onboarded with ${createdVehRows.length} electric vehicle(s) on Supabase.`,
      type: 'system',
      severity: 'info',
    });
    await supabase.from('activities').insert({
      company_id: companyRow.id,
      title: `${companyRow.name} onboarded`,
      detail: `${createdVehRows.length} EVs registered by ${companyRow.admin_name}`,
      type: 'completed',
    });

    const generatedDrivers = (createdVehRows || []).map((v) => ({
      driverId: v.driver_code,
      driverName: v.driver_name,
      plateNumber: v.plate_number,
      driverEmail: v.driver_email || null,
      tempPassword: 'Sign up via Driver tab with assigned email',
    }));

    return {
      token: signUpData.session.access_token,
      user: mapProfile(profileRow),
      company: mapCompany(companyRow),
      vehicles: (createdVehRows || []).map(mapVehicle),
      generatedDrivers,
    };
  }

  if (pathOnly === '/auth/forgot-password' && method === 'POST') {
    const email = String(body.identifier || '').trim().toLowerCase();
    if (!email || !email.includes('@')) {
      throw makeError('Please enter your registered email address.', 400);
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    if (error) throw makeError(error.message, 400);
    return { message: `Password reset email sent to ${email}. Check your inbox.` };
  }

  // Public charging stations lookup (works for both signed-out and signed-in views)
  if (pathOnly === '/charging-stations') {
    const { data: rows, error } = await supabase.from('charging_stations').select('*');
    if (error) throw makeError(error.message, 500);
    const lat = Number(params.get('lat')) || HUB_LOCATION.lat;
    const lng = Number(params.get('lng')) || HUB_LOCATION.lng;
    const soc = Number(params.get('batteryPercent')) || 40;
    const cap = Number(params.get('capacityKwh')) || 42;
    return { stations: rankStations((rows || []).map(mapStation), lat, lng, soc, cap), dataSource: 'simulated' };
  }

  // --- PROTECTED ENDPOINTS ---
  const ctx = await getCurrentContext();
  const { authUser, user, company } = ctx;

  if (pathOnly === '/auth/me') {
    let vehicle = null;
    if (user.role === 'driver') {
      const vRow = await linkDriverVehicleIfMatched(authUser, ctx.profileRow);
      vehicle = mapVehicle(vRow);
    }
    return { user, company, vehicle };
  }

  // --- DRIVER ---
  if (pathOnly === '/driver/dashboard') {
    const vRow = await linkDriverVehicleIfMatched(authUser, ctx.profileRow);
    const vehicle = mapVehicle(vRow);

    const { data: delRows } = user.companyId
      ? await supabase
          .from('deliveries')
          .select('*')
          .or(`driver_profile_id.eq.${authUser.id},driver_code.eq.${user.driverId || '__none__'}`)
          .order('assigned_at', { ascending: false })
      : { data: [] };

    const myDeliveries = (delRows || []).map(mapDelivery);
    const activeDelivery =
      myDeliveries.find((d) => ['in_transit', 'picked_up', 'assigned'].includes(d.status)) || null;

    const { data: notifRows } = user.companyId
      ? await supabase
          .from('notifications')
          .select('*')
          .order('created_at', { ascending: false })
      : { data: [] };

    const unreadNotifications = (notifRows || []).filter((n) => !n.read).length;

    const { data: stRows } = await supabase.from('charging_stations').select('*');
    const nearbyStations = vehicle
      ? rankStations(
          (stRows || []).map(mapStation),
          vehicle.currentLocation.lat,
          vehicle.currentLocation.lng,
          vehicle.batteryPercent,
          vehicle.batteryCapacityKwh
        ).slice(0, 3)
      : (stRows || []).map(mapStation).slice(0, 3);

    return {
      driver: user,
      vehicle,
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
    };
  }

  if (pathOnly === '/driver/profile') {
    const vRow = await linkDriverVehicleIfMatched(authUser, ctx.profileRow);
    const { data: delRows } = user.companyId
      ? await supabase
          .from('deliveries')
          .select('*')
          .or(`driver_profile_id.eq.${authUser.id},driver_code.eq.${user.driverId || '__none__'}`)
          .order('assigned_at', { ascending: false })
      : { data: [] };

    return {
      driver: user,
      company,
      vehicle: mapVehicle(vRow),
      deliveryHistory: (delRows || []).map(mapDelivery),
    };
  }

  // --- VEHICLES ---
  if (pathOnly === '/vehicles' && method === 'GET') {
    const { data: rows, error } = await supabase
      .from('vehicles')
      .select('*')
      .order('created_at', { ascending: true });
    if (error) throw makeError(error.message, 500);
    return { vehicles: (rows || []).map(mapVehicle) };
  }

  if (pathOnly === '/vehicles' && method === 'POST') {
    if (user.role !== 'admin') throw makeError('Admin access required.', 403);
    const { data: existing } = await supabase.from('vehicles').select('id');
    const driverCode = `DRV-${100 + (existing?.length || 0) + 1}`;
    const cap = Number(body.batteryCapacityKwh) > 0 ? Number(body.batteryCapacityKwh) : 42;
    const isOrig = body.batteryOriginal !== false;
    const { data: row, error } = await supabase
      .from('vehicles')
      .insert({
        company_id: user.companyId,
        plate_number: String(body.plateNumber || '').trim().toUpperCase(),
        manufacturer: body.manufacturer?.trim() || '',
        model: body.model?.trim() || 'Electric Cargo Van',
        vehicle_class: body.vehicleClass?.trim() || '',
        logistics_use: body.logisticsUse?.trim() || '',
        claimed_range_km: body.claimedRangeKm ?? null,
        payload_kg: body.payloadKg ?? null,
        gvw_kg: body.gvwKg ?? null,
        max_speed_kmph: body.maxSpeedKmph ?? null,
        motor_power_kw: body.motorPowerKw ?? null,
        charging_time_hours: body.chargingTimeHours ?? null,
        spec_source: body.specSource?.trim() || '',
        driver_code: driverCode,
        driver_name: String(body.driverName || '').trim(),
        driver_email: body.driverEmail?.trim().toLowerCase() || null,
        purchase_year: Number(body.purchaseYear) || new Date().getFullYear(),
        battery_original: isOrig,
        battery_purchase_date: isOrig ? `${body.purchaseYear || new Date().getFullYear()}-01-15` : body.batteryPurchaseDate,
        battery_capacity_kwh: cap,
        battery_percent: 88,
        battery_health: 96,
        efficiency_km_per_kwh: 5.0,
        status: 'available',
        location_name: HUB_LOCATION.name,
        lat: HUB_LOCATION.lat,
        lng: HUB_LOCATION.lng,
        data_source: 'simulated',
      })
      .select()
      .single();
    if (error) throw makeError(error.message, 400);
    await supabase.from('activities').insert({
      company_id: user.companyId,
      title: 'Vehicle added',
      detail: `${row.plate_number} (${row.driver_name}) added to fleet`,
      type: 'info',
    });
    return {
      vehicle: mapVehicle(row),
      driverCredentials: { driverId: driverCode, driverEmail: row.driver_email || null },
    };
  }

  const vehMatch = pathOnly.match(/^\/vehicles\/([^/]+)$/);
  if (vehMatch && method === 'PATCH') {
    const patch = {};
    if (body.status) patch.status = body.status;
    if (body.batteryPercent !== undefined) patch.battery_percent = Number(body.batteryPercent);
    if (body.driverName) patch.driver_name = body.driverName;
    if (body.driverEmail !== undefined) patch.driver_email = body.driverEmail?.trim().toLowerCase() || null;
    patch.last_updated = new Date().toISOString();
    const { data: row, error } = await supabase
      .from('vehicles')
      .update(patch)
      .eq('id', vehMatch[1])
      .select()
      .single();
    if (error) throw makeError(error.message, 400);
    return { vehicle: mapVehicle(row) };
  }

  if (vehMatch && method === 'DELETE') {
    const { error } = await supabase.from('vehicles').delete().eq('id', vehMatch[1]);
    if (error) throw makeError(error.message, 400);
    return { deleted: true };
  }

  // --- TRACKING / BATTERY ---
  if (pathOnly === '/tracking') {
    const { data: rows, error } = await supabase.from('vehicles').select('*');
    if (error) throw makeError(error.message, 500);
    return { vehicles: (rows || []).map(mapVehicle), dataSource: 'simulated' };
  }

  if (pathOnly === '/battery/health') {
    const { data: rows, error } = await supabase.from('vehicles').select('*');
    if (error) throw makeError(error.message, 500);
    const vehicles = (rows || []).map(mapVehicle);
    const alerts = vehicles
      .filter((v) => v.batteryStatus !== 'good')
      .map((v) => ({
        vehicleId: v.id,
        plateNumber: v.plateNumber,
        severity: v.batteryStatus === 'critical' ? 'critical' : 'warning',
        message: v.recommendation,
      }));
    return {
      vehicles,
      alerts,
      summary: {
        total: vehicles.length,
        good: vehicles.filter((v) => v.batteryStatus === 'good').length,
        moderate: vehicles.filter((v) => v.batteryStatus === 'moderate').length,
        critical: vehicles.filter((v) => v.batteryStatus === 'critical').length,
        avgHealth: vehicles.length ? Math.round(vehicles.reduce((s, v) => s + v.batteryHealth, 0) / vehicles.length) : 0,
        avgCharge: vehicles.length ? Math.round(vehicles.reduce((s, v) => s + v.batteryPercent, 0) / vehicles.length) : 0,
      },
      dataSource: 'simulated',
    };
  }

  // --- DASHBOARD OVERVIEW ---
  if (pathOnly === '/dashboard/overview') {
    const [vehRes, delRes, notifRes, logRes, actRes, stRes] = await Promise.all([
      supabase.from('vehicles').select('*'),
      supabase.from('deliveries').select('*'),
      supabase.from('notifications').select('*'),
      supabase.from('energy_logs').select('*').order('sort_order', { ascending: true }),
      supabase.from('activities').select('*').order('created_at', { ascending: false }).limit(8),
      supabase.from('charging_stations').select('*'),
    ]);

    const vehicles = (vehRes.data || []).map(mapVehicle);
    const deliveries = (delRes.data || []).map(mapDelivery);
    const unreadAlerts = (notifRes.data || []).filter((n) => !n.read).length;

    const energyLogs = { daily: [], weekly: [], monthly: [] };
    (logRes.data || []).forEach((r) => {
      if (energyLogs[r.bucket_type]) {
        energyLogs[r.bucket_type].push({
          label: r.label,
          consumptionKwh: Number(r.consumption_kwh),
          recoveredKwh: Number(r.recovered_kwh),
          deliveries: r.deliveries,
          utilization: r.utilization,
        });
      }
    });
    if (!energyLogs.daily.length) Object.assign(energyLogs, DEFAULT_ENERGY_LOGS);

    const totalVehicles = vehicles.length;
    const totalEnergyConsumption = Number(energyLogs.daily.reduce((s, i) => s + i.consumptionKwh, 0).toFixed(1));
    const regenRecoveredKwh = Number(energyLogs.daily.reduce((s, i) => s + i.recoveredKwh, 0).toFixed(1));
    const totalCap = vehicles.reduce((s, v) => s + (v.batteryCapacityKwh || 40), 0);
    const buckets = { good: 0, moderate: 0, critical: 0 };
    vehicles.forEach((v) => {
      buckets[v.batteryStatus] += 1;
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
        deliveries: deliveries.filter((d) => d.vehicleId === v.id).length,
      }))
      .sort((a, b) => a.kWhPer100km - b.kWhPer100km);
    const maxK = energyByVehicle.length ? Math.max(...energyByVehicle.map((r) => r.kWhPer100km)) : 0;
    const stations = stRes.data || [];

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
        unreadAlerts,
      },
      statusDistribution: [
        { name: 'Available', value: vehicles.filter((v) => v.status === 'available').length, color: '#10B981' },
        { name: 'On Delivery', value: vehicles.filter((v) => v.status === 'on_delivery').length, color: '#0EA5E9' },
        { name: 'Charging', value: vehicles.filter((v) => v.status === 'charging').length, color: '#F59E0B' },
        { name: 'Maintenance', value: vehicles.filter((v) => v.status === 'maintenance').length, color: '#EF4444' },
      ],
      batteryOverview: {
        ...buckets,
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
        stationName: stations[i % Math.max(stations.length, 1)]?.name || HUB_LOCATION.name,
        period: v.status === 'charging' ? 'active' : v.batteryPercent < 35 ? 'priority' : 'off_peak',
      })),
      energyLogs,
      dailyEnergy: energyLogs.daily,
      weeklyUtilization: energyLogs.weekly,
      sparks: {
        energy: energyLogs.daily.map((d) => d.consumptionKwh),
        utilization: energyLogs.weekly.map((w) => w.utilization),
        efficiency: effPerVeh.map((e) => e.efficiencyPct),
        deliveries: energyLogs.daily.map((d) => d.deliveries),
      },
      trends: { energy: -4.2, batteryUtilization: 3.1, chargingEfficiency: 1.4, available: 0 },
      deliveryStats: {
        total: deliveries.length,
        completed: deliveries.filter((d) => d.status === 'completed').length,
        inTransit: deliveries.filter((d) => d.status === 'in_transit').length,
        pickedUp: deliveries.filter((d) => d.status === 'picked_up').length,
        assigned: deliveries.filter((d) => d.status === 'assigned').length,
        pending: deliveries.filter((d) => d.status === 'pending').length,
      },
      recentActivities: (actRes.data || []).map((a) => ({
        id: a.id,
        title: a.title,
        detail: a.detail,
        type: a.type,
        createdAt: a.created_at,
      })),
      dataSource: 'simulated',
    };
  }

  // --- DELIVERIES ---
  if (pathOnly === '/deliveries/recommend' && method === 'POST') {
    const { data: rows } = await supabase.from('vehicles').select('*');
    const vehicles = (rows || []).map(mapVehicle);
    const p = resolveCoords(body.pickupLocation);
    const d = resolveCoords(body.dropLocation);
    const dist = Math.max(2, haversineKm(p.lat, p.lng, d.lat, d.lng));
    const recommendations = vehicles
      .map((v) => ({
        vehicle: v,
        estimatedRangeKm: v.estimatedRangeKm,
        estimatedEnergyKwh: Number((dist / (v.efficiencyKmPerKwh || 5)).toFixed(1)),
        score: Math.round(v.batteryPercent * 0.5 + v.batteryHealth * 0.3 + (v.status === 'available' ? 20 : 0)),
        reasons: [
          `Battery at ${v.batteryPercent}% (${v.estimatedRangeKm} km est. range)`,
          v.status === 'available' ? 'Currently available at hub' : `Status: ${v.status}`,
        ],
      }))
      .sort((a, b) => b.score - a.score);
    return { distanceKm: dist, recommendations };
  }

  if (pathOnly === '/deliveries' && method === 'POST') {
    const { data: vRow } = await supabase.from('vehicles').select('*').eq('id', body.vehicleId).single();
    if (!vRow) throw makeError('Selected vehicle not found.', 404);
    const p = resolveCoords(body.pickupLocation);
    const d = resolveCoords(body.dropLocation);
    const dist = Math.max(2, haversineKm(p.lat, p.lng, d.lat, d.lng));
    const code = `DLV-${Math.floor(2100 + Math.random() * 800)}`;
    const eta = Math.max(10, Math.round((dist / 28) * 60));

    const { data: delRow, error } = await supabase
      .from('deliveries')
      .insert({
        code,
        company_id: user.companyId,
        vehicle_id: vRow.id,
        vehicle_plate: vRow.plate_number,
        driver_profile_id: vRow.driver_profile_id || null,
        driver_code: vRow.driver_code,
        driver_name: vRow.driver_name,
        pickup_location: body.pickupLocation || p.name,
        pickup_lat: p.lat,
        pickup_lng: p.lng,
        drop_location: body.dropLocation || d.name,
        drop_lat: d.lat,
        drop_lng: d.lng,
        distance_km: dist,
        priority: body.priority || 'medium',
        status: 'assigned',
        cargo_weight_kg: Number(body.cargoWeightKg) || 250,
        estimated_energy_kwh: Number((dist / (vRow.efficiency_km_per_kwh || 5)).toFixed(1)),
        eta_minutes: eta,
        notes: body.notes || '',
      })
      .select()
      .single();
    if (error) throw makeError(error.message, 400);

    await supabase
      .from('vehicles')
      .update({ status: 'on_delivery', destination: delRow.drop_location, eta_minutes: eta, last_updated: new Date().toISOString() })
      .eq('id', vRow.id);

    await supabase.from('notifications').insert({
      company_id: user.companyId,
      target_role: 'driver',
      driver_code: vRow.driver_code,
      title: 'New Delivery Assigned',
      message: `${code}: ${delRow.pickup_location} → ${delRow.drop_location} (${dist} km).`,
      type: 'delivery',
      severity: body.priority === 'high' ? 'warning' : 'info',
    });

    await supabase.from('activities').insert({
      company_id: user.companyId,
      title: `Vehicle allotted (${code})`,
      detail: `${vRow.plate_number} assigned ${delRow.pickup_location} → ${delRow.drop_location}`,
      type: 'delivery',
    });

    return { delivery: mapDelivery(delRow) };
  }

  const statusMatch = pathOnly.match(/^\/deliveries\/([^/]+)\/status$/);
  if (statusMatch && method === 'PATCH') {
    const patch = { status: body.status };
    if (body.status === 'picked_up') patch.picked_up_at = new Date().toISOString();
    if (body.status === 'completed') {
      patch.completed_at = new Date().toISOString();
      patch.eta_minutes = 0;
    }
    const { data: delRow, error } = await supabase
      .from('deliveries')
      .update(patch)
      .eq('id', statusMatch[1])
      .select()
      .single();
    if (error) throw makeError(error.message, 400);

    if (delRow?.vehicle_id) {
      await supabase
        .from('vehicles')
        .update({
          status: body.status === 'completed' ? 'available' : 'on_delivery',
          speed_kmh: body.status === 'in_transit' ? 36 : 0,
          destination: body.status === 'completed' ? null : delRow.drop_location,
          last_updated: new Date().toISOString(),
        })
        .eq('id', delRow.vehicle_id);
    }
    return { delivery: mapDelivery(delRow) };
  }

  // --- ROUTES ---
  if (pathOnly === '/routes/optimize' && method === 'POST') {
    const [{ data: vRows }, { data: sRows }] = await Promise.all([
      supabase.from('vehicles').select('*'),
      supabase.from('charging_stations').select('*'),
    ]);
    const v = mapVehicle((vRows || []).find((x) => x.id === body.vehicleId) || vRows?.[0]);
    const p = resolveCoords(body.pickupLocation);
    const d = resolveCoords(body.dropLocation);
    const dist = Math.max(3, haversineKm(p.lat, p.lng, d.lat, d.lng));
    const soc = Number(body.currentBatteryPercent ?? v?.batteryPercent ?? 70);
    const energy = Number((dist / (v?.efficiencyKmPerKwh || 5)).toFixed(1));
    const endSoc = Math.max(5, Math.round(soc - (energy / (v?.batteryCapacityKwh || 40)) * 100));
    return {
      recommendedRoute: {
        id: 'eco-1',
        name: 'Energy-Optimal Corridor',
        distanceKm: dist,
        estimatedTimeMinutes: Math.round((dist / 30) * 60),
        estimatedEnergyKwh: energy,
        batteryAfterTripPercent: endSoc,
        chargingRequired: endSoc < 20,
        coordinates: [
          [p.lat, p.lng],
          [(p.lat + d.lat) / 2 + 0.008, (p.lng + d.lng) / 2 - 0.006],
          [d.lat, d.lng],
        ],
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
      recommendedChargingStops:
        endSoc < 25 ? rankStations((sRows || []).map(mapStation), d.lat, d.lng, endSoc, v?.batteryCapacityKwh || 42).slice(0, 2) : [],
      dataSource: 'simulated',
    };
  }

  // --- NOTIFICATIONS ---
  if (pathOnly === '/notifications' && method === 'GET') {
    if (!user.companyId) return { notifications: [] };
    const { data: rows, error } = await supabase
      .from('notifications')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw makeError(error.message, 500);
    return { notifications: (rows || []).map(mapNotification) };
  }

  if (pathOnly === '/notifications' && method === 'POST') {
    if (user.role !== 'admin') throw makeError('Admin access required.', 403);
    const { data: row, error } = await supabase
      .from('notifications')
      .insert({
        company_id: user.companyId,
        target_role: body.targetRole || 'driver',
        driver_code: body.targetRole === 'driver' ? body.driverId || null : null,
        title: String(body.title || '').trim(),
        message: String(body.message || '').trim(),
        type: body.type || 'instruction',
        severity: body.severity || 'info',
      })
      .select()
      .single();
    if (error) throw makeError(error.message, 400);
    await supabase.from('activities').insert({
      company_id: user.companyId,
      title: 'Notification dispatched',
      detail: `${row.title} → ${row.driver_code || row.target_role}`,
      type: 'info',
    });
    return { notification: mapNotification(row) };
  }

  const readMatch = pathOnly.match(/^\/notifications\/([^/]+)\/read$/);
  if (readMatch && method === 'PATCH') {
    const { data: row, error } = await supabase
      .from('notifications')
      .update({ read: true })
      .eq('id', readMatch[1])
      .select()
      .single();
    if (error) throw makeError(error.message, 400);
    return { notification: mapNotification(row) };
  }

  // --- SETTINGS ---
  if (pathOnly === '/settings' && method === 'GET') {
    const { data: row } = await supabase
      .from('company_settings')
      .select('*')
      .eq('company_id', user.companyId)
      .maybeSingle();
    return { settings: mapSettings(row), company, storageMode: 'supabase postgres' };
  }

  if (pathOnly === '/settings' && method === 'PUT') {
    if (user.role !== 'admin') throw makeError('Admin access required.', 403);
    const { data: row, error } = await supabase
      .from('company_settings')
      .upsert({
        company_id: user.companyId,
        low_battery_threshold: Number(body.lowBatteryThreshold ?? 25),
        critical_health_threshold: Number(body.criticalHealthThreshold ?? 75),
        min_safety_reserve_percent: Number(body.minSafetyReservePercent ?? 15),
        default_charging_target_percent: Number(body.defaultChargingTargetPercent ?? 85),
        map_provider: body.mapProvider || 'openstreetmap',
        notifications_enabled: Boolean(body.notificationsEnabled ?? true),
        email_alerts: Boolean(body.emailAlerts ?? true),
        sms_alerts: Boolean(body.smsAlerts ?? false),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();
    if (error) throw makeError(error.message, 400);
    if (body.companyName?.trim()) {
      await supabase.from('companies').update({ name: body.companyName.trim() }).eq('id', user.companyId);
    }
    return { settings: mapSettings(row), saved: true };
  }

  throw makeError(`Unsupported Supabase endpoint: ${pathOnly}`, 404);
}
