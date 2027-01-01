"use client";
// PC 화면(1안 · 제어 먼저): 큰 기기 타일 → 가전 → 실내 · 바깥 · 공기 → 지도
import { ServerLamp } from "./StatusLamp";
import type { House } from "@/lib/useHouse";
import type { Device } from "@/lib/types";
import {
  AQI_KOREAN,
  WEATHER_KOREAN,
  degrees,
  getApplianceRecommendation,
  getVentilation,
  onFor,
  percent,
  uvLevel,
  uvTone,
  activeAirAlarm,
  airAlarmTone,
  aqiTone,
  indoorTone,
  weatherKind,
  weatherTone,
  WEATHER_KIND_KOREAN,
} from "@/lib/recommendation";
import { BrightnessSlider, DeviceIcon, sortDevices, useNow, WeatherIcon } from "./parts";
import { KakaoMap } from "./KakaoMap";
import { ApplianceCards } from "./Appliances";
import { PushButton } from "./Push";

const today = () =>
  new Date().toLocaleDateString("ko-KR", { month: "long", day: "numeric", weekday: "long", timeZone: "Asia/Seoul" });

export function Desktop({ house }: { house: House }) {
  const { sensors, online, devices, gateway, busy, error, operate, operateMany, appliances, act, logout } = house;
  const now = useNow();
  const list = sortDevices(devices ?? []);
  const onDevices = list.filter((d) => d.on);
  const projectorOn = appliances?.projector?.on === true;
  /** 켜진 전등 · 콘센트와 빔프로젝터를 함께 끈다 */
  const turnAllOff = () =>
    Promise.all([operateMany(onDevices, { on: false }), projectorOn ? act("projector", { action: "off" }) : null]);
  const rec = getApplianceRecommendation(sensors.indoor.temperature, sensors.indoor.humidity, sensors.outdoor.humidity);
  const vent = getVentilation(
    sensors.air.pm25,
    sensors.indoor.temperature,
    sensors.indoor.humidity,
    sensors.outdoor.temperature,
    sensors.outdoor.humidity,
  );
  const kind = weatherKind(sensors.outdoor.weather, sensors.outdoor.precip);
  const weather = kind ? WEATHER_KIND_KOREAN[kind] : sensors.outdoor.weather ? (WEATHER_KOREAN[sensors.outdoor.weather] ?? sensors.outdoor.weather) : null;
  const aqi = sensors.air.aqi ? (AQI_KOREAN[sensors.air.aqi] ?? sensors.air.aqi) : null;
  const uv = sensors.outdoor.uv;
  const showUv = uv !== undefined && uv !== null && uv.max !== null;
  const pm = (v: string | null) => (v ? parseFloat(v).toFixed(1) : "--");
  const dehumidifierHumidity = appliances?.dehumidifier?.humidity ?? null;
  const airAlarm = activeAirAlarm(sensors.air.alarm);

  return (
    <div className="min-h-screen bg-[#F6F4EF] text-[#1F1D1A] px-8 py-10 lg:px-12">
      <div className="mx-auto flex max-w-[1184px] flex-col gap-7">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="text-[28px] font-bold tracking-[-0.02em]">MSK House</h1>
            <p className="text-sm text-[#5F5A52]">
              {today()} · {sensors.updatedAt ? `마지막 갱신 ${sensors.updatedAt.split(". ").pop()}` : "불러오는 중"}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span
              className={`inline-flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-3.5 text-[13px] font-semibold ${
                online ? "bg-[#EDEAE4] text-[#2F5A2A]" : "bg-[#FBE4E0] text-[#8A2A1A]"
              }`}
            >
              <ServerLamp online={online} size="sm" />
              {online ? "서버 연결됨" : "서버 연결 끊김"}
            </span>
            <PushButton
              className="flex h-11 w-11 items-center justify-center rounded-[10px] border border-[#D9D4CA] bg-white hover:bg-[#FBFAF7]"
              onClass="text-[#2F3B52]"
              offClass="text-[#8A847A]"
            />
            <button
              onClick={logout}
              className="h-11 rounded-[10px] border border-[#D9D4CA] bg-white px-4 text-sm text-[#3A3630] hover:bg-[#FBFAF7]"
            >
              로그아웃
            </button>
          </div>
        </header>

        <section className="flex flex-col gap-3.5">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-lg font-semibold">전등 · 콘센트</h2>
            <div className="flex items-center gap-4 text-sm text-[#5F5A52]">
              <span>{devices ? `${list.length}개 중 ${onDevices.length}개 켜짐` : "불러오는 중"}</span>
              {(onDevices.length > 0 || projectorOn) && (
                <button
                  onClick={turnAllOff}
                  title="켜진 전등 · 콘센트와 빔프로젝터를 끕니다"
                  className="h-9 rounded-lg px-3 text-[#3A3630] underline-offset-4 hover:underline"
                >
                  모두 끄기
                </button>
              )}
            </div>
          </div>
          {!gateway.connected && devices && (
            <p className="rounded-xl bg-[#FBE4E0] px-4 py-3 text-sm text-[#8A2A1A]">
              이케아 게이트웨이에 연결되지 않았습니다{gateway.error ? ` · ${gateway.error}` : ""}
            </p>
          )}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {list.map((d) => (
              <DeviceTile
                key={d.id}
                device={d}
                busy={busy.has(d.id)}
                since={onFor(d.onSince, now)}
                onToggle={() => operate(d, { on: !d.on })}
                onBrightness={(b) => operate(d, { brightness: b })}
              />
            ))}
          </div>
          {error && <p className="text-sm text-[#B5402A]">{error}</p>}
        </section>

        <section className="flex flex-col gap-3.5">
          <h2 className="text-lg font-semibold">가전</h2>
          <ApplianceCards house={house} theme="desktop" className="grid grid-cols-2 items-start gap-4 lg:grid-cols-4" />
        </section>

        <section className={`grid gap-4 ${showUv ? "grid-cols-4" : "grid-cols-3"}`}>
          <Climate title="실내" tone={indoorTone(sensors.indoor.temperature)}>
            <Big value={degrees(sensors.indoor.temperature)} side={percent(sensors.indoor.humidity)} sideClass="text-[22px] font-medium text-[#3A6EA5]" />
            {dehumidifierHumidity !== null && <p className="-mt-2 text-xs text-[#8A857C]">제습기 센서 습도 {dehumidifierHumidity}%</p>}
            <p
              className={`rounded-[10px] px-3 py-2.5 text-sm ${
                rec.action.includes("쾌적") ? "bg-[#EEF3EC] text-[#2F5A2A]" : "bg-[#FBEDE4] text-[#8A3B12]"
              }`}
            >
              {rec.reason}
            </p>
          </Climate>
          <Climate title={`바깥${weather ? ` · ${weather}` : ""}`} tone={weatherTone(kind)} icon={<WeatherIcon kind={kind} className="h-8 w-8" />}>
            <Big value={degrees(sensors.outdoor.temperature)} side={`체감 ${degrees(sensors.outdoor.feelTemperature)}`} />
            <p className="text-sm text-[#5F5A52]">
              습도 {percent(sensors.outdoor.humidity)} · 바람 {sensors.outdoor.windSpeed?.replace(" ", "") ?? "--"} · 강수{" "}
              {sensors.outdoor.rain ?? "0"}
            </p>
          </Climate>
          <Climate title={`공기${aqi ? ` · ${aqi}` : ""}${airAlarm ? ` · ${airAlarm}` : ""}`} tone={airAlarmTone(sensors.air.alarm) ?? aqiTone(sensors.air.aqi)}>
            <Big value={pm(sensors.air.pm25)} side="PM2.5 μg/m³" />
            <p className="text-sm text-[#5F5A52]">
              PM10 {pm(sensors.air.pm10)} · {vent.label}
            </p>
          </Climate>
          {showUv && uv.max !== null && (
            <Climate title={`자외선 · ${uv.day}`} tone={uvTone(uv.max)}>
              <Big value={uvLevel(uv.max)} side={`최고 ${uv.max}`} sideClass={`text-base ${uvTone(uv.max)?.sub ?? "text-[#5F5A52]"}`} />
              <p className={`text-sm ${uvTone(uv.max)?.sub ?? "text-[#5F5A52]"}`}>
                {uv.now !== null ? `지금 ${uv.now}` : "기상청 예보"}
              </p>
            </Climate>
          )}
        </section>

        <KakaoMap className="h-[260px] w-full overflow-hidden rounded-[18px] border border-[#E3DED4] bg-[#E9E5DC]" />
      </div>
    </div>
  );
}

function DeviceTile({
  device: d,
  busy,
  since,
  onToggle,
  onBrightness,
}: {
  device: Device;
  busy: boolean;
  since: string | null;
  onToggle: () => void;
  onBrightness: (v: number) => void;
}) {
  const look = !d.on
    ? "border border-[#E3DED4] bg-white text-[#1F1D1A]"
    : d.type === "light"
      ? "bg-[#F2B544] text-[#2B1E05]"
      : "bg-[#2F3B52] text-white";
  const sub = d.on ? (d.type === "light" ? "text-[#2B1E05]" : "text-[#D3DAE6]") : "text-[#5F5A52]";
  const status = !d.reachable
    ? "응답 없음"
    : d.on
      ? ["켜짐", d.type === "light" && d.brightness !== null ? `밝기 ${d.brightness}%` : null, since].filter(Boolean).join(" · ")
      : "꺼짐";

  return (
    <div className={`flex min-h-[188px] flex-col rounded-[18px] transition-colors ${look} ${busy ? "opacity-70" : ""}`}>
      <button
        onClick={onToggle}
        disabled={busy || !d.reachable}
        aria-pressed={d.on}
        className="flex flex-1 flex-col gap-[18px] rounded-[18px] p-[22px] text-left disabled:cursor-not-allowed"
      >
        <DeviceIcon device={d} className={`h-[30px] w-[30px] ${d.on ? "" : "text-[#8A847A]"}`} />
        <span className="flex flex-col gap-1">
          <span className="text-xl font-bold">{d.name}</span>
          <span className={`text-sm ${sub}`}>{busy ? "바꾸는 중..." : status}</span>
        </span>
        {!(d.type === "light" && d.on && d.brightness !== null) && (
          <span className={`mt-auto text-[13px] ${sub}`}>{d.on ? "눌러서 끄기" : "눌러서 켜기"}</span>
        )}
      </button>
      {d.type === "light" && d.on && d.brightness !== null && (
        <div className="px-[22px] pb-[22px]">
          <BrightnessSlider
            device={d}
            disabled={busy || !d.reachable}
            onCommit={onBrightness}
            className="w-full accent-[#2B1E05]"
          />
        </div>
      )}
    </div>
  );
}

function Climate({ title, children, tone = null, icon = null }: {
  title: string;
  children: React.ReactNode;
  /** 제목 오른쪽 그림(날씨) */
  icon?: React.ReactNode;
  /** 카드 전체 색(자외선 높음 이상) */
  tone?: { card: string; text: string; sub: string } | null;
}) {
  return (
    <div className={`flex flex-col gap-3 rounded-[18px] border p-[22px] ${tone ? `${tone.card} ${tone.text}` : "border-[#E3DED4] bg-white"}`}>
      <div className="flex items-start justify-between gap-2">
        <h2 className={`text-sm font-semibold ${tone ? tone.sub : "text-[#5F5A52]"}`}>{title}</h2>
        {icon && <span className={`-mt-1 shrink-0 ${tone ? tone.sub : "text-[#8A857C]"}`}>{icon}</span>}
      </div>
      {children}
    </div>
  );
}

function Big({ value, side, sideClass = "text-base text-[#5F5A52]" }: { value: string; side: string; sideClass?: string }) {
  return (
    <div className="flex items-baseline gap-[18px]">
      <span className="text-[44px] font-bold tracking-[-0.03em]">{value}</span>
      <span className={sideClass}>{side}</span>
    </div>
  );
}
