export interface SensorData {
  indoor: { temperature: string | null; humidity: string | null };
  outdoor: {
    weather: string | null;
    temperature: string | null;
    feelTemperature: string | null;
    humidity: string | null;
    windSpeed: string | null;
    rain: string | null;
  };
  air: { aqi: string | null; pm25: string | null; pm10: string | null };
  updatedAt: string | null;
}

export interface Device {
  id: number;
  name: string;
  type: "light" | "plug";
  on: boolean;
  brightness: number | null;
  reachable: boolean;
  /** 켜진 시각(ms). 모르면 null */
  onSince: number | null;
}

export type Operation = { on?: boolean; brightness?: number };

export const EMPTY_SENSORS: SensorData = {
  indoor: { temperature: null, humidity: null },
  outdoor: { weather: null, temperature: null, feelTemperature: null, humidity: null, windSpeed: null, rain: null },
  air: { aqi: null, pm25: null, pm10: null },
  updatedAt: null,
};
