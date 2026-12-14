import { useQuery } from "@tanstack/react-query";
import { Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudRain, CloudSun, Sun, Wind, type LucideIcon } from "lucide-react";
import { useTour } from "./tour-context";

function describe(code: number): { label: string; icon: LucideIcon } {
  if (code === 0) return { label: "Clear", icon: Sun };
  if (code <= 2) return { label: "Partly cloudy", icon: CloudSun };
  if (code === 3) return { label: "Cloudy", icon: Cloud };
  if (code <= 48) return { label: "Fog", icon: CloudFog };
  if (code <= 57) return { label: "Drizzle", icon: CloudDrizzle };
  if (code <= 82) return { label: "Rain", icon: CloudRain };
  if (code <= 86) return { label: "Snow", icon: Cloud };
  return { label: "Thunderstorm", icon: CloudLightning };
}

type Forecast = {
  current: { temperature_2m: number; weather_code: number; wind_speed_10m: number };
  daily: { time: string[]; temperature_2m_max: number[]; temperature_2m_min: number[]; weather_code: number[] };
};

/** Current weather at the tour location, from the free Open-Meteo service. */
export function Weather() {
  const { latitude, longitude, weatherPlace } = useTour();
  const { data, isError } = useQuery({
    queryKey: ["weather", latitude, longitude],
    queryFn: async (): Promise<Forecast> => {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,weather_code&timezone=auto&forecast_days=3`;
      const response = await fetch(url);
      if (!response.ok) throw new Error("Weather unavailable");
      return (await response.json()) as Forecast;
    },
    staleTime: 15 * 60_000,
  });
  if (isError) return <p className="text-sm text-muted-foreground">Weather is unavailable right now.</p>;
  if (!data) return <p className="text-sm text-muted-foreground">Loading weather…</p>;
  const now = describe(data.current.weather_code);
  return (
    <div>
      <div className="flex items-center gap-3">
        <now.icon className="size-10 text-gold" />
        <div>
          <p className="tabular font-display text-4xl font-bold leading-none">{Math.round(data.current.temperature_2m)}°C</p>
          <p className="text-sm text-muted-foreground">
            {now.label} in {weatherPlace}
          </p>
        </div>
        <p className="ml-auto flex items-center gap-1 text-sm text-muted-foreground">
          <Wind className="size-4" />
          {Math.round(data.current.wind_speed_10m)} km/h
        </p>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {data.daily.time.map((day, i) => {
          const d = describe(data.daily.weather_code[i] ?? 0);
          return (
            <div key={day} className="rounded-lg bg-secondary px-2 py-1.5 text-center text-xs">
              <p className="font-medium">{new Date(`${day}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" })}</p>
              <d.icon className="mx-auto my-0.5 size-4 text-sea" />
              <p className="tabular text-muted-foreground">
                {Math.round(data.daily.temperature_2m_max[i] ?? 0)}° / {Math.round(data.daily.temperature_2m_min[i] ?? 0)}°
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
