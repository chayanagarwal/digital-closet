import * as Location from "expo-location";
import { useCallback, useEffect, useState } from "react";

export interface WeatherState {
  tempC: number | null;
  rain: boolean;
  condition: string;
  city: string | null;
  source: "gps" | "city" | "custom" | "loading" | "unavailable";
}

export interface CityResult {
  id: number;
  name: string;
  region?: string;
  country?: string;
  latitude: number;
  longitude: number;
}

function wmoToCondition(code: number): { condition: string; rain: boolean } {
  if (code === 0) return { condition: "Clear", rain: false };
  if (code <= 3) return { condition: "Partly Cloudy", rain: false };
  if (code <= 48) return { condition: "Foggy", rain: false };
  if (code <= 67 || (code >= 80 && code <= 82)) return { condition: "Rain", rain: true };
  if (code <= 77 || (code >= 85 && code <= 86)) return { condition: "Snow", rain: true };
  if (code >= 95) return { condition: "Storm", rain: true };
  return { condition: "Mild", rain: false };
}

async function fetchOpenMeteo(
  latitude: number,
  longitude: number,
): Promise<{ tempC: number; rain: boolean; condition: string }> {
  const res = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${latitude.toFixed(4)}&longitude=${longitude.toFixed(4)}&current=temperature_2m,precipitation,weather_code`,
  );
  if (!res.ok) throw new Error(`Weather HTTP ${res.status}`);
  const data = (await res.json()) as {
    current?: { temperature_2m?: number; precipitation?: number; weather_code?: number };
  };
  const cur = data.current;
  const wmo = wmoToCondition(cur?.weather_code ?? 1);
  return {
    tempC: typeof cur?.temperature_2m === "number" ? Math.round(cur.temperature_2m) : 21,
    rain: wmo.rain || (cur?.precipitation ?? 0) > 0.2,
    condition: wmo.condition,
  };
}

/**
 * Free Open-Meteo Geocoding city search (0 API keys, instant worldwide coverage).
 */
export async function searchWeatherCities(query: string): Promise<CityResult[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const res = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=5&language=en&format=json`,
  );
  if (!res.ok) return [];
  const data = (await res.json()) as {
    results?: {
      id: number;
      name: string;
      admin1?: string;
      country?: string;
      latitude: number;
      longitude: number;
    }[];
  };
  return (data.results ?? []).map((r) => ({
    id: r.id,
    name: r.name,
    region: r.admin1,
    country: r.country,
    latitude: r.latitude,
    longitude: r.longitude,
  }));
}

/**
 * Live local weather via GPS + Open-Meteo (100% free, zero API key),
 * plus explicit city search (for travel/denied GPS) and deliberate custom override.
 */
export function useWeather() {
  const [weather, setWeather] = useState<WeatherState>({
    tempC: null,
    rain: false,
    condition: "Checking local weather…",
    city: null,
    source: "loading",
  });
  const [permissionDenied, setPermissionDenied] = useState(false);

  const refreshLive = useCallback(async () => {
    setWeather((prev) => ({ ...prev, source: "loading" }));
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== "granted") {
        setPermissionDenied(true);
        setWeather({
          tempC: null,
          rain: false,
          condition: "Set city or enable GPS",
          city: null,
          source: "unavailable",
        });
        return;
      }
      setPermissionDenied(false);
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const { latitude, longitude } = pos.coords;

      const [forecast, geo] = await Promise.all([
        fetchOpenMeteo(latitude, longitude),
        Location.reverseGeocodeAsync({ latitude, longitude }).catch(() => []),
      ]);
      const city = geo[0]?.city ?? geo[0]?.subregion ?? geo[0]?.region ?? "Current location";

      setWeather({
        ...forecast,
        city,
        source: "gps",
      });
    } catch {
      setWeather({
        tempC: null,
        rain: false,
        condition: "Set city or enable GPS",
        city: null,
        source: "unavailable",
      });
    }
  }, []);

  const selectCity = useCallback(async (city: CityResult) => {
    setWeather((prev) => ({ ...prev, source: "loading", city: city.name }));
    try {
      const forecast = await fetchOpenMeteo(city.latitude, city.longitude);
      setWeather({
        ...forecast,
        city: city.name,
        source: "city",
      });
    } catch {
      setWeather({
        tempC: null,
        rain: false,
        condition: "Could not load forecast",
        city: city.name,
        source: "unavailable",
      });
    }
  }, []);

  const setCustomForecast = useCallback((tempC: number, rain: boolean) => {
    const condition = rain
      ? tempC <= 4
        ? "Snow"
        : "Rain"
      : tempC >= 28
        ? "Hot"
        : tempC <= 13
          ? "Chilly"
          : "Clear";
    setWeather({
      tempC,
      rain,
      condition,
      city: "Custom",
      source: "custom",
    });
  }, []);

  useEffect(() => {
    void refreshLive();
  }, [refreshLive]);

  return {
    weather,
    permissionDenied,
    refreshLive,
    selectCity,
    setCustomForecast,
  };
}
