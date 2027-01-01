"use client";
// 휴대폰 · PC 화면이 같이 쓰는 작은 조각
import { useEffect, useState } from "react";
import { Cloud, CloudFog, CloudHail, CloudLightning, CloudRain, CloudSnow, Lightbulb, Moon, Plug, Sun } from "lucide-react";
import type { Device } from "@/lib/types";

/** 30초마다 바뀌는 현재 시각(켜진 시간 표시용) */
export function useNow(intervalMs = 30_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}

export function DeviceIcon({ device, className }: { device: Device; className?: string }) {
  const Icon = device.type === "light" ? Lightbulb : Plug;
  return <Icon className={className} aria-hidden="true" strokeWidth={1.8} />;
}

/** 밝기 슬라이더: 끌어서 놓을 때 한 번만 보낸다 */
export function BrightnessSlider({
  device,
  disabled,
  onCommit,
  className,
}: {
  device: Device;
  disabled: boolean;
  onCommit: (value: number) => void;
  className?: string;
}) {
  const [value, setValue] = useState(device.brightness ?? 0);
  const [synced, setSynced] = useState(device.brightness);
  if (device.brightness !== synced) {
    // 서버 값이 바뀌면 따라간다(렌더 중 상태 맞추기)
    setSynced(device.brightness);
    setValue(device.brightness ?? 0);
  }
  const commit = () => {
    if (value !== device.brightness) onCommit(Math.max(1, value));
  };
  return (
    <input
      type="range"
      min={1}
      max={100}
      value={value}
      disabled={disabled}
      aria-label={`${device.name} 밝기`}
      aria-valuetext={`${value}%`}
      onChange={(e) => setValue(Number(e.currentTarget.value))}
      onPointerUp={commit}
      onKeyUp={commit}
      className={className}
    />
  );
}

export function sortDevices(devices: Device[]) {
  return [...devices].sort((a, b) => a.type.localeCompare(b.type) || a.name.localeCompare(b.name, "ko"));
}

/** 날씨 그림(weatherKind 값). 맑은 밤(18~6시)은 달 */
export function WeatherIcon({ kind, className }: { kind: string | null; className?: string }) {
  const hour = Number(new Date().toLocaleString("en-US", { timeZone: "Asia/Seoul", hour: "numeric", hourCycle: "h23" }));
  const night = hour >= 18 || hour < 6;
  const props = { className, "aria-hidden": true, strokeWidth: 1.8 } as const;
  switch (kind) {
    case "clear":
      return night ? <Moon {...props} /> : <Sun {...props} />;
    case "rain":
      return <CloudRain {...props} />;
    case "sleet":
      return <CloudHail {...props} />;
    case "snow":
      return <CloudSnow {...props} />;
    case "storm":
      return <CloudLightning {...props} />;
    case "fog":
      return <CloudFog {...props} />;
    case "clouds":
      return <Cloud {...props} />;
    default:
      return null;
  }
}
