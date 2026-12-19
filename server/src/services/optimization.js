import { NAMED_LOCATIONS, HUB_LOCATION } from '../data/seedData.js';

const EARTH_RADIUS_KM = 6371;

export function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function resolveCoords(locationInput) {
  if (!locationInput) return { ...HUB_LOCATION };
  if (typeof locationInput === 'object' && typeof locationInput.lat === 'number') {
    return locationInput;
  }
  const needle = String(locationInput).trim().toLowerCase();
  const exact = NAMED_LOCATIONS.find((l) => l.name.toLowerCase() === needle);
  if (exact) return exact;

  const partial = NAMED_LOCATIONS.find(
    (l) =>
      needle.includes(l.name.toLowerCase().split(' ')[0]) ||
      l.name.toLowerCase().includes(needle)
  );
  if (partial) return partial;

  // Deterministic pseudo-offset near Nagpur center for custom text addresses
  let hash = 0;
  for (let i = 0; i < needle.length; i += 1) {
    hash = (hash * 31 + needle.charCodeAt(i)) % 10000;
  }
  const latOffset = ((hash % 200) - 100) / 1600;
  const lngOffset = (((Math.floor(hash / 100)) % 200) - 100) / 1600;
  return {
    name: String(locationInput),
    lat: Number((HUB_LOCATION.lat + latOffset).toFixed(4)),
    lng: Number((HUB_LOCATION.lng + lngOffset).toFixed(4)),
  };
}

export function estimateRangeKm(vehicle) {
  const effectiveCapacity = vehicle.batteryCapacityKwh * (vehicle.batteryHealth / 100);
  const usableKwh = effectiveCapacity * (vehicle.batteryPercent / 100);
  const efficiency = vehicle.efficiencyKmPerKwh || 4.8;
  return Number((usableKwh * efficiency).toFixed(1));
}

export function classifyBatteryHealth(batteryHealth, batteryPercent) {
  if (batteryHealth < 70 || batteryPercent < 20) return 'critical';
  if (batteryHealth < 85 || batteryPercent < 35) return 'moderate';
  return 'good';
}

export function getBatteryRecommendation(vehicle) {
  const status = classifyBatteryHealth(vehicle.batteryHealth, vehicle.batteryPercent);
  if (vehicle.batteryHealth < 70) {
    return 'Schedule battery pack diagnostic and cell balancing inspection before next long-haul route.';
  }
  if (vehicle.batteryPercent < 20) {
    return 'Charge immediately at nearest DC Fast Charger to avoid deep-discharge wear.';
  }
  if (vehicle.batteryPercent < 35) {
    return 'Plan a 25–35 min top-up to 85% before accepting medium/long deliveries.';
  }
  if (vehicle.batteryHealth < 85) {
    return 'Avoid frequent 100% charging; prefer 20%–85% range to extend cell lifespan.';
  }
  if (status === 'good') {
    return 'Optimal battery condition. Suitable for all scheduled delivery tiers.';
  }
  return 'Monitor charge efficiency during peak afternoon ambient temperatures.';
}

/**
 * Deterministic multi-factor vehicle allocation scorer.
 * Considers: availability, remaining range vs distance (+ safety buffer), battery SoC,
 * battery SoH, and deadhead proximity to pickup location.
 */
export function recommendVehicles({ vehicles, pickupLocation, dropLocation, priority = 'medium' }) {
  const pickup = resolveCoords(pickupLocation);
  const drop = resolveCoords(dropLocation);
  const roadFactor = 1.28;
  const deliveryDistanceKm = Math.max(
    2.4,
    Number((haversineKm(pickup.lat, pickup.lng, drop.lat, drop.lng) * roadFactor).toFixed(1))
  );
  const priorityBuffer = priority === 'high' ? 1.35 : priority === 'medium' ? 1.25 : 1.15;

  const scored = vehicles.map((v) => {
    const distanceToPickupKm = Number(
      (haversineKm(v.currentLocation.lat, v.currentLocation.lng, pickup.lat, pickup.lng) * roadFactor).toFixed(1)
    );
    const totalTripKm = Number((distanceToPickupKm + deliveryDistanceKm).toFixed(1));
    const rangeKm = estimateRangeKm(v);
    const requiredRangeKm = Number((totalTripKm * priorityBuffer).toFixed(1));
    const canComplete = rangeKm >= totalTripKm;
    const hasSafetyMargin = rangeKm >= requiredRangeKm;

    // Weighted score out of 100
    const availabilityScore =
      v.status === 'available' ? 30 : v.status === 'charging' ? 10 : v.status === 'on_delivery' ? 4 : 0;
    const batteryScore = Math.round((Math.min(v.batteryPercent, 100) / 100) * 25);
    const healthScore = Math.round((Math.min(v.batteryHealth, 100) / 100) * 18);
    const rangeScore = canComplete
      ? hasSafetyMargin
        ? 17
        : 11
      : Math.max(0, Math.round((rangeKm / Math.max(totalTripKm, 1)) * 8));
    const proximityScore = Math.max(0, Math.round(10 - Math.min(distanceToPickupKm, 20) * 0.45));

    const totalScore = Math.min(
      100,
      availabilityScore + batteryScore + healthScore + rangeScore + proximityScore
    );

    const reasons = [];
    if (v.status === 'available') {
      reasons.push('Immediately available for dispatch');
    } else if (v.status === 'charging') {
      reasons.push(`Currently charging (${v.batteryPercent}% SoC) — delay expected`);
    } else if (v.status === 'on_delivery') {
      reasons.push('Currently assigned to an active route');
    } else {
      reasons.push('Flagged for maintenance — not recommended');
    }

    if (hasSafetyMargin) {
      reasons.push(`Estimated range (${rangeKm} km) comfortably covers ${totalTripKm} km total trip`);
    } else if (canComplete) {
      reasons.push(`Range (${rangeKm} km) covers trip but leaves tight safety reserve`);
    } else {
      reasons.push(`Insufficient range (${rangeKm} km vs ${totalTripKm} km needed)`);
    }

    if (v.batteryHealth >= 90) {
      reasons.push(`Excellent battery health (${v.batteryHealth}% SoH)`);
    } else if (v.batteryHealth >= 75) {
      reasons.push(`Moderate battery health (${v.batteryHealth}% SoH)`);
    } else {
      reasons.push(`Degraded battery health (${v.batteryHealth}% SoH)`);
    }

    if (distanceToPickupKm <= 4) {
      reasons.push(`Close to pickup (${distanceToPickupKm} km away)`);
    } else {
      reasons.push(`${distanceToPickupKm} km deadhead distance to pickup`);
    }

    const estimatedEnergyKwh = Number(
      (totalTripKm / Math.max(v.efficiencyKmPerKwh || 4.8, 3)).toFixed(2)
    );

    return {
      vehicleId: v.id,
      plateNumber: v.plateNumber,
      model: v.model,
      driverId: v.driverId,
      driverName: v.driverName,
      status: v.status,
      batteryPercent: v.batteryPercent,
      batteryHealth: v.batteryHealth,
      batteryCapacityKwh: v.batteryCapacityKwh,
      rangeKm,
      distanceToPickupKm,
      deliveryDistanceKm,
      totalTripKm,
      estimatedEnergyKwh,
      score: totalScore,
      eligible: v.status !== 'maintenance' && canComplete,
      breakdown: {
        availability: availabilityScore,
        battery: batteryScore,
        health: healthScore,
        range: rangeScore,
        proximity: proximityScore,
      },
      reasons,
    };
  });

  scored.sort((a, b) => b.score - a.score);

  return {
    pickup,
    drop,
    deliveryDistanceKm,
    priority,
    algorithm: 'Multi-factor weighted scoring (availability, SoC, SoH, range margin, proximity)',
    dataSource: 'simulated',
    recommendations: scored,
  };
}

function interpolateRoutePoints(start, end, curveOffset = 0, steps = 8) {
  const points = [];
  const dLat = end.lat - start.lat;
  const dLng = end.lng - start.lng;
  const perpLat = -dLng;
  const perpLng = dLat;

  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const bell = Math.sin(t * Math.PI);
    points.push([
      Number((start.lat + dLat * t + perpLat * curveOffset * bell).toFixed(5)),
      Number((start.lng + dLng * t + perpLng * curveOffset * bell).toFixed(5)),
    ]);
  }
  return points;
}

export function estimateChargeMinutes(batteryPercent, targetPercent, capacityKwh, chargerKw) {
  const neededPercent = Math.max(0, targetPercent - batteryPercent);
  const kwhNeeded = (neededPercent / 100) * capacityKwh;
  if (kwhNeeded <= 0) return 0;
  // Simple taper factor for charging above 80%
  const taperMultiplier = targetPercent > 80 ? 1.18 : 1.0;
  const effectiveKw = Math.max(7, chargerKw * 0.85);
  return Math.max(8, Math.round((kwhNeeded / effectiveKw) * 60 * taperMultiplier));
}

export function recommendChargingStations({ stations, lat, lng, batteryPercent = 40, capacityKwh = 42, targetPercent = 85 }) {
  const originLat = typeof lat === 'number' ? lat : HUB_LOCATION.lat;
  const originLng = typeof lng === 'number' ? lng : HUB_LOCATION.lng;

  return stations
    .map((s) => {
      const distanceKm = Number((haversineKm(originLat, originLng, s.lat, s.lng) * 1.25).toFixed(1));
      const estimatedChargeMinutes = estimateChargeMinutes(
        batteryPercent,
        targetPercent,
        capacityKwh,
        s.chargingSpeedKw
      );
      const availabilityRatio = s.totalPoints > 0 ? s.availablePoints / s.totalPoints : 0;
      const availabilityScore = s.availablePoints > 0 ? Math.round(availabilityRatio * 40) : 0;
      const distanceScore = Math.max(0, Math.round(35 - Math.min(distanceKm, 25) * 1.3));
      const speedScore = Math.round((Math.min(s.chargingSpeedKw, 150) / 150) * 25);
      const suitabilityScore = s.availablePoints > 0 ? Math.min(100, availabilityScore + distanceScore + speedScore) : 10;

      return {
        ...s,
        distanceKm,
        estimatedChargeMinutes,
        suitabilityScore,
        recommendedReason:
          s.availablePoints === 0
            ? 'Currently full — consider an alternate hub'
            : `${s.availablePoints}/${s.totalPoints} ports open · ${s.chargingSpeedKw} kW · ${distanceKm} km away`,
      };
    })
    .sort((a, b) => b.suitabilityScore - a.suitabilityScore);
}

export function optimizeRoutes({ vehicle, pickupLocation, dropLocation, currentBatteryPercent, stations }) {
  const pickup = resolveCoords(pickupLocation);
  const drop = resolveCoords(dropLocation);
  const batteryPct = typeof currentBatteryPercent === 'number' ? currentBatteryPercent : vehicle.batteryPercent;
  const capacityKwh = vehicle.batteryCapacityKwh || 42;
  const healthFactor = (vehicle.batteryHealth || 90) / 100;
  const effKmPerKwh = Math.max(3.2, vehicle.efficiencyKmPerKwh || 5.0);
  const availableEnergyKwh = capacityKwh * healthFactor * (batteryPct / 100);

  const straightKm = Math.max(1.8, haversineKm(pickup.lat, pickup.lng, drop.lat, drop.lng));

  const buildRouteOption = ({ id, name, badge, distMult, trafficFactor, energyMult, curveOffset, description }) => {
    const distanceKm = Number((straightKm * distMult).toFixed(1));
    const avgSpeedKmh = Math.max(18, 38 / trafficFactor);
    const travelTimeMinutes = Math.round((distanceKm / avgSpeedKmh) * 60);
    const energyKwh = Number(((distanceKm / effKmPerKwh) * energyMult).toFixed(2));
    const batteryUsedPercent = Number(((energyKwh / (capacityKwh * healthFactor)) * 100).toFixed(1));
    const arrivalBatteryPercent = Number(Math.max(0, batteryPct - batteryUsedPercent).toFixed(1));
    const chargingRequired = arrivalBatteryPercent < 20;

    let recommendedStops = [];
    if (chargingRequired && stations?.length) {
      const midLat = (pickup.lat + drop.lat) / 2;
      const midLng = (pickup.lng + drop.lng) / 2;
      const ranked = recommendChargingStations({
        stations: stations.filter((s) => s.availablePoints > 0),
        lat: midLat,
        lng: midLng,
        batteryPercent: Math.max(12, Math.round(batteryPct - batteryUsedPercent * 0.5)),
        capacityKwh,
        targetPercent: 80,
      });
      if (ranked[0]) {
        recommendedStops = [
          {
            stationId: ranked[0].id,
            name: ranked[0].name,
            location: ranked[0].location,
            lat: ranked[0].lat,
            lng: ranked[0].lng,
            chargingSpeedKw: ranked[0].chargingSpeedKw,
            availablePoints: ranked[0].availablePoints,
            estimatedChargeMinutes: ranked[0].estimatedChargeMinutes,
            reason: 'Arrival battery falls below 20% safety reserve',
          },
        ];
      }
    }

    return {
      id,
      name,
      badge,
      description,
      distanceKm,
      travelTimeMinutes,
      estimatedEnergyKwh: energyKwh,
      batteryUsedPercent,
      arrivalBatteryPercent,
      trafficLevel: trafficFactor > 1.25 ? 'Heavy' : trafficFactor > 1.05 ? 'Moderate' : 'Light',
      chargingRequired,
      recommendedStops,
      polyline: interpolateRoutePoints(pickup, drop, curveOffset),
    };
  };

  const routes = [
    buildRouteOption({
      id: 'route-eco',
      name: 'Recommended Energy-Efficient Route',
      badge: 'Best Efficiency',
      distMult: 1.24,
      trafficFactor: 0.98,
      energyMult: 0.88,
      curveOffset: 0.14,
      description: 'Minimizes stop-and-go braking and balances steady urban speed for lowest kWh consumption.',
    }),
    buildRouteOption({
      id: 'route-short',
      name: 'Shortest Distance Corridor',
      badge: 'Lowest km',
      distMult: 1.15,
      trafficFactor: 1.28,
      energyMult: 1.06,
      curveOffset: -0.05,
      description: 'Shortest geometric distance through central market roads with moderate-to-heavy traffic.',
    }),
    buildRouteOption({
      id: 'route-fast',
      name: 'Express Bypass / Highway Route',
      badge: 'Fastest ETA',
      distMult: 1.38,
      trafficFactor: 0.82,
      energyMult: 1.14,
      curveOffset: -0.26,
      description: 'Higher cruise speed via ring bypass lowers travel time but increases aerodynamic drag.',
    }),
  ];

  const eco = routes[0];
  const baseline = routes[2];
  const energySavedKwh = Number(Math.max(0, baseline.estimatedEnergyKwh - eco.estimatedEnergyKwh).toFixed(2));

  return {
    vehicle: {
      id: vehicle.id,
      plateNumber: vehicle.plateNumber,
      model: vehicle.model,
      batteryCapacityKwh: capacityKwh,
      batteryHealth: vehicle.batteryHealth,
      startingBatteryPercent: batteryPct,
      availableEnergyKwh: Number(availableEnergyKwh.toFixed(2)),
    },
    pickup,
    drop,
    energySavedKwh,
    algorithm: 'Weighted energy-distance-traffic corridor estimation with 20% SoC reserve check',
    dataSource: 'simulated',
    recommendedRoute: eco,
    alternativeRoutes: routes.slice(1),
    allRoutes: routes,
  };
}
