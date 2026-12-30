import * as Location from "expo-location";
import { useCallback, useEffect, useState } from "react";

export interface WeatherState {
  tempC: number | null;
  rain: boolean;
  condition: string;
  city: string | null;
  source: "gps" | "manual" | "loading";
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

const DEFAULT_PRESET: Omit<WeatherState, "source"> = {
  tempC: 24,
  rain: false,
  condition: "Warm & Clear",
  city: "Manual",
};

const MANUAL_PRESETS: Omit<WeatherState, "source">[] = [
  DEFAULT_PRESET,
  { tempC: 15, rain: true, condition: "Cool & Rainy", city: "Manual" },
  { tempC: 10, rain: false, condition: "Chilly", city: "Manual" },
  { tempC: 30, rain: false, condition: "Hot", city: "Manual" },
];

/**
 * Fetches live local weather via GPS + Open-Meteo (100% free, zero API key needed!).
 * Falls back cleanly to tappable manual presets if location permission is denied.
 */
export function useWeather() {
  const [weather, setWeather] = useState<WeatherState>({
    tempC: 21,
    rain: false,
    condition: "Tap for live weather",
    city: null,
    source: "loading",
  });
  const [, setPresetIdx] = useState(0);

  const fetchLive = useCallback(async () => {
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== "granted") {
        setWeather({ ...DEFAULT_PRESET, source: "manual" });
        return;
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const { latitude, longitude } = pos.coords;

      const [weatherRes, geo] = await Promise.all([
        fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${latitude.toFixed(4)}&longitude=${longitude.toFixed(4)}&current=temperature_2m,precipitation,weather_code`,
        ),
        Location.reverseGeocodeAsync({ latitude, longitude }).catch(() => []),
      ]);

      const data = (await weatherRes.json()) as {
        current?: { temperature_2m?: number; precipitation?: number; weather_code?: number };
      };
      const cur = data.current;
      const wmo = wmoToCondition(cur?.weather_code ?? 1);
      const city = geo[0]?.city ?? geo[0]?.subregion ?? geo[0]?.region ?? "Local";

      setWeather({
        tempC: typeof cur?.temperature_2m === "number" ? Math.round(cur.temperature_2m) : 21,
        rain: wmo.rain || (cur?.precipitation ?? 0) > 0.2,
        condition: wmo.condition,
        city,
        source: "gps",
      });
    } catch {
      setWeather({ ...DEFAULT_PRESET, source: "manual" });
    }
  }, []);

  useEffect(() => {
    void fetchLive();
  }, [fetchLive]);

  const cyclePreset = useCallback(() => {
    setPresetIdx((prev) => {
      const next = (prev + 1) % MANUAL_PRESETS.length;
      const p = MANUAL_PRESETS[next];
      if (p) setWeather({ ...p, source: "manual" });
      return next;
    });
  }, []);

  return { weather, refreshWeather: fetchLive, cyclePreset };
}
