# SankalpEV

A full-stack **EV Fleet Optimization and Management Platform** built for logistics administrators and electric delivery partners.

## Features

- **Landing Page** — Clean enterprise header (logo + Register Logistics & Login only), dark-navy hero with custom EV logistics illustration, 8 core feature cards, Delivery Partner mobile app download section with QR placeholder & phone mockup, and legal/contact footer modals.
- **Role-Based Authentication** — Separate login tabs for **Logistics Admin** (email/mobile + password, remember me, forgot password) and **Delivery Partner** (Driver ID/mobile + password, remember me). Backed by bcrypt password hashing and signed JWT sessions.
- **Multi-Step Company Registration** —
  1. Personal & Company Details (Full Name, Email Address, Mobile Number, Company Name) with validation and local `Save Progress`.
  2. Dynamic Fleet Registration — select total EV count to generate individual vehicle forms, conditional battery fields when `Is the Battery Original? = NO`, Add/Remove vehicle, and completion progress bar.
  3. Final Review & Submit — persists company, vehicles, and auto-generated Driver ID accounts.
- **Logistics Admin Dashboard** (12 sidebar items):
  - Dashboard Overview (summary KPIs, energy consumption area chart, fleet utilization bar chart, status donut, battery overview, delivery completion stats, recent activities)
  - Allot Vehicle (deterministic multi-factor scoring algorithm ranking EVs by availability, SoC, SoH, range margin, and deadhead proximity with human-readable reasons)
  - Delivery Management (filter tabs & live status updates)
  - Track Location (interactive Leaflet map with color-coded status markers & vehicle inspector)
  - Battery Health (SoC, SoH, capacity, estimated range, purchase date, color-coded alerts)
  - Charging Stations (interactive map & vehicle-specific fast-charger recommendations)
  - Route Optimization (3 candidate routes with energy-vs-traffic tradeoffs & automatic charging stop insertion when projected arrival SoC < 20%)
  - Fleet Management (add, update status, remove EVs)
  - Analytics & Reports (daily/weekly/monthly charts + CSV report export)
  - Notifications (dispatch alerts to drivers & view alert log)
  - Settings (company thresholds, alert channels, map provider preference)
  - Logout
- **Delivery Partner Mobile App** (mobile-first bottom navigation bar):
  - Home Dashboard (battery gauge, today's/completed/pending counts, active delivery, nearest fast charger)
  - Delivery Map (interactive route map + `Start Delivery`, `Navigate`, `Mark as Picked Up`, `Complete Delivery` synced straight to admin!)
  - Charging Station Map (nearby stations, open ports, speed, charge time, details & navigate)
  - Battery Information (SoC, SoH, range, capacity, consumption, low-battery recommendations)
  - Notifications & Alerts (live messages from dispatch with mark-as-read)
  - Driver Profile (Driver ID, mobile, assigned vehicle, delivery history, logout)

## Demo Credentials

| Role | Identifier | Password |
| --- | --- | --- |
| Logistics Admin | `admin@evfleet.com` (or `9876543210`) | `admin123` |
| Delivery Partner | `DRV-101` (or `9811100101`) | `driver123` |

## Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS, React Router v6, Recharts, Leaflet / React-Leaflet (OpenStreetMap), Lucide React
- **Backend:** Node.js, Express.js, JWT, bcryptjs
- **Database:** MongoDB (Mongoose schemas included — set `MONGO_URI` in `server/.env`) with automatic persistent JSON fallback (`server/data/store.json`) so the app runs out of the box with zero external dependencies.

## Charging Stations, Overpass API & Tariff Transparency

Integrated via `client/src/evTariffApi.js` and shared `ChargingContext` (single fetch reused across Admin Charging Stations, Driver Energy/Charge page, and the Driver Home **Lowest Charging Price** card):

| Information | Source |
| --- | --- |
| Station location & mapped details | OpenStreetMap (`overpass-api.de`) |
| Occupancy | Session-stable simulated occupancy |
| Tariff (`Off-Peak` / `Normal` / `Peak`) | Estimated demonstration pricing model (default base ₹15/kWh) |
| Distance | Haversine formula using coordinates |
| Route | Leaflet straight-line corridor / existing routing integration |
| Real-time availability | Not verified live |

> **Telemetry Note:** Vehicle GPS coordinates, traffic multipliers, charging occupancy, demonstration tariffs, and energy logs are clearly labeled as **Simulated** / **Estimated** in the UI and API responses. Never treat demonstration tariffs as live operator rates.

## Getting Started

```bash
# 1. Install dependencies (root, server, and client)
npm run install:all

# 2. (Optional) Configure MongoDB / JWT secret
cp server/.env.example server/.env

# 3. Run backend (port 5000) and frontend (port 5173) together
npm run dev
```

For production build:

```bash
npm run build
npm start
```
