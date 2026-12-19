import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import { buildSeedData } from './seedData.js';
import {
  CompanyModel,
  UserModel,
  VehicleModel,
  DeliveryModel,
  ChargingStationModel,
  NotificationModel,
} from '../models/schemas.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const STORE_PATH = path.join(__dirname, '../../data/store.json');

let db = null;
let mode = 'json'; // 'json' | 'mongodb'

function ensureDir() {
  const dir = path.dirname(STORE_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

export async function initStore() {
  const mongoUri = process.env.MONGO_URI?.trim();

  if (mongoUri) {
    try {
      await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 4000 });
      mode = 'mongodb';
      console.log('[store] Connected to MongoDB');

      const existingUsers = await UserModel.countDocuments();
      if (existingUsers === 0) {
        const seed = buildSeedData();
        await Promise.all([
          CompanyModel.insertMany(seed.companies),
          UserModel.insertMany(seed.users),
          VehicleModel.insertMany(seed.vehicles),
          DeliveryModel.insertMany(seed.deliveries),
          ChargingStationModel.insertMany(seed.chargingStations),
          NotificationModel.insertMany(seed.notifications),
        ]);
        console.log('[store] Seeded MongoDB with initial EV fleet data');
      }

      const [companies, users, vehicles, deliveries, chargingStations, notifications] =
        await Promise.all([
          CompanyModel.find().lean(),
          UserModel.find().lean(),
          VehicleModel.find().lean(),
          DeliveryModel.find().lean(),
          ChargingStationModel.find().lean(),
          NotificationModel.find().lean(),
        ]);

      const seedFallback = buildSeedData();
      db = {
        companies,
        users,
        vehicles,
        deliveries,
        chargingStations,
        notifications,
        activities: seedFallback.activities,
        energyLogs: seedFallback.energyLogs,
        settings: seedFallback.settings,
      };
      return { mode };
    } catch (err) {
      console.warn('[store] MongoDB unavailable, falling back to local JSON store:', err.message);
      mode = 'json';
    }
  }

  ensureDir();
  if (fs.existsSync(STORE_PATH)) {
    try {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      db = JSON.parse(raw);
      if (!db.users?.length || !db.vehicles?.length) {
        db = buildSeedData();
        saveStore();
      } else {
        // Merge any newly added seed charging stations without overwriting user data
        const seed = buildSeedData();
        const existingIds = new Set((db.chargingStations || []).map((s) => s.id));
        const missingStations = seed.chargingStations.filter((s) => !existingIds.has(s.id));
        if (missingStations.length > 0) {
          db.chargingStations = [...(db.chargingStations || []), ...missingStations];
          saveStore();
          console.log(`[store] Added ${missingStations.length} new charging station(s)`);
        }
      }
      console.log(`[store] Loaded persistent JSON store (${STORE_PATH})`);
    } catch (err) {
      console.warn('[store] Corrupt store.json, rebuilding seed data:', err.message);
      db = buildSeedData();
      saveStore();
    }
  } else {
    db = buildSeedData();
    saveStore();
    console.log(`[store] Created persistent JSON store with seed data (${STORE_PATH})`);
  }

  return { mode };
}

export function getStoreMode() {
  return mode;
}

export function getDb() {
  if (!db) {
    db = buildSeedData();
  }
  return db;
}

export function saveStore() {
  if (!db) return;
  if (mode === 'json') {
    ensureDir();
    const tmpPath = `${STORE_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf-8');
    fs.renameSync(tmpPath, STORE_PATH);
  }
}

export async function syncCollectionToMongo(collectionName, doc, op = 'upsert') {
  if (mode !== 'mongodb') return;
  const map = {
    companies: CompanyModel,
    users: UserModel,
    vehicles: VehicleModel,
    deliveries: DeliveryModel,
    chargingStations: ChargingStationModel,
    notifications: NotificationModel,
  };
  const Model = map[collectionName];
  if (!Model) return;

  if (op === 'delete') {
    await Model.deleteOne({ id: doc.id });
  } else {
    await Model.updateOne({ id: doc.id }, { $set: doc }, { upsert: true });
  }
}

export function pushActivity(title, detail, type = 'info') {
  const store = getDb();
  const entry = {
    id: `act-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    title,
    detail,
    type,
    timestamp: new Date().toISOString(),
  };
  store.activities.unshift(entry);
  if (store.activities.length > 40) {
    store.activities = store.activities.slice(0, 40);
  }
  saveStore();
  return entry;
}
