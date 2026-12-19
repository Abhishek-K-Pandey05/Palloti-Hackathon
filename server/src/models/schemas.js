import mongoose from 'mongoose';

const CompanySchema = new mongoose.Schema(
  {
    id: { type: String, unique: true, required: true },
    name: { type: String, required: true },
    adminName: String,
    email: { type: String, required: true },
    mobile: String,
    city: String,
  },
  { timestamps: true }
);

const UserSchema = new mongoose.Schema(
  {
    id: { type: String, unique: true, required: true },
    role: { type: String, enum: ['admin', 'driver'], required: true },
    companyId: String,
    driverId: String,
    name: { type: String, required: true },
    age: Number,
    email: String,
    mobile: String,
    vehicleId: String,
    passwordHash: { type: String, required: true },
  },
  { timestamps: true }
);

const VehicleSchema = new mongoose.Schema(
  {
    id: { type: String, unique: true, required: true },
    companyId: String,
    plateNumber: { type: String, required: true },
    model: String,
    driverId: String,
    driverName: String,
    driverAge: Number,
    purchaseYear: Number,
    batteryOriginal: { type: Boolean, default: true },
    batteryPurchaseDate: String,
    batteryCapacityKwh: Number,
    batteryPercent: Number,
    batteryHealth: Number,
    efficiencyKmPerKwh: Number,
    cycleCount: Number,
    status: {
      type: String,
      enum: ['available', 'on_delivery', 'charging', 'maintenance'],
      default: 'available',
    },
    currentLocation: {
      name: String,
      lat: Number,
      lng: Number,
    },
    speedKmh: Number,
    destination: String,
    etaMinutes: Number,
    odometerKm: Number,
    lastUpdated: String,
    dataSource: { type: String, default: 'simulated' },
  },
  { timestamps: true }
);

const DeliverySchema = new mongoose.Schema(
  {
    id: { type: String, unique: true, required: true },
    code: String,
    companyId: String,
    vehicleId: String,
    vehiclePlate: String,
    driverId: String,
    driverName: String,
    pickupLocation: String,
    pickupCoords: { lat: Number, lng: Number },
    dropLocation: String,
    dropCoords: { lat: Number, lng: Number },
    distanceKm: Number,
    priority: { type: String, enum: ['high', 'medium', 'low'], default: 'medium' },
    status: {
      type: String,
      enum: ['pending', 'assigned', 'picked_up', 'in_transit', 'completed'],
      default: 'assigned',
    },
    cargoWeightKg: Number,
    estimatedEnergyKwh: Number,
    etaMinutes: Number,
    assignedAt: String,
    pickedUpAt: String,
    completedAt: String,
    notes: String,
  },
  { timestamps: true }
);

const ChargingStationSchema = new mongoose.Schema(
  {
    id: { type: String, unique: true, required: true },
    name: String,
    location: String,
    lat: Number,
    lng: Number,
    availablePoints: Number,
    totalPoints: Number,
    chargingSpeedKw: Number,
    chargerType: String,
    pricePerKwh: Number,
    status: { type: String, enum: ['available', 'busy', 'full'], default: 'available' },
    operatingHours: String,
    dataSource: { type: String, default: 'simulated' },
  },
  { timestamps: true }
);

const NotificationSchema = new mongoose.Schema(
  {
    id: { type: String, unique: true, required: true },
    targetRole: { type: String, enum: ['admin', 'driver', 'all'], default: 'all' },
    driverId: String,
    title: String,
    message: String,
    type: String,
    severity: { type: String, enum: ['info', 'warning', 'critical'], default: 'info' },
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const CompanyModel = mongoose.models.Company || mongoose.model('Company', CompanySchema);
export const UserModel = mongoose.models.User || mongoose.model('User', UserSchema);
export const VehicleModel = mongoose.models.Vehicle || mongoose.model('Vehicle', VehicleSchema);
export const DeliveryModel = mongoose.models.Delivery || mongoose.model('Delivery', DeliverySchema);
export const ChargingStationModel =
  mongoose.models.ChargingStation || mongoose.model('ChargingStation', ChargingStationSchema);
export const NotificationModel =
  mongoose.models.Notification || mongoose.model('Notification', NotificationSchema);
