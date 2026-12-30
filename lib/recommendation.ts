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

/**
 * 거실 움직임 한 줄. 지금 움직이면 "지금 움직임 있음", 아니면 움직임이 끝난 지 얼마나 됐는지.
 * 모르면(센서 없음 · 예전 집 서버) null — 화면에서 숨긴다
 */
export function motionText(motion: { detected: boolean | null; since: string | null } | undefined, now: number) {
  if (!motion || motion.detected === null) return null;
  if (motion.detected) return { text: "지금 움직임 있음", active: true };
  const since = motion.since ? Date.parse(motion.since) : NaN;
  if (!Number.isFinite(since)) return { text: "움직임 없음", active: false };
  const min = Math.max(0, Math.floor((now - since) / 60_000));
  const at = clockText(since, now);
  if (min < 1) return { text: `방금 전까지 움직임 (${at})`, active: false };
  const h = Math.floor(min / 60);
  const ago = h >= 24 ? `${Math.floor(h / 24)}일` : h ? `${h}시간 ${min % 60}분` : `${min}분`;
  return { text: `마지막 움직임 ${ago} 전 (${at})`, active: false };
}

/** 한국 시각 "23:05". 오늘이 아니면 "어제 23:05" 또는 "12/28 23:05" */
function clockText(ms: number, now: number) {
  const day = (t: number) => new Date(t).toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul" });
  const hm = new Date(ms).toLocaleTimeString("ko-KR", { timeZone: "Asia/Seoul", hour: "2-digit", minute: "2-digit", hour12: false });
  if (day(ms) === day(now)) return hm;
  if (day(ms) === day(now - 86_400_000)) return `어제 ${hm}`;
  const md = new Date(ms).toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric" }).replace(/\.\s?/g, "/").replace(/\/$/, "");
  return `${md} ${hm}`;
}
