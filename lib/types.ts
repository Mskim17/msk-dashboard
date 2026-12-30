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
  /** 거실 모션센서. detected는 지금 움직임이 있는지(모르면 null), since는 그 상태가 된 시각(ISO). 예전 집 서버는 보내지 않는다 */
  motion?: { detected: boolean | null; since: string | null };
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
  motion: { detected: null, since: null },
  updatedAt: null,
};

/** Home Assistant에 붙은 가전. 집 서버가 HA 앱으로 돌 때만 온다 */
export interface Appliances {
  vacuum: {
    state: string;
    status: string | null;
    battery: number | null;
    error: string | null;
    mainBrushHours: number | null;
    filterHours: number | null;
    lastCleanEnd: string | null;
  } | null;
  projector: { on: boolean; source: string | null; sources: string[]; volume: number | null; muted: boolean | null } | null;
  printer: {
    state: string;
    lowInk: boolean;
    noInk: boolean;
    noPaper: boolean;
    paperJam: boolean;
    doorOpen: boolean;
    totalPages: number | null;
  } | null;
  speaker: { state: string; title: string | null } | null;
}

export type ApplianceThing = "vacuum" | "projector" | "speaker";
export type ApplianceAction =
  | { action: "start" | "pause" | "dock" | "locate" }
  | { action: "on" | "off" }
  | { action: "volume"; value: number }
  | { action: "mute"; value: boolean }
  | { action: "source"; value: string }
  | { action: "say"; value: string };
