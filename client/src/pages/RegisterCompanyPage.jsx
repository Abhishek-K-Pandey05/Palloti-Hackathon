import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Plus,
  Trash2,
  Save,
  Building2,
  Truck,
  ClipboardCheck,
  AlertCircle,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import VehicleSpecsCard from '../components/VehicleSpecsCard';
import { MANUFACTURERS, getModelsByManufacturer, getCatalogVehicle } from '../data/evCatalog';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';

const DRAFT_KEY = 'ev_fleet_registration_draft_v1';

const createEmptyVehicle = () => ({
  plateNumber: '',
  driverName: '',
  purchaseYear: String(new Date().getFullYear()),
  manufacturer: '',
  model: '',
  batteryOriginal: true,
  batteryPurchaseDate: '',
  batteryCapacityKwh: '',
});

const STEPS = [
  { id: 1, title: 'Company Details', icon: Building2 },
  { id: 2, title: 'Fleet Registration', icon: Truck },
  { id: 3, title: 'Review & Submit', icon: ClipboardCheck },
];

export default function RegisterCompanyPage() {
  const navigate = useNavigate();
  const { applySession } = useAuth();

  const [step, setStep] = useState(1);
  const [companyInfo, setCompanyInfo] = useState({
    fullName: '',
    email: '',
    mobile: '',
    companyName: '',
  });
  const [vehicles, setVehicles] = useState([createEmptyVehicle()]);
  const [adminPassword, setAdminPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [globalError, setGlobalError] = useState('');
  const [toast, setToast] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState(null);

  // Restore saved draft if present
  useEffect(() => {
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.companyInfo) setCompanyInfo(parsed.companyInfo);
        if (Array.isArray(parsed.vehicles) && parsed.vehicles.length > 0) {
          setVehicles(parsed.vehicles);
        }
        if (parsed.step && parsed.step >= 1 && parsed.step <= 3) {
          setStep(parsed.step);
        }
        setToast('Restored your saved registration progress.');
        setTimeout(() => setToast(''), 3500);
      }
    } catch {
      // ignore corrupted draft
    }
  }, []);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const handleSaveProgress = () => {
    localStorage.setItem(
      DRAFT_KEY,
      JSON.stringify({ step, companyInfo, vehicles, savedAt: new Date().toISOString() })
    );
    showToast('Registration progress saved locally.');
  };

  const validateStep1 = () => {
    const errs = {};
    if (!companyInfo.fullName.trim()) errs.fullName = 'Full Name is required.';
    if (!companyInfo.email.trim()) {
      errs.email = 'Email Address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(companyInfo.email.trim())) {
      errs.email = 'Enter a valid email address.';
    }
    const digits = companyInfo.mobile.replace(/\D/g, '');
    if (!digits || digits.length < 10) {
      errs.mobile = 'Enter a valid 10-digit mobile number.';
    }
    if (!companyInfo.companyName.trim()) errs.companyName = 'Company Name is required.';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const validateStep2 = () => {
    const errs = {};
    vehicles.forEach((v, idx) => {
      if (!v.plateNumber.trim()) errs[`v_${idx}_plate`] = 'Plate number is required.';
      if (!v.driverName.trim()) errs[`v_${idx}_driver`] = 'Driver name is required.';
      const yr = Number(v.purchaseYear);
      if (!yr || yr < 2010 || yr > new Date().getFullYear() + 1) {
        errs[`v_${idx}_year`] = 'Enter a valid purchase year.';
      }
      if (!v.manufacturer) errs[`v_${idx}_manufacturer`] = 'Select a vehicle manufacturer.';
      if (!v.model) errs[`v_${idx}_model`] = 'Select a vehicle model.';
      if (!v.batteryOriginal) {
        if (!v.batteryPurchaseDate) {
          errs[`v_${idx}_batDate`] = 'Battery purchase date is required.';
        }
        if (!v.batteryCapacityKwh || Number(v.batteryCapacityKwh) <= 0) {
          errs[`v_${idx}_batCap`] = 'Battery capacity (kW) must be greater than 0.';
        }
      }
    });
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleVehicleCountChange = (countVal) => {
    const target = Math.max(1, Math.min(20, Number(countVal) || 1));
    setVehicles((prev) => {
      if (target === prev.length) return prev;
      if (target < prev.length) return prev.slice(0, target);
      const extras = Array.from({ length: target - prev.length }, () => createEmptyVehicle());
      return [...prev, ...extras];
    });
    setErrors({});
  };

  const updateVehicle = (index, field, value) => {
    setVehicles((prev) =>
      prev.map((v, i) => (i === index ? { ...v, [field]: value } : v))
    );
  };

  const addVehicle = () => {
    if (vehicles.length >= 20) return;
    setVehicles((prev) => [...prev, createEmptyVehicle()]);
  };

  const removeVehicle = (index) => {
    if (vehicles.length <= 1) return;
    setVehicles((prev) => prev.filter((_, i) => i !== index));
    setErrors({});
  };

  const goNext = () => {
    setGlobalError('');
    if (step === 1 && validateStep1()) {
      setStep(2);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (step === 2 && validateStep2()) {
      setStep(3);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const goPrev = () => {
    setGlobalError('');
    setErrors({});
    setStep((s) => Math.max(1, s - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async () => {
    setGlobalError('');
    if (!validateStep1() || !validateStep2()) {
      setGlobalError('Please fix the highlighted fields before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...companyInfo,
        password: adminPassword.trim() || undefined,
        vehicles: vehicles.map((v) => {
          const spec = getCatalogVehicle(v.manufacturer, v.model);
          return {
            ...v,
            purchaseYear: Number(v.purchaseYear),
            vehicleClass: spec?.vehicleClass || '',
            logisticsUse: spec?.logisticsUse || '',
            claimedRangeKm: spec?.claimedRangeKm ?? null,
            payloadKg: spec?.payloadKg ?? null,
            gvwKg: spec?.gvwKg ?? null,
            maxSpeedKmph: spec?.maxSpeedKmph ?? null,
            motorPowerKw: spec?.motorPowerKw ?? null,
            chargingTimeHours: spec?.chargingTimeHours ?? null,
            specSource: spec?.source || '',
            batteryCapacityKwh: v.batteryOriginal
              ? spec?.batteryCapacityKwh ?? 42
              : Number(v.batteryCapacityKwh),
          };
        }),
      };

      if (!adminPassword || adminPassword.length < 6) {
        setGlobalError('Please set an Admin Account Password of at least 6 characters.');
        setSubmitting(false);
        return;
      }

      const data = await apiRequest('/auth/register-company', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      if (data?.needsEmailConfirmation) {
        localStorage.removeItem(DRAFT_KEY);
        setConfirmation({ needsEmailConfirmation: true, email: data.email, message: data.message });
        return;
      }

      if (!data?.token || !data?.user) {
        throw new Error('Registration did not receive a valid server response. Please try again.');
      }

      localStorage.removeItem(DRAFT_KEY);
      applySession(data, true);
      setConfirmation(data);
    } catch (err) {
      setGlobalError(err.message || 'Registration failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmation?.needsEmailConfirmation) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-lg bg-white rounded-3xl border border-slate-200 shadow-sm p-8 text-center">
          <div className="h-14 w-14 rounded-2xl bg-sky-50 text-skyaccent-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h1 className="mt-5 text-2xl font-display font-semibold text-navy-900">
            Verify Your Email
          </h1>
          <p className="mt-2 text-sm text-slate-600">{confirmation.message}</p>
          <Link
            to="/login?role=admin"
            className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-electric-500 hover:bg-electric-600 text-white font-semibold text-sm"
          >
            Go to Admin Login
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  if (confirmation) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-2xl bg-white rounded-3xl border border-slate-200 shadow-sm p-8 sm:p-10 text-center">
          <div className="h-14 w-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h1 className="mt-5 text-2xl sm:text-3xl font-display font-semibold text-navy-900">
            Registration Complete!
          </h1>
          <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
            <strong className="text-navy-900">{confirmation.company.name}</strong> has been
            registered with <strong className="text-navy-900">{confirmation.vehicles.length}</strong>{' '}
            electric vehicle(s). Share the generated Driver IDs below with your delivery partners.
          </p>

          <div className="mt-6 text-left bg-slate-50 rounded-2xl border border-slate-200 overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-100 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wide">
              Generated Driver Credentials
            </div>
            <div className="divide-y divide-slate-200">
              {confirmation.generatedDrivers.map((d) => (
                <div key={d.driverId} className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                  <div>
                    <p className="font-semibold text-navy-900">{d.driverName}</p>
                    <p className="text-xs text-slate-500">{d.plateNumber}</p>
                  </div>
                  <div className="text-right font-mono text-xs bg-white px-3 py-1.5 rounded-lg border border-slate-200">
                    ID: <span className="font-semibold text-navy-900">{d.driverId}</span> · Pass: {d.tempPassword}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {confirmation.adminPasswordNote && (
            <p className="mt-4 text-xs text-slate-500">{confirmation.adminPasswordNote}</p>
          )}

          <button
            onClick={() => navigate('/admin', { replace: true })}
            className="mt-7 inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-electric-500 hover:bg-electric-600 text-white font-semibold text-sm transition-colors shadow-sm"
          >
            Go to Logistics Dashboard
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  const completedVehiclesCount = vehicles.filter(
    (v) =>
      v.plateNumber.trim() &&
      v.driverName.trim() &&
      v.purchaseYear &&
      v.manufacturer &&
      v.model &&
      (v.batteryOriginal || (v.batteryPurchaseDate && Number(v.batteryCapacityKwh) > 0))
  ).length;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200/80 sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/">
            <BrandLogo />
          </Link>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleSaveProgress}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Save className="h-3.5 w-3.5" />
              Save Progress
            </button>
            <Link
              to="/login"
              className="text-sm font-medium text-navy-900 hover:text-electric-600 transition-colors"
            >
              Login
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10 pb-24">
        {toast && (
          <div className="mb-5 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            {toast}
          </div>
        )}

        <div className="text-center max-w-xl mx-auto">
          <h1 className="text-2xl sm:text-3xl font-display font-semibold text-navy-900">
            Register Your Logistics Company
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Onboard your company and register each electric vehicle in three simple steps.
          </p>
        </div>

        {/* Progress Indicator */}
        <div className="mt-8 mb-8">
          <div className="flex items-center justify-between max-w-2xl mx-auto relative">
            <div className="absolute left-0 right-0 top-5 h-0.5 bg-slate-200 -z-0" />
            <div
              className="absolute left-0 top-5 h-0.5 bg-electric-500 transition-all duration-300 -z-0"
              style={{ width: `${((step - 1) / (STEPS.length - 1)) * 100}%` }}
            />
            {STEPS.map((s) => {
              const Icon = s.icon;
              const isDone = step > s.id;
              const isCurrent = step === s.id;
              return (
                <div key={s.id} className="relative z-10 flex flex-col items-center gap-2">
                  <div
                    className={`h-10 w-10 rounded-full flex items-center justify-center border-2 transition-colors ${
                      isDone
                        ? 'bg-electric-500 border-electric-500 text-white'
                        : isCurrent
                          ? 'bg-skyaccent-500 border-skyaccent-500 text-white shadow-sm'
                          : 'bg-white border-slate-300 text-slate-400'
                    }`}
                  >
                    {isDone ? <Check className="h-5 w-5" /> : <Icon className="h-4 w-4" />}
                  </div>
                  <span
                    className={`text-xs font-medium ${
                      isCurrent ? 'text-navy-900' : isDone ? 'text-electric-600' : 'text-slate-500'
                    }`}
                  >
                    Step {s.id}: {s.title}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {globalError && (
          <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{globalError}</span>
          </div>
        )}

        {/* STEP 1: Personal and Company Details (exact order!) */}
        {step === 1 && (
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8">
            <h2 className="text-lg font-display font-semibold text-navy-900">
              Personal and Company Details
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Provide the primary administrator contact and organization information.
            </p>

            <div className="mt-6 space-y-5">
              {/* 1. Full Name */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  1. Full Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={companyInfo.fullName}
                  onChange={(e) => setCompanyInfo({ ...companyInfo, fullName: e.target.value })}
                  placeholder="Enter your full name"
                  className={`w-full px-4 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-electric-500/30 ${
                    errors.fullName ? 'border-red-400' : 'border-slate-300 focus:border-electric-500'
                  }`}
                />
                {errors.fullName && <p className="mt-1 text-xs text-red-600">{errors.fullName}</p>}
              </div>

              {/* 2. Email Address */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  2. Email Address <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  value={companyInfo.email}
                  onChange={(e) => setCompanyInfo({ ...companyInfo, email: e.target.value })}
                  placeholder="you@company.com"
                  className={`w-full px-4 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-electric-500/30 ${
                    errors.email ? 'border-red-400' : 'border-slate-300 focus:border-electric-500'
                  }`}
                />
                {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
              </div>

              {/* 3. Mobile Number */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  3. Mobile Number <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  value={companyInfo.mobile}
                  onChange={(e) => setCompanyInfo({ ...companyInfo, mobile: e.target.value })}
                  placeholder="10-digit mobile number"
                  className={`w-full px-4 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-electric-500/30 ${
                    errors.mobile ? 'border-red-400' : 'border-slate-300 focus:border-electric-500'
                  }`}
                />
                {errors.mobile && <p className="mt-1 text-xs text-red-600">{errors.mobile}</p>}
              </div>

              {/* 4. Company Name */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  4. Company Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={companyInfo.companyName}
                  onChange={(e) => setCompanyInfo({ ...companyInfo, companyName: e.target.value })}
                  placeholder="e.g., GreenWave Express Pvt. Ltd."
                  className={`w-full px-4 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-electric-500/30 ${
                    errors.companyName ? 'border-red-400' : 'border-slate-300 focus:border-electric-500'
                  }`}
                />
                {errors.companyName && <p className="mt-1 text-xs text-red-600">{errors.companyName}</p>}
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleSaveProgress}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <Save className="h-4 w-4" />
                Save Progress
              </button>
              <button
                type="button"
                onClick={goNext}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-electric-500 hover:bg-electric-600 text-white text-sm font-semibold transition-colors"
              >
                Next
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: Dynamic Fleet Registration */}
        {step === 2 && (
          <div className="space-y-6">
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h2 className="text-lg font-display font-semibold text-navy-900">
                    How many electric vehicles does your company own?
                  </h2>
                  <p className="text-sm text-slate-500 mt-1">
                    Select a count below to generate individual vehicle registration forms.
                  </p>
                </div>
                <select
                  value={vehicles.length}
                  onChange={(e) => handleVehicleCountChange(e.target.value)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-navy-900 focus:outline-none focus:ring-2 focus:ring-electric-500/30 focus:border-electric-500 min-w-[140px]"
                >
                  {Array.from({ length: 20 }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? 'Vehicle' : 'Vehicles'}
                    </option>
                  ))}
                </select>
              </div>

              {/* Mini Vehicle Registration Progress Bar */}
              <div className="mt-5 pt-5 border-t border-slate-100">
                <div className="flex items-center justify-between text-xs font-medium text-slate-600 mb-2">
                  <span>Registration Progress</span>
                  <span>
                    {completedVehiclesCount} / {vehicles.length} vehicles completed
                  </span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-2 bg-electric-500 rounded-full transition-all duration-300"
                    style={{ width: `${(completedVehiclesCount / vehicles.length) * 100}%` }}
                  />
                </div>
              </div>
            </div>

            {vehicles.map((v, idx) => (
              <div
                key={idx}
                className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8"
              >
                <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-xl bg-blue-50 border border-blue-200 text-electric-600 flex items-center justify-center font-display font-semibold text-sm">
                      {idx + 1}
                    </div>
                    <div>
                      <h3 className="font-display font-semibold text-navy-900">Vehicle {idx + 1}</h3>
                      <p className="text-xs text-slate-500">
                        {v.plateNumber.trim() || 'Individual EV registration details'}
                      </p>
                    </div>
                  </div>
                  {vehicles.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeVehicle(idx)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove Vehicle
                    </button>
                  )}
                </div>

                {/* Exact required field order */}
                <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {/* 1. Vehicle Registration / Plate Number */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      1. Vehicle Registration / Plate Number <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={v.plateNumber}
                      onChange={(e) => updateVehicle(idx, 'plateNumber', e.target.value)}
                      placeholder="e.g., MH-31-EV-5021"
                      className={`w-full px-4 py-2.5 rounded-xl border text-sm uppercase focus:outline-none focus:ring-2 focus:ring-electric-500/30 ${
                        errors[`v_${idx}_plate`] ? 'border-red-400' : 'border-slate-300 focus:border-electric-500'
                      }`}
                    />
                    {errors[`v_${idx}_plate`] && (
                      <p className="mt-1 text-xs text-red-600">{errors[`v_${idx}_plate`]}</p>
                    )}
                  </div>

                  {/* 2. Driver Name */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      2. Driver Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={v.driverName}
                      onChange={(e) => updateVehicle(idx, 'driverName', e.target.value)}
                      placeholder="Full name of assigned driver"
                      className={`w-full px-4 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-electric-500/30 ${
                        errors[`v_${idx}_driver`] ? 'border-red-400' : 'border-slate-300 focus:border-electric-500'
                      }`}
                    />
                    {errors[`v_${idx}_driver`] && (
                      <p className="mt-1 text-xs text-red-600">{errors[`v_${idx}_driver`]}</p>
                    )}
                  </div>

                  {/* 3. Vehicle Purchase Year */}
                  <div className="sm:col-span-2 sm:max-w-sm">
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      3. Vehicle Purchase Year <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      min="2010"
                      max={new Date().getFullYear() + 1}
                      value={v.purchaseYear}
                      onChange={(e) => updateVehicle(idx, 'purchaseYear', e.target.value)}
                      placeholder="e.g., 2024"
                      className={`w-full px-4 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-electric-500/30 ${
                        errors[`v_${idx}_year`] ? 'border-red-400' : 'border-slate-300 focus:border-electric-500'
                      }`}
                    />
                    {errors[`v_${idx}_year`] && (
                      <p className="mt-1 text-xs text-red-600">{errors[`v_${idx}_year`]}</p>
                    )}
                  </div>

                  {/* 4. Vehicle Manufacturer */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      4. Vehicle Manufacturer (Company) <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={v.manufacturer || ''}
                      onChange={(e) => {
                        const nextMfg = e.target.value;
                        setVehicles((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, manufacturer: nextMfg, model: '' } : item
                          )
                        );
                      }}
                      className={`w-full px-4 py-2.5 rounded-xl border bg-white text-sm focus:outline-none focus:ring-2 focus:ring-electric-500/30 ${
                        errors[`v_${idx}_manufacturer`]
                          ? 'border-red-400'
                          : 'border-slate-300 focus:border-electric-500'
                      }`}
                    >
                      <option value="">Select manufacturer...</option>
                      {MANUFACTURERS.map((mfg) => (
                        <option key={mfg} value={mfg}>
                          {mfg}
                        </option>
                      ))}
                    </select>
                    {errors[`v_${idx}_manufacturer`] && (
                      <p className="mt-1 text-xs text-red-600">{errors[`v_${idx}_manufacturer`]}</p>
                    )}
                  </div>

                  {/* 5. Vehicle Model */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      5. Vehicle Model <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={v.model || ''}
                      disabled={!v.manufacturer}
                      onChange={(e) => updateVehicle(idx, 'model', e.target.value)}
                      className={`w-full px-4 py-2.5 rounded-xl border bg-white text-sm disabled:bg-slate-100 disabled:text-slate-400 focus:outline-none focus:ring-2 focus:ring-electric-500/30 ${
                        errors[`v_${idx}_model`]
                          ? 'border-red-400'
                          : 'border-slate-300 focus:border-electric-500'
                      }`}
                    >
                      <option value="">
                        {v.manufacturer ? 'Select model...' : 'Select manufacturer first'}
                      </option>
                      {getModelsByManufacturer(v.manufacturer).map((m) => (
                        <option key={m.vehicleId} value={m.model}>
                          {m.model} ({m.vehicleClass})
                        </option>
                      ))}
                    </select>
                    {errors[`v_${idx}_model`] && (
                      <p className="mt-1 text-xs text-red-600">{errors[`v_${idx}_model`]}</p>
                    )}
                  </div>

                  {/* Auto-populated Vehicle Details */}
                  {v.manufacturer && v.model && (
                    <div className="sm:col-span-2">
                      <VehicleSpecsCard spec={getCatalogVehicle(v.manufacturer, v.model)} />
                    </div>
                  )}

                  {/* 6. Is the Battery Original? */}
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      6. Is the Battery Original? <span className="text-red-500">*</span>
                    </label>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => updateVehicle(idx, 'batteryOriginal', true)}
                        className={`px-5 py-2.5 rounded-xl text-sm font-semibold border transition-all ${
                          v.batteryOriginal
                            ? 'bg-emerald-50 border-emerald-500 text-emerald-700'
                            : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        YES — Original Battery
                      </button>
                      <button
                        type="button"
                        onClick={() => updateVehicle(idx, 'batteryOriginal', false)}
                        className={`px-5 py-2.5 rounded-xl text-sm font-semibold border transition-all ${
                          !v.batteryOriginal
                            ? 'bg-amber-50 border-amber-500 text-amber-800'
                            : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        NO — Replaced Battery
                      </button>
                    </div>
                  </div>

                  {/* Conditional fields when Battery Original = NO */}
                  {!v.batteryOriginal && (
                    <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-5 p-4 rounded-2xl bg-amber-50/60 border border-amber-200">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1.5">
                          1. Battery Purchase Date <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="date"
                          value={v.batteryPurchaseDate}
                          onChange={(e) => updateVehicle(idx, 'batteryPurchaseDate', e.target.value)}
                          className={`w-full px-4 py-2.5 rounded-xl border bg-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-400/40 ${
                            errors[`v_${idx}_batDate`] ? 'border-red-400' : 'border-slate-300'
                          }`}
                        />
                        {errors[`v_${idx}_batDate`] && (
                          <p className="mt-1 text-xs text-red-600">{errors[`v_${idx}_batDate`]}</p>
                        )}
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1.5">
                          2. Battery Capacity / Power (kW) <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="number"
                          min="1"
                          step="0.5"
                          value={v.batteryCapacityKwh}
                          onChange={(e) => updateVehicle(idx, 'batteryCapacityKwh', e.target.value)}
                          placeholder="e.g., 45"
                          className={`w-full px-4 py-2.5 rounded-xl border bg-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-400/40 ${
                            errors[`v_${idx}_batCap`] ? 'border-red-400' : 'border-slate-300'
                          }`}
                        />
                        {errors[`v_${idx}_batCap`] && (
                          <p className="mt-1 text-xs text-red-600">{errors[`v_${idx}_batCap`]}</p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={goPrev}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Previous
                </button>
                <button
                  type="button"
                  onClick={addVehicle}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-electric-300 bg-electric-50 text-sm font-semibold text-electric-700 hover:bg-electric-100"
                >
                  <Plus className="h-4 w-4" />
                  Add Vehicle
                </button>
              </div>
              <button
                type="button"
                onClick={goNext}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-electric-500 hover:bg-electric-600 text-white text-sm font-semibold transition-colors"
              >
                Next: Review
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Final Review & Submit */}
        {step === 3 && (
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
            <div>
              <h2 className="text-lg font-display font-semibold text-navy-900">
                Review Your Registration
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Confirm company details and every registered electric vehicle before submitting.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-navy-900">Company &amp; Admin Details</h3>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-xs font-semibold text-skyaccent-600 hover:underline"
                >
                  Edit
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="text-xs text-slate-500 block">Full Name</span>
                  <span className="font-medium text-navy-900">{companyInfo.fullName}</span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">Company Name</span>
                  <span className="font-medium text-navy-900">{companyInfo.companyName}</span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">Email Address</span>
                  <span className="font-medium text-navy-900">{companyInfo.email}</span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">Mobile Number</span>
                  <span className="font-medium text-navy-900">{companyInfo.mobile}</span>
                </div>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-navy-900">
                  Registered Vehicles ({vehicles.length})
                </h3>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="text-xs font-semibold text-skyaccent-600 hover:underline"
                >
                  Edit Vehicles
                </button>
              </div>
              <div className="overflow-x-auto rounded-2xl border border-slate-200">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wide border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3">#</th>
                      <th className="px-4 py-3">Plate Number</th>
                      <th className="px-4 py-3">Manufacturer &amp; Model</th>
                      <th className="px-4 py-3">Driver</th>
                      <th className="px-4 py-3">Year</th>
                      <th className="px-4 py-3">Battery</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {vehicles.map((v, i) => {
                      const spec = getCatalogVehicle(v.manufacturer, v.model);
                      return (
                        <tr key={i} className="bg-white">
                          <td className="px-4 py-3 text-slate-500">{i + 1}</td>
                          <td className="px-4 py-3 font-semibold text-navy-900 uppercase">
                            {v.plateNumber}
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-medium text-navy-900">
                              {v.manufacturer} {v.model}
                            </p>
                            <p className="text-xs text-slate-500">
                              {spec?.vehicleClass || '—'}
                              {spec?.claimedRangeKm ? ` · ${spec.claimedRangeKm} km` : ''}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-slate-700">
                            {v.driverName}
                          </td>
                          <td className="px-4 py-3 text-slate-700">{v.purchaseYear}</td>
                          <td className="px-4 py-3 text-slate-700">
                            {v.batteryOriginal ? (
                              <span className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                                Original
                                {spec?.batteryCapacityKwh ? ` · ${spec.batteryCapacityKwh} kWh` : ''}
                              </span>
                            ) : (
                              <span className="text-xs text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                                Replaced · {v.batteryCapacityKwh} kW ({v.batteryPurchaseDate})
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 p-4 bg-slate-50/70">
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Admin Account Password <span className="text-red-500">*</span>
              </label>
              <input
                type="password"
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                placeholder="Minimum 6 characters (required for Supabase Auth)"
                className="w-full sm:max-w-sm px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-electric-500/30 focus:border-electric-500"
                required
                minLength={6}
              />
            </div>

            <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={goPrev}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <ArrowLeft className="h-4 w-4" />
                Previous
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmit}
                className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-electric-500 hover:bg-electric-600 disabled:opacity-60 text-white text-sm font-semibold transition-colors shadow-sm"
              >
                {submitting ? 'Submitting Registration...' : 'Submit Registration'}
                <CheckCircle2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
