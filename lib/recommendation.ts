export interface RecommendationResult {
  action: string;
  reason: string;
  discomfortIndex?: number;
  badgeVariant?: "default" | "secondary" | "destructive" | "outline";
}

export function getApplianceRecommendation(
  indoorTempStr: string | null,
  indoorHumStr: string | null,
  outdoorHumStr: string | null
): RecommendationResult {
  if (!indoorTempStr || !indoorHumStr) {
    return { action: "데이터 없음", reason: "온습도 데이터를 불러오는 중입니다.", badgeVariant: "outline" };
  }

  // 문구에 23.02 같은 값이 그대로 나오지 않게 온도는 소수 한 자리, 습도는 정수로
  const temp = Math.round(parseFloat(indoorTempStr) * 10) / 10;
  const hum = Math.round(parseFloat(indoorHumStr));

  if (isNaN(temp) || isNaN(hum)) {
    return { action: "데이터 오류", reason: "유효하지 않은 온습도 값입니다.", badgeVariant: "outline" };
  }

  // 1. 겨울철 난방 (실내 18°C 미만)
  if (temp < 18) {
    let reason = `실내 온도가 ${temp}°C로 낮아 난방 가동을 권장합니다.`;
    if (hum < 35) reason += " (습도가 35% 미만이므로 가습기 동시 가동 추천)";
    return {
      action: "🔥 난방 추천",
      reason,
      badgeVariant: "destructive",
    };
  }

  // 불쾌지수 계산
  const di = 0.81 * temp + 0.01 * hum * (0.99 * temp - 14.3) + 46.3;
  const roundedDI = Math.round(di * 10) / 10;

  // 2. 에어컨 조건 (기온 31°C 이상 AND 불쾌지수 80 이상)
  if (temp >= 31 && di >= 80) {
    return {
      action: "❄️ 에어컨 추천",
      reason: `기온(${temp}°C)과 불쾌지수(${roundedDI})가 모두 높습니다. 에어컨을 켜세요.`,
      discomfortIndex: roundedDI,
      badgeVariant: "destructive",
    };
  }

  // 3. 제습기 조건 (31°C 미만 AND 실내 습도 70% 이상)
  if (temp < 31 && hum >= 70) {
    return {
      action: "💧 제습기 추천",
      reason: `기온은 ${temp}°C로 에어컨 틀 수준은 아니지만, 습도(${hum}%)가 높아 제습기를 권장합니다.`,
      discomfortIndex: roundedDI,
      badgeVariant: "secondary",
    };
  }

  // 4. 쾌적 상태
  return {
    action: "🍃 실내 쾌적",
    reason: `실내 온도(${temp}°C)와 습도(${hum}%)가 적정한 수준입니다.`,
    discomfortIndex: roundedDI,
    badgeVariant: "default",
  };
}
// 환기 안내(기존 공기질 카드에서 옮김)
export interface VentilationResult {
  label: string;
  reason: string;
}

export function getVentilation(
  pm25Str: string | null,
  indoorTempStr: string | null,
  indoorHumStr: string | null,
  outdoorTempStr: string | null,
  outdoorHumStr: string | null,
): VentilationResult {
  const num = (v: string | null) => (v ? parseFloat(v) : null);
  const pm25 = num(pm25Str);
  const inHum = num(indoorHumStr);
  const outHum = num(outdoorHumStr);
  const inTemp = num(indoorTempStr);
  const outTemp = num(outdoorTempStr);

  if (pm25 !== null && pm25 > 35) return { label: "환기 자제", reason: `초미세먼지(${pm25}µg/m³) 농도가 높습니다.` };
  if (outHum !== null && inHum !== null && outHum > inHum && outHum >= 75) {
    return { label: "환기 자제", reason: `바깥 습도(${outHum}%)가 실내(${inHum}%)보다 높아 꿉꿉해집니다.` };
  }
  if (inTemp !== null && outTemp !== null && inTemp >= 26 && outTemp < inTemp - 2) {
    return { label: "맞바람 환기", reason: `바깥(${outTemp}°C)이 실내(${inTemp}°C)보다 시원합니다. 창문을 열어 열기를 빼세요.` };
  }
  return { label: "환기 가능", reason: "바깥 공기 상태가 괜찮습니다." };
}

export const AQI_KOREAN: Record<string, string> = {
  Good: "좋음",
  Fair: "보통",
  Moderate: "보통",
  Poor: "나쁨",
  "Very Poor": "매우 나쁨",
};

export const WEATHER_KOREAN: Record<string, string> = {
  Clear: "맑음",
  Clouds: "흐림",
  Rain: "비",
  Snow: "눈",
  Drizzle: "이슬비",
  Thunderstorm: "뇌우",
  Mist: "안개",
  Fog: "안개",
  Haze: "연무",
};

/** "16.00 ℃" → "16.0°" */
export function degrees(v: string | null) {
  const n = v ? parseFloat(v) : NaN;
  return Number.isNaN(n) ? "--" : `${n.toFixed(1).replace("-", "−")}°`;
}

/** 자외선 지수 단계(기상청): 0~2 낮음, 3~5 보통, 6~7 높음, 8~10 매우높음, 11 이상 위험 */
export function uvLevel(v: number) {
  return v >= 11 ? "위험" : v >= 8 ? "매우높음" : v >= 6 ? "높음" : v >= 3 ? "보통" : "낮음";
}

/** 자외선 카드 색: 높음 연한 적색, 매우높음 적색, 위험 진한 적색. 낮음 · 보통은 기본(null) */
export function uvTone(v: number | null) {
  if (v === null || v < 6) return null;
  if (v >= 11) return { card: "bg-[#A3211A] border-[#A3211A]", text: "text-white", sub: "text-[#FBE4E1]" };
  if (v >= 8) return { card: "bg-[#EE8177] border-[#EE8177]", text: "text-[#4A0C08]", sub: "text-[#5E1610]" };
  return { card: "bg-[#FCE2DF] border-[#F6C9C4]", text: "text-[#7A1C14]", sub: "text-[#8E3B33]" };
}

export type Tone = { card: string; text: string; sub: string };

/** 실내 카드 색: 18℃ 아래 파랑(추움), 27℃ 이상 주황(더움). 사이는 기본 */
export function indoorTone(v: string | null): Tone | null {
  const n = v ? parseFloat(v) : NaN;
  if (Number.isNaN(n)) return null;
  if (n < 18) return { card: "bg-[#E3EEFB] border-[#C9DCF5]", text: "text-[#15305C]", sub: "text-[#3A5A8C]" };
  if (n >= 27) return { card: "bg-[#FDEBD6] border-[#F6D3AC]", text: "text-[#6B3708]", sub: "text-[#8A4B0F]" };
  return null;
}

/** 미세먼지 등급 색: 좋음 파랑 · 보통 흰색 · 나쁨 주황 · 매우 나쁨 빨강 */
export function aqiTone(aqi: string | null): Tone | null {
  switch (aqi) {
    case "Good":
      return { card: "bg-[#E3EEFB] border-[#C9DCF5]", text: "text-[#15305C]", sub: "text-[#3A5A8C]" };
    case "Fair":
    case "Moderate":
      return null; // 보통: 흰색
    case "Poor":
      return { card: "bg-[#FDEBD6] border-[#F6D3AC]", text: "text-[#6B3708]", sub: "text-[#8A4B0F]" };
    case "Very Poor":
      return { card: "bg-[#FBD9D5] border-[#F4BDB6]", text: "text-[#6E1610]", sub: "text-[#8E1F17]" };
    default:
      return null;
  }
}

/** 지금 날씨 종류: 기상청 강수 형태가 있으면 그게 먼저(rain · sleet · snow), 아니면 OpenWeather(Clear · Clouds …) */
export function weatherKind(weather: string | null, precip: string | null | undefined) {
  if (precip === "snow") return "snow";
  if (precip === "sleet") return "sleet";
  if (precip === "rain") return "rain";
  switch (weather) {
    case "Clear":
      return "clear";
    case "Rain":
    case "Drizzle":
      return precip === null ? "clouds" : "rain"; // 기상청이 "안 옴"이라고 하면 믿는다
    case "Snow":
      return precip === null ? "clouds" : "snow";
    case "Thunderstorm":
      return "storm";
    case "Mist":
    case "Fog":
    case "Haze":
    case "Smoke":
    case "Dust":
      return "fog";
    case "Clouds":
      return "clouds";
    default:
      return null;
  }
}

export const WEATHER_KIND_KOREAN: Record<string, string> = {
  clear: "맑음",
  clouds: "흐림",
  rain: "비",
  sleet: "비/눈",
  snow: "눈",
  storm: "뇌우",
  fog: "안개",
};

/** 바깥 카드 색: 맑음 초록 · 흐림 · 안개 회색 · 비(비/눈 · 뇌우) 파랑 · 눈 흰색 */
export function weatherTone(kind: string | null): Tone | null {
  if (kind === "clear") return { card: "bg-[#E4F2E4] border-[#C8E3C8]", text: "text-[#1F4D1F]", sub: "text-[#2F6B2F]" };
  if (kind === "clouds" || kind === "fog") return { card: "bg-[#E5E7EB] border-[#D1D5DB]", text: "text-[#1F2937]", sub: "text-[#4B5563]" };
  if (kind === "rain" || kind === "sleet" || kind === "storm") return { card: "bg-[#DCEAFB] border-[#BFD7F5]", text: "text-[#12315A]", sub: "text-[#35598A]" };
  return null; // 눈 · 모름: 흰색
}

/** 발령 중인 미세먼지 주의보/경보. 없으면 null */
export function activeAirAlarm(alarm: string | null | undefined) {
  return alarm && alarm !== "없음" ? alarm : null;
}

/** 미세먼지 카드 색: 경보 적색, 주의보 연한 적색(자외선과 같은 색) */
export function airAlarmTone(alarm: string | null | undefined) {
  const a = activeAirAlarm(alarm);
  if (!a) return null;
  return uvTone(a.includes("경보") ? 8 : 6);
}

/** "54.00 %" → "54%" */
export function percent(v: string | null) {
  const n = v ? parseFloat(v) : NaN;
  return Number.isNaN(n) ? "--" : `${Math.round(n)}%`;
}

/** 켜진 지 얼마나 됐는지: "35분째", "1시간 20분째" */
export function onFor(onSince: number | null, now: number) {
  if (!onSince) return null;
  const min = Math.max(0, Math.floor((now - onSince) / 60_000));
  if (min < 1) return "방금 켜짐";
  const h = Math.floor(min / 60);
  return h ? `${h}시간 ${min % 60}분째` : `${min}분째`;
}
