import { NextResponse } from 'next/server';
import { getDistrictById } from '@/lib/bd-districts';

export const dynamic = 'force-dynamic';

interface WeatherForecastDay {
  date: string;
  maxTemp: number;
  minTemp: number;
  weatherCode: number;
  rainProb: number;
}

interface WeatherPayload {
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

const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes
const weatherCache = new Map<string, { data: WeatherPayload; expiresAt: number }>();

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const district = getDistrictById(searchParams.get('district'));

  const now = Date.now();
  const cached = weatherCache.get(district.id);
  if (cached && cached.expiresAt > now) {
    return NextResponse.json(cached.data, {
      headers: {
        'Cache-Control': 'public, s-maxage=900, stale-while-revalidate=1800',
      },
    });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);

  try {
    const url =
      `https://api.open-meteo.com/v1/forecast` +
      `?latitude=${district.lat}&longitude=${district.lon}` +
      `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m` +
      `&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code` +
      `&timezone=Asia%2FDhaka&forecast_days=4`;

    const res = await fetch(url, {
      signal: controller.signal,
      next: { revalidate: 900 },
    });

    if (!res.ok) {
      throw new Error(`Open-Meteo returned HTTP ${res.status}`);
    }

    const raw = await res.json();
    const cur = raw?.current;
    const daily = raw?.daily;

    if (!cur || !daily || !Array.isArray(daily.time)) {
      throw new Error('Incomplete weather payload from Open-Meteo');
    }

    const forecast: WeatherForecastDay[] = daily.time
      .slice(1, 4)
      .map((date: string, i: number) => {
        const idx = i + 1;
        return {
          date,
          maxTemp: Math.round(Number(daily.temperature_2m_max?.[idx] ?? 0)),
          minTemp: Math.round(Number(daily.temperature_2m_min?.[idx] ?? 0)),
          weatherCode: Number(daily.weather_code?.[idx] ?? 0),
          rainProb: Math.round(Number(daily.precipitation_probability_max?.[idx] ?? 0)),
        };
      });

    const payload: WeatherPayload = {
      district: {
        id: district.id,
        en: district.en,
        bn: district.bn,
        divisionBn: district.divisionBn,
      },
      current: {
        temp: Math.round(Number(cur.temperature_2m ?? 0)),
        feelsLike: Math.round(Number(cur.apparent_temperature ?? cur.temperature_2m ?? 0)),
        humidity: Math.round(Number(cur.relative_humidity_2m ?? 0)),
        windSpeed: Math.round(Number(cur.wind_speed_10m ?? 0)),
        weatherCode: Number(cur.weather_code ?? 0),
        isDay: Number(cur.is_day ?? 1) === 1,
        time: String(cur.time || ''),
      },
      today: {
        maxTemp: Math.round(Number(daily.temperature_2m_max?.[0] ?? cur.temperature_2m ?? 0)),
        minTemp: Math.round(Number(daily.temperature_2m_min?.[0] ?? cur.temperature_2m ?? 0)),
        rainProb: Math.round(Number(daily.precipitation_probability_max?.[0] ?? 0)),
      },
      forecast,
      fetchedAt: new Date().toISOString(),
    };

    weatherCache.set(district.id, {
      data: payload,
      expiresAt: now + CACHE_TTL_MS,
    });

    return NextResponse.json(payload, {
      headers: {
        'Cache-Control': 'public, s-maxage=900, stale-while-revalidate=1800',
      },
    });
  } catch {
    if (cached) {
      return NextResponse.json(cached.data, {
        headers: {
          'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=900',
        },
      });
    }
    return NextResponse.json(
      { error: 'আবহাওয়ার তথ্য লোড করা যায়নি।' },
      { status: 503 }
    );
  } finally {
    clearTimeout(timeout);
  }
}
