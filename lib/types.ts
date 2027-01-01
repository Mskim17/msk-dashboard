export interface SensorData {
  indoor: { temperature: string | null; humidity: string | null };
  outdoor: {
    weather: string | null;
    temperature: string | null;
    feelTemperature: string | null;
    humidity: string | null;
    windSpeed: string | null;
    rain: string | null;
    /** 기상청 자외선 지수: 지금 값, 오늘(18시 뒤엔 내일) 최고. 예전 집 서버나 키가 없으면 없다 */
    uv?: { now: number | null; max: number | null; day: string } | null;
    /** 기상청 강수 형태: rain · sleet · snow · null(안 옴). 예전 집 서버나 키가 없으면 없다 */
    precip?: string | null;
  };
  /** alarm: 에어코리아 미세먼지 주의보/경보("없음" · "PM2.5 주의보" …). 측정소 설정이 없거나 예전 집 서버면 없다 */
  air: { aqi: string | null; pm25: string | null; pm10: string | null; alarm?: string | null };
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
  /** 삼성 제습기. 예전 집 서버는 보내지 않는다 */
  dehumidifier?: {
    available: boolean;
    on: boolean;
    humidity: number | null;
    target: number | null;
    mode: string | null;
    modes: string[];
    tankFull: boolean;
    /** normal · wash · replace */
    filter: string | null;
    powerW: number | null;
  } | null;
  /** 예상 전기 사용량(켜진 시간 × 소비전력, 실제 계량 아님). 예전 집 서버는 보내지 않는다 */
  energy?: {
    powerW: number | null;
    todayKwh: number | null;
    monthKwh: number | null;
    todayCost: number | null;
    monthCost: number | null;
    price: number | null;
    /** 지난달들(최근 달이 먼저). 이번 달은 monthKwh · monthCost */
    months?: { month: string; kwh: number; cost: number | null }[];
  } | null;
}

export type ApplianceThing = "vacuum" | "projector" | "speaker" | "dehumidifier";
export type ApplianceAction =
  | { action: "start" | "pause" | "dock" | "locate" }
  | { action: "on" | "off" }
  | { action: "volume"; value: number }
  | { action: "mute"; value: boolean }
  | { action: "source"; value: string }
  | { action: "say"; value: string }
  | { action: "briefing" }
  | { action: "target"; value: number }
  | { action: "mode"; value: string };
