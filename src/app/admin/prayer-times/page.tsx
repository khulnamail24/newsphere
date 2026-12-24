'use client';

import { useEffect, useState } from 'react';
import {
  Clock,
  Save,
  Info,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Calendar,
  MapPin,
  X,
} from 'lucide-react';

const BD_DISTRICTS = [
  { city: 'Khulna', bn: 'খুলনা' },
  { city: 'Dhaka', bn: 'ঢাকা' },
  { city: 'Chittagong', bn: 'চট্টগ্রাম' },
  { city: 'Sylhet', bn: 'সিলেট' },
  { city: 'Rajshahi', bn: 'রাজশাহী' },
  { city: 'Barisal', bn: 'বরিশাল' },
  { city: 'Rangpur', bn: 'রংপুর' },
  { city: 'Mymensingh', bn: 'ময়মনসিংহ' },
  { city: 'Comilla', bn: 'কুমিল্লা' },
  { city: 'Jessore', bn: 'যশোর' },
  { city: 'Kushtia', bn: 'কুষ্টিয়া' },
  { city: 'Satkhira', bn: 'সাতক্ষীরা' },
  { city: 'Bagerhat', bn: 'বাগেরহাট' },
];

export default function PrayerTimesManagement() {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [selectedCity, setSelectedCity] = useState('Khulna');

  // Timings inputs
  const [fajr, setFajr] = useState('');
  const [sunrise, setSunrise] = useState('');
  const [zohr, setZohr] = useState('');
  const [asr, setAsr] = useState('');
  const [magrib, setMagrib] = useState('');
  const [esha, setEsha] = useState('');

  const [loading, setLoading] = useState(false);
  const [fetchingLive, setFetchingLive] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchTimings = async (targetDate: string) => {
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const res = await fetch(`/api/prayer-times?date=${targetDate}`);
      const data = await res.json();
      if (res.ok && data) {
        setFajr(data.fajr || '');
        setSunrise(data.sunrise || '');
        setZohr(data.zohr || '');
        setAsr(data.asr || '');
        setMagrib(data.magrib || '');
        setEsha(data.esha || '');
      } else {
        setFajr('');
        setSunrise('');
        setZohr('');
        setAsr('');
        setMagrib('');
        setEsha('');
      }
    } catch {
      setError('Failed to load prayer time data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (date) {
      fetchTimings(date);
    }
  }, [date]);

  const handleFetchLiveApi = async () => {
    setFetchingLive(true);
    setError('');
    setSuccess('');
    try {
      const res = await fetch(`/api/prayer-times/live?city=${encodeURIComponent(selectedCity)}`);
      const data = await res.json();
      if (res.ok && data && data.timings) {
        setFajr(data.timings.fajr);
        setSunrise(data.timings.sunrise);
        setZohr(data.timings.zohr);
        setAsr(data.timings.asr);
        setMagrib(data.timings.magrib);
        setEsha(data.timings.esha);
        setSuccess(
          `Live prayer timings for ${selectedCity} fetched. Review and click Save Schedule to publish.`
        );
      } else {
        setError(data.error || 'Failed to load live prayer timings.');
      }
    } catch {
      setError('Live service connection failed.');
    } finally {
      setFetchingLive(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!date || !fajr || !sunrise || !zohr || !asr || !magrib || !esha) {
      setError('All prayer time fields are required.');
      return;
    }

    setSubmitting(true);
    setError('');
    setSuccess('');

    const payload = { date, fajr, sunrise, zohr, asr, magrib, esha };

    try {
      const res = await fetch('/api/prayer-times', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (res.ok) {
        setSuccess('Prayer schedule saved successfully.');
      } else {
        setError(data.error || 'Failed to save prayer timings.');
      }
    } catch {
      setError('Failed to send request.');
    } finally {
      setSubmitting(false);
    }
  };

  const fields = [
    { label: 'Fajr (ফজর)', value: fajr, setter: setFajr, placeholder: '04:15' },
    { label: 'Sunrise (সূর্যোদয়)', value: sunrise, setter: setSunrise, placeholder: '05:40' },
    { label: 'Dhuhr (যোহর)', value: zohr, setter: setZohr, placeholder: '12:15' },
    { label: 'Asr (আসর)', value: asr, setter: setAsr, placeholder: '15:30' },
    { label: 'Maghrib (মাগরিব)', value: magrib, setter: setMagrib, placeholder: '18:48' },
    { label: 'Isha (এশা)', value: esha, setter: setEsha, placeholder: '20:15' },
  ];

  return (
    <div className="space-y-6 max-w-3xl pb-8">
      {/* Page Header */}
      <div className="pb-4 border-b border-slate-200">
        <h1 className="text-[20px] sm:text-[22px] font-bold text-slate-900 tracking-tight">
          Prayer Times
        </h1>
        <p className="text-[13px] text-slate-500 mt-0.5">
          Fetch live Bangladesh district timings or enter custom schedules for the public sidebar widget.
        </p>
      </div>

      {/* Feedback Alerts */}
      {success && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-[13px] font-medium flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={16} className="shrink-0 text-emerald-600" />
            <span>{success}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccess('')}
            className="text-emerald-600 hover:text-emerald-900 p-0.5"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3 rounded-xl text-[13px] font-medium flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError('')}
            className="text-rose-600 hover:text-rose-900 p-0.5"
          >
            <X size={15} />
          </button>
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {/* Controls Toolbar */}
        <div className="p-4 sm:p-5 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="w-full sm:w-auto">
            <label className="flex items-center gap-1.5 text-[12px] font-semibold text-slate-700 mb-1.5">
              <Calendar size={13} className="text-slate-500" />
              <span>Schedule Date</span>
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full sm:w-auto border border-slate-200 rounded-lg px-3 py-2 text-[13px] font-medium bg-white text-slate-900 focus:outline-none focus:border-[#031662] transition"
            />
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-2.5 w-full sm:w-auto">
            <div className="flex-1 sm:flex-none">
              <label className="flex items-center gap-1.5 text-[12px] font-semibold text-slate-700 mb-1.5">
                <MapPin size={13} className="text-slate-500" />
                <span>BD District</span>
              </label>
              <select
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                className="w-full sm:w-44 border border-slate-200 rounded-lg px-3 py-2 text-[13px] font-medium bg-white text-slate-900 focus:outline-none focus:border-[#031662] cursor-pointer"
              >
                {BD_DISTRICTS.map((d) => (
                  <option key={d.city} value={d.city}>
                    {d.city} ({d.bn})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleFetchLiveApi}
              disabled={fetchingLive}
              className="inline-flex items-center justify-center gap-1.5 bg-white hover:bg-blue-50 text-[#031662] font-semibold text-[13px] px-3.5 py-2 rounded-lg border border-slate-200 hover:border-blue-200 transition shrink-0 disabled:opacity-50"
            >
              <RefreshCw size={14} className={fetchingLive ? 'animate-spin' : ''} />
              <span>{fetchingLive ? 'Fetching...' : 'Fetch Live'}</span>
            </button>
          </div>
        </div>

        {/* Form Body */}
        <div className="p-4 sm:p-5">
          {loading ? (
            <div className="text-center py-12 text-slate-400 text-[13px]">
              <div className="animate-spin rounded-full h-6 w-6 border-2 border-slate-200 border-t-[#031662] mx-auto mb-2.5" />
              Loading prayer schedule...
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="bg-blue-50 border border-blue-100 rounded-lg px-3.5 py-2.5 text-[12px] text-blue-800 flex items-start gap-2">
                <Info size={15} className="shrink-0 mt-0.5 text-blue-600" />
                <span>
                  Use 24-hour or standard time strings (e.g. <strong>04:15</strong>,{' '}
                  <strong>18:48</strong>). Saved timings immediately update the homepage widget.
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {fields.map((field) => (
                  <div key={field.label}>
                    <label className="flex items-center gap-1.5 text-[12px] font-semibold text-slate-700 mb-1.5">
                      <Clock size={13} className="text-slate-400" />
                      <span>{field.label}</span>
                    </label>
                    <input
                      type="text"
                      value={field.value}
                      onChange={(e) => field.setter(e.target.value)}
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-[14px] font-mono font-medium bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#031662] transition"
                      placeholder={`e.g. ${field.placeholder}`}
                      required
                    />
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <span className="text-[12px] text-slate-500">
                  Editing schedule for <strong className="text-slate-700">{date}</strong>
                </span>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#031662] hover:bg-[#0693FF] text-white font-semibold text-[13px] px-5 py-2.5 rounded-lg transition disabled:opacity-50"
                >
                  <Save size={15} />
                  <span>{submitting ? 'Saving...' : 'Save Schedule'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
