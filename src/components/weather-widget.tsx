'use client';

import { useEffect, useState, useCallback } from 'react';
import {
  MapPin,
  RefreshCw,
  Sun,
  Moon,
  CloudSun,
  CloudMoon,
  Cloud,
  CloudFog,
  CloudDrizzle,
  CloudRain,
  CloudLightning,
  Droplets,
  Wind,
  Thermometer,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import {
  BD_DISTRICTS,
  BD_DIVISIONS,
  getWeatherConditionBn,
  type WeatherIconKey,
} from '@/lib/bd-districts';

interface WeatherForecastDay {
  date: string;
  maxTemp: number;
  minTemp: number;
  weatherCode: number;
  rainProb: number;
}

interface WeatherData {
  district: {
    id: string;
    en: string;
    bn: string;
    divisionBn: string;
  };
  current: {
    temp: number;
    feelsLike: number;
    humidity: number;
    windSpeed: number;
    weatherCode: number;
    isDay: boolean;
    time: string;
  };
  today: {
    maxTemp: number;
    minTemp: number;
    rainProb: number;
  };
  forecast: WeatherForecastDay[];
  fetchedAt: string;
}

const STORAGE_KEY = 'newsphere_weather_district';

const QUICK_DISTRICTS = [
  { id: 'khulna', bn: 'খুলনা' },
  { id: 'dhaka', bn: 'ঢাকা' },
  { id: 'chattogram', bn: 'চট্টগ্রাম' },
  { id: 'sylhet', bn: 'সিলেট' },
];

const WEEKDAYS_BN = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি'];

const toBnNum = (val: number | string): string => {
  const map: Record<string, string> = {
    '0': '০',
    '1': '১',
    '2': '২',
    '3': '৩',
    '4': '৪',
    '5': '৫',
    '6': '৬',
    '7': '৭',
    '8': '৮',
    '9': '৯',
  };
  return String(val).replace(/[0-9]/g, (d) => map[d] || d);
};

function getDayLabelBn(dateStr: string, index: number): string {
  if (index === 0) return 'আগামীকাল';
  const d = new Date(`${dateStr}T12:00:00+06:00`);
  if (isNaN(d.getTime())) return '';
  return WEEKDAYS_BN[d.getDay()] || '';
}

function WeatherIcon({
  iconKey,
  size = 24,
  className = '',
}: {
  iconKey: WeatherIconKey;
  size?: number;
  className?: string;
}) {
  switch (iconKey) {
    case 'sun':
      return <Sun size={size} className={className} />;
    case 'moon':
      return <Moon size={size} className={className} />;
    case 'partly-day':
      return <CloudSun size={size} className={className} />;
    case 'partly-night':
      return <CloudMoon size={size} className={className} />;
    case 'cloud':
      return <Cloud size={size} className={className} />;
    case 'fog':
      return <CloudFog size={size} className={className} />;
    case 'drizzle':
      return <CloudDrizzle size={size} className={className} />;
    case 'rain':
      return <CloudRain size={size} className={className} />;
    case 'storm':
      return <CloudLightning size={size} className={className} />;
  }
}

export default function WeatherWidget() {
  const [districtId, setDistrictId] = useState<string>('khulna');
  const [ready, setReady] = useState<boolean>(false);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<boolean>(false);

  // Restore user's last selected district from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && BD_DISTRICTS.some((d) => d.id === saved)) {
        setDistrictId(saved);
      }
    } catch {
      // ignore storage errors
    } finally {
      setReady(true);
    }
  }, []);

  const loadWeather = useCallback(async (targetId: string, isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);
    setError(false);

    try {
      const res = await fetch(`/api/public/weather?district=${encodeURIComponent(targetId)}`);
      if (!res.ok) throw new Error('Failed');
      const data: WeatherData = await res.json();
      setWeather(data);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    loadWeather(districtId);
  }, [ready, districtId, loadWeather]);

  const handleSelectDistrict = (nextId: string) => {
    setDistrictId(nextId);
    try {
      localStorage.setItem(STORAGE_KEY, nextId);
    } catch {
      // ignore storage errors
    }
  };

  const isNight = weather ? !weather.current.isDay : false;
  const condition = weather
    ? getWeatherConditionBn(weather.current.weatherCode, weather.current.isDay)
    : null;

  return (
    <section
      className="w-full bg-white rounded-none border border-slate-200/90 shadow-2xs overflow-hidden font-sans"
      style={{ fontFamily: 'Bangla, sans-serif' }}
    >
      {/* Header matching নামাজের সময়সূচি & আর্কাইভ */}
      <div className="bg-gradient-to-r from-[#031662] via-[#043096] to-[#0565d6] text-white px-3 py-1.5 flex items-center justify-center">
        <div
          className="text-center text-white antialiased"
          style={{
            fontFamily: 'Bangla, sans-serif',
            fontSize: '22px',
            fontWeight: 400,
            lineHeight: '24px',
            letterSpacing: '0px',
            margin: 0,
          }}
        >
          আজকের আবহাওয়া
        </div>
      </div>

      <div className="p-2.5 space-y-2.5 bg-white">
        {/* 64-District Selector + Refresh */}
        <div className="flex items-center gap-1.5">
          <div className="relative flex-1 min-w-0">
            <MapPin
              size={14}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#0565d6] pointer-events-none"
            />
            <select
              value={districtId}
              onChange={(e) => handleSelectDistrict(e.target.value)}
              aria-label="জেলা নির্বাচন করুন"
              className="w-full pl-7 pr-2 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md text-[15px] font-medium text-[#031662] outline-none focus:border-[#0693FF] cursor-pointer transition truncate"
              style={{ fontFamily: 'Bangla, sans-serif' }}
            >
              {BD_DIVISIONS.map((div) => (
                <optgroup key={div} label={div}>
                  {BD_DISTRICTS.filter((d) => d.divisionBn === div).map((dist) => (
                    <option key={dist.id} value={dist.id}>
                      {dist.bn}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => loadWeather(districtId, true)}
            disabled={loading || refreshing}
            title="আবহাওয়া রিফ্রেশ করুন"
            aria-label="আবহাওয়া রিফ্রেশ করুন"
            className="w-8 h-8 shrink-0 rounded-md border border-slate-200 bg-slate-50 hover:bg-[#031662] text-[#031662] hover:text-white flex items-center justify-center transition cursor-pointer disabled:opacity-50"
          >
            <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
          </button>
        </div>

        {/* 1-Tap Quick Cities */}
        <div className="grid grid-cols-4 gap-1">
          {QUICK_DISTRICTS.map((city) => {
            const active = districtId === city.id;
            return (
              <button
                key={city.id}
                type="button"
                onClick={() => handleSelectDistrict(city.id)}
                className={`py-0.5 px-1 rounded text-[13.5px] leading-snug border transition cursor-pointer truncate ${
                  active
                    ? 'bg-[#031662] text-white border-[#031662]'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-blue-50 hover:text-[#031662]'
                }`}
              >
                {city.bn}
              </button>
            );
          })}
        </div>

        {/* Loading Skeleton */}
        {loading && !weather ? (
          <div className="space-y-2 animate-pulse">
            <div className="h-[106px] rounded-lg bg-slate-100" />
            <div className="grid grid-cols-3 gap-1.5">
              <div className="h-12 rounded-md bg-slate-100" />
              <div className="h-12 rounded-md bg-slate-100" />
              <div className="h-12 rounded-md bg-slate-100" />
            </div>
            <div className="h-14 rounded-md bg-slate-100" />
          </div>
        ) : error && !weather ? (
          <div className="rounded-lg border border-rose-100 bg-rose-50/70 p-4 text-center space-y-2">
            <p className="text-[14px] text-rose-700">আবহাওয়ার তথ্য লোড করা যায়নি।</p>
            <button
              type="button"
              onClick={() => loadWeather(districtId)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#031662] text-white text-[13px] cursor-pointer hover:bg-[#0693FF] transition"
            >
              <RefreshCw size={12} />
              <span>আবার চেষ্টা করুন</span>
            </button>
          </div>
        ) : weather && condition ? (
          <>
            {/* Adaptive Day / Night Hero Card */}
            <div
              className={`rounded-lg p-3 relative overflow-hidden border transition-colors ${
                isNight
                  ? 'bg-gradient-to-br from-[#031662] via-[#0a247a] to-[#1240a8] border-[#0a247a] text-white'
                  : 'bg-gradient-to-br from-[#e6f3ff] via-[#f2f9ff] to-[#ffffff] border-[#c6e2ff] text-[#031662]'
              }`}
            >
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute -top-8 -right-8 w-24 h-24 rounded-full blur-2xl ${
                  isNight ? 'bg-sky-400/20' : 'bg-amber-300/35'
                }`}
              />

              <div className="relative z-10 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-baseline gap-1">
                    <span className="text-[40px] leading-none font-bold tracking-tight tabular-nums">
                      {toBnNum(weather.current.temp)}°
                    </span>
                    <span
                      className={`text-[15px] ${
                        isNight ? 'text-sky-200' : 'text-slate-600'
                      }`}
                    >
                      সে.
                    </span>
                  </div>
                  <div
                    className={`text-[16px] leading-tight mt-1 font-medium ${
                      isNight ? 'text-sky-100' : 'text-[#031662]'
                    }`}
                  >
                    {condition.label}
                  </div>
                  <div
                    className={`text-[12.5px] mt-0.5 truncate ${
                      isNight ? 'text-sky-200/85' : 'text-slate-500'
                    }`}
                  >
                    {weather.district.bn} · {weather.district.divisionBn}
                  </div>
                </div>

                <div className="flex flex-col items-end shrink-0 gap-1.5">
                  <div
                    className={`w-12 h-12 rounded-full flex items-center justify-center ${
                      isNight
                        ? 'bg-white/10 text-amber-200'
                        : 'bg-white/80 text-[#f59e0b] shadow-2xs ring-1 ring-amber-200/60'
                    }`}
                  >
                    <WeatherIcon iconKey={condition.iconKey} size={28} />
                  </div>

                  <div
                    className={`flex items-center gap-2 text-[12.5px] ${
                      isNight ? 'text-sky-100' : 'text-slate-700'
                    }`}
                  >
                    <span className="inline-flex items-center gap-0.5">
                      <ArrowUp size={11} className={isNight ? 'text-amber-300' : 'text-rose-500'} />
                      {toBnNum(weather.today.maxTemp)}°
                    </span>
                    <span className="inline-flex items-center gap-0.5">
                      <ArrowDown size={11} className={isNight ? 'text-sky-300' : 'text-[#0565d6]'} />
                      {toBnNum(weather.today.minTemp)}°
                    </span>
                  </div>
                </div>
              </div>

              {weather.today.rainProb > 0 && (
                <div
                  className={`relative z-10 mt-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[12px] ${
                    isNight
                      ? 'bg-white/15 text-sky-100'
                      : 'bg-[#0693FF]/10 text-[#0068cc]'
                  }`}
                >
                  <CloudRain size={12} />
                  <span>বৃষ্টির সম্ভাবনা {toBnNum(weather.today.rainProb)}%</span>
                </div>
              )}
            </div>

            {/* 3-Column Real-Time Metrics */}
            <div className="grid grid-cols-3 gap-1.5">
              <div className="bg-slate-50 border border-slate-200/80 rounded-md py-1.5 px-1 text-center">
                <Thermometer size={14} className="mx-auto text-rose-500 mb-0.5" />
                <div className="text-[14.5px] font-bold text-[#031662] leading-tight">
                  {toBnNum(weather.current.feelsLike)}°
                </div>
                <div className="text-[12px] text-slate-500 leading-tight">অনুভূত</div>
              </div>

              <div className="bg-slate-50 border border-slate-200/80 rounded-md py-1.5 px-1 text-center">
                <Droplets size={14} className="mx-auto text-[#0693FF] mb-0.5" />
                <div className="text-[14.5px] font-bold text-[#031662] leading-tight">
                  {toBnNum(weather.current.humidity)}%
                </div>
                <div className="text-[12px] text-slate-500 leading-tight">আর্দ্রতা</div>
              </div>

              <div className="bg-slate-50 border border-slate-200/80 rounded-md py-1.5 px-1 text-center">
                <Wind size={14} className="mx-auto text-teal-600 mb-0.5" />
                <div className="text-[14px] font-bold text-[#031662] leading-tight">
                  {toBnNum(weather.current.windSpeed)}{' '}
                  <span className="text-[11px] font-normal text-slate-500">কিমি</span>
                </div>
                <div className="text-[12px] text-slate-500 leading-tight">বাতাস</div>
              </div>
            </div>

            {/* 3-Day Forecast Strip */}
            {weather.forecast.length > 0 && (
              <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-slate-100">
                {weather.forecast.map((day, idx) => {
                  const dayCond = getWeatherConditionBn(day.weatherCode, true);
                  return (
                    <div
                      key={day.date}
                      className="rounded-md bg-[#031662]/[0.03] border border-[#031662]/10 py-1.5 px-1 text-center"
                    >
                      <div className="text-[12.5px] font-medium text-[#031662] leading-tight">
                        {getDayLabelBn(day.date, idx)}
                      </div>
                      <div className="flex justify-center my-1">
                        <WeatherIcon
                          iconKey={dayCond.iconKey}
                          size={17}
                          className="text-[#0565d6]"
                        />
                      </div>
                      <div className="text-[12.5px] leading-tight">
                        <span className="font-bold text-[#031662]">
                          {toBnNum(day.maxTemp)}°
                        </span>
                        <span className="text-slate-400 mx-0.5">/</span>
                        <span className="text-slate-500">{toBnNum(day.minTemp)}°</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        ) : null}
      </div>
    </section>
  );
}
