"use client";
// 휴대폰 화면(3안 · 리모컨): 요약 → 추천 → 기기 스위치 → 가전 → 외출 · 귀가
import { LogOut } from "lucide-react";
import type { House } from "@/lib/useHouse";
import type { Device } from "@/lib/types";
import { MotionLamp, ServerLamp } from "./MotionLamp";
import { AQI_KOREAN, WEATHER_KOREAN, degrees, getApplianceRecommendation, motionText, onFor, percent } from "@/lib/recommendation";
import { BrightnessSlider, DeviceIcon, sortDevices, useNow } from "./parts";
import { ApplianceCards } from "./Appliances";
import { PushButton } from "./Push";

/** 귀가 버튼이 켜는 기기(이름) */
const HOME_SCENE = ["독서등"];
/** 실내가 추우면 켜자고 권하는 기기 */
const HEATER = "코타츠";

export function Mobile({ house }: { house: House }) {
  const { sensors, online, devices, gateway, busy, error, operate, operateMany, appliances, act, logout } = house;
  const now = useNow();
  const list = sortDevices(devices ?? []);
  const onDevices = list.filter((d) => d.on);
  const projectorOn = appliances?.projector?.on === true;
  /** 외출: 켜진 전등 · 콘센트와 빔프로젝터를 함께 끈다 */
  const leaveHome = () =>
    Promise.all([operateMany(onDevices, { on: false }), projectorOn ? act("projector", { action: "off" }) : null]);
  const homeDevices = list.filter((d) => HOME_SCENE.includes(d.name) && !d.on);
  const heater = list.find((d) => d.name === HEATER);
  const rec = getApplianceRecommendation(sensors.indoor.temperature, sensors.indoor.humidity, sensors.outdoor.humidity);
  const needsHeat = rec.action.includes("난방");
  const weather = sensors.outdoor.weather ? (WEATHER_KOREAN[sensors.outdoor.weather] ?? sensors.outdoor.weather) : null;
  const aqi = sensors.air.aqi ? (AQI_KOREAN[sensors.air.aqi] ?? sensors.air.aqi) : "--";
  const time = sensors.updatedAt?.split(". ").pop()?.replace(/:\d\d$/, "");
  const motion = motionText(sensors.motion, now);

  return (
    <div className="flex min-h-dvh flex-col gap-[18px] bg-[#EEF1F5] px-5 pt-7 pb-[calc(96px+env(safe-area-inset-bottom))] text-[#15181E]">
      <header className="flex items-center justify-between">
        <div className="flex flex-col gap-0.5">
          <h1 className="text-[22px] font-bold">우리 집</h1>
          <span className={`flex items-center gap-1.5 text-[13px] ${online ? "text-[#586070]" : "text-[#B5402A]"}`}>
            <ServerLamp online={online} size="xs" />
            {online ? `서버 연결됨${time ? ` · ${time}` : ""}` : "서버 연결 끊김"}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <PushButton
            className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#15181E]"
            onClass="text-[#2D5BD8]"
            offClass="text-[#8A919E]"
          />
          <button onClick={logout} aria-label="로그아웃" className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#15181E]">
            <LogOut className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </header>

      <div className="grid grid-cols-3 gap-2.5">
        <Stat label="실내" value={degrees(sensors.indoor.temperature)} sub={`습도 ${percent(sensors.indoor.humidity)}`} subClass="text-[#2D5BD8]" />
        <Stat label={`바깥${weather ? ` · ${weather}` : ""}`} value={degrees(sensors.outdoor.temperature)} sub={`체감 ${degrees(sensors.outdoor.feelTemperature)}`} />
        <Stat label="미세먼지" value={aqi} sub={`PM2.5 ${sensors.air.pm25 ? parseFloat(sensors.air.pm25).toFixed(1) : "--"}`} />
      </div>
      {motion && (
        <div className="-mt-1.5 flex items-center gap-2.5 rounded-[14px] bg-white py-2 pl-2.5 pr-3.5 text-sm">
          <MotionLamp active={motion.active} />
          <span className="text-[#586070]">거실</span>
          <span className={motion.active ? "font-medium text-[#15181E]" : "text-[#15181E]"}>{motion.text}</span>
        </div>
      )}

      {needsHeat && heater && !heater.on ? (
        <div className="flex items-center gap-3 rounded-[14px] bg-[#FFE9DC] px-3.5 py-3 text-sm text-[#8A3B12]">
          <p className="flex-1">
            실내가 {degrees(sensors.indoor.temperature)}C예요. {HEATER}를 켤까요?
          </p>
          <button
            onClick={() => operate(heater, { on: true })}
            disabled={busy.has(heater.id) || !heater.reachable}
            className="h-11 shrink-0 rounded-[10px] bg-[#8A3B12] px-4 font-medium text-white disabled:opacity-50"
          >
            켜기
          </button>
        </div>
      ) : (
        sensors.indoor.temperature && (
          <p
            className={`rounded-[14px] px-3.5 py-3 text-sm ${
              rec.action.includes("쾌적") ? "bg-[#E4F0E2] text-[#2F5A2A]" : "bg-[#FFE9DC] text-[#8A3B12]"
            }`}
          >
            {rec.reason}
          </p>
        )
      )}

      <h2 className="mt-1 text-[15px] font-bold">기기</h2>
      {!gateway.connected && devices && (
        <p className="rounded-[14px] bg-[#FBE4E0] px-3.5 py-3 text-sm text-[#8A2A1A]">
          이케아 게이트웨이에 연결되지 않았습니다{gateway.error ? ` · ${gateway.error}` : ""}
        </p>
      )}
      <div className="flex flex-col gap-2.5">
        {!devices && <p className="text-sm text-[#586070]">불러오는 중...</p>}
        {list.map((d) => (
          <DeviceRow
            key={d.id}
            device={d}
            busy={busy.has(d.id)}
            since={onFor(d.onSince, now)}
            onToggle={() => operate(d, { on: !d.on })}
            onBrightness={(b) => operate(d, { brightness: b })}
          />
        ))}
      </div>

      <h2 className="mt-1 text-[15px] font-bold">가전</h2>
      <ApplianceCards house={house} theme="mobile" className="flex flex-col gap-2.5" />
      {error && <p className="text-sm text-[#B5402A]">{error}</p>}

      <div className="fixed inset-x-0 bottom-0 grid grid-cols-2 gap-2.5 bg-[#EEF1F5]/95 px-5 pt-3 pb-[calc(16px+env(safe-area-inset-bottom))] backdrop-blur">
        <button
          onClick={leaveHome}
          disabled={onDevices.length === 0 && !projectorOn}
          className="h-[52px] rounded-[14px] bg-[#15181E] text-[15px] font-medium text-white disabled:opacity-40"
        >
          외출 · 모두 끄기
        </button>
        <button
          onClick={() => operateMany(homeDevices, { on: true })}
          disabled={homeDevices.length === 0}
          className="h-[52px] rounded-[14px] border border-[#C9CFD9] bg-white text-[15px] font-medium text-[#15181E] disabled:opacity-40"
        >
          귀가 · {HOME_SCENE.join(" · ")} 켜기
        </button>
      </div>
    </div>
  );
}

function Stat({ label, value, sub, subClass = "text-[#586070]" }: { label: string; value: string; sub: string; subClass?: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5 rounded-2xl bg-white p-3.5">
      <span className="truncate text-xs text-[#586070]">{label}</span>
      <span className="text-[26px] font-bold leading-tight">{value}</span>
      <span className={`truncate text-[13px] ${subClass}`}>{sub}</span>
    </div>
  );
}

function DeviceRow({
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
  const detail = !d.reachable
    ? "응답 없음"
    : d.on
      ? [d.type === "light" && d.brightness !== null ? `밝기 ${d.brightness}%` : null, since].filter(Boolean).join(" · ")
      : "";
  const tint = !d.on
    ? { row: "bg-white", track: "bg-[#C9CFD9]", accent: "accent-[#2D5BD8]" }
    : d.type === "light"
      ? { row: "bg-[#FCEFD2]", track: "bg-[#E0A21C]", accent: "accent-[#E0A21C]" }
      : { row: "bg-[#E1E7F2]", track: "bg-[#2F3B52]", accent: "accent-[#2F3B52]" };
  return (
    <div className={`flex flex-col gap-2 rounded-2xl px-4 py-3.5 transition-colors ${tint.row}`}>
      <div className="flex items-center gap-3.5">
        <DeviceIcon device={d} className={`h-6 w-6 shrink-0 ${d.on ? "text-[#C78A00]" : "text-[#8A919E]"}`} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-base font-medium">{d.name}</span>
          {detail && <span className={`text-[13px] ${d.reachable ? "text-[#586070]" : "text-[#B5402A]"}`}>{detail}</span>}
        </span>
        <button
          role="switch"
          aria-checked={d.on}
          aria-label={d.name}
          onClick={onToggle}
          disabled={busy || !d.reachable}
          className={`relative h-8 w-14 shrink-0 rounded-full transition-colors disabled:opacity-50 ${tint.track}`}
        >
          <span
            className={`absolute top-[3px] h-[26px] w-[26px] rounded-full bg-white shadow-sm transition-all ${d.on ? "left-[27px]" : "left-[3px]"}`}
          />
        </button>
      </div>
      {d.type === "light" && d.on && d.brightness !== null && (
        <BrightnessSlider device={d} disabled={busy || !d.reachable} onCommit={onBrightness} className={`w-full ${tint.accent}`} />
      )}
    </div>
  );
}
