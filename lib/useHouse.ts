"use client";
// 집 서버 값(10초마다)과 기기 제어. 로그인이 풀리면 /login으로 보낸다.
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  EMPTY_SENSORS,
  type ApplianceAction,
  type ApplianceThing,
  type Appliances,
  type Device,
  type Operation,
  type SensorData,
} from "@/lib/types";

const POLL_MS = 10_000;
const APPLIANCE_NAME: Record<ApplianceThing, string> = { vacuum: "로봇청소기", projector: "빔프로젝터", speaker: "구글 홈 미니", dehumidifier: "제습기" };

export function useHouse() {
  const router = useRouter();
  const [sensors, setSensors] = useState<SensorData>(EMPTY_SENSORS);
  const [online, setOnline] = useState(false);
  const [devices, setDevices] = useState<Device[] | null>(null);
  const [gateway, setGateway] = useState<{ connected: boolean; error: string | null }>({ connected: false, error: null });
  const [busy, setBusy] = useState<Set<number>>(new Set());
  const [error, setError] = useState<string | null>(null);
  /** null: 아직 불러오지 못함. 못 불러오면 applianceError에 이유 */
  const [appliances, setAppliances] = useState<Appliances | null>(null);
  const [applianceError, setApplianceError] = useState<string | null>(null);
  const [applianceBusy, setApplianceBusy] = useState<Set<ApplianceThing>>(new Set());

  const toLogin = useCallback(() => router.replace("/login"), [router]);

  const get = useCallback(
    async (path: string) => {
      const res = await fetch(path, { cache: "no-store" });
      if (res.status === 401) {
        toLogin();
        return null;
      }
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "불러오기 실패");
      return json;
    },
    [toLogin],
  );

  const refresh = useCallback(async () => {
    const [s, d, a] = await Promise.allSettled([
      get("/api/house/dashboard"),
      get("/api/house/devices"),
      get("/api/house/appliances"),
    ]);
    if (a.status === "fulfilled") {
      if (a.value) setAppliances(a.value);
      setApplianceError(null);
    } else setApplianceError(a.reason instanceof Error ? a.reason.message : "불러오기 실패");
    if (s.status === "fulfilled") {
      if (s.value) setSensors(s.value);
      setOnline(true);
    } else setOnline(false);
    if (d.status === "fulfilled") {
      if (d.value) {
        setDevices(d.value.devices);
        setGateway({ connected: d.value.connected, error: d.value.error });
      }
    } else {
      setDevices((prev) => prev ?? []);
      setGateway({ connected: false, error: d.reason instanceof Error ? d.reason.message : "불러오기 실패" });
    }
  }, [get]);

  useEffect(() => {
    const first = setTimeout(refresh, 0);
    const t = setInterval(refresh, POLL_MS);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, [refresh]);

  const operate = useCallback(
    async (device: Device, op: Operation) => {
      setBusy((b) => new Set(b).add(device.id));
      setError(null);
      try {
        const res = await fetch(`/api/house/devices/${device.id}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(op),
        });
        if (res.status === 401) return toLogin();
        const json = await res.json();
        if (!res.ok) throw new Error(json.error ?? "제어 실패");
        setDevices((list) => list?.map((d) => (d.id === device.id ? json.device : d)) ?? null);
      } catch (e) {
        setError(`${device.name}: ${e instanceof Error ? e.message : "제어 실패"}`);
      } finally {
        setBusy((b) => {
          const next = new Set(b);
          next.delete(device.id);
          return next;
        });
      }
    },
    [toLogin],
  );

  /** 여러 기기를 한꺼번에(외출 · 귀가) */
  const operateMany = useCallback(
    (targets: Device[], op: Operation) => Promise.all(targets.map((d) => operate(d, op))),
    [operate],
  );

  /** 로봇청소기 · 빔프로젝터 제어. 서버가 바뀐 가전 목록을 돌려준다 */
  const act = useCallback(
    async (thing: ApplianceThing, body: ApplianceAction) => {
      setApplianceBusy((b) => new Set(b).add(thing));
      setError(null);
      try {
        const res = await fetch(`/api/house/appliances/${thing}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        if (res.status === 401) {
          toLogin();
          return false;
        }
        const json = await res.json();
        if (!res.ok) throw new Error(json.error ?? "제어 실패");
        setAppliances(json);
        return true;
      } catch (e) {
        setError(`${APPLIANCE_NAME[thing]}: ${e instanceof Error ? e.message : "제어 실패"}`);
        return false;
      } finally {
        setApplianceBusy((b) => {
          const next = new Set(b);
          next.delete(thing);
          return next;
        });
      }
    },
    [toLogin],
  );

  const logout = useCallback(async () => {
    // 로그아웃하면 이 기기의 알림도 끈다(로그인이 살아 있을 때 집 서버에서 먼저 지운다)
    try {
      const reg = "serviceWorker" in navigator ? await navigator.serviceWorker.getRegistration() : undefined;
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await fetch("/api/house/push/unsubscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: sub.endpoint }),
        }).catch(() => {});
        await sub.unsubscribe();
      }
    } catch {
      // 알림을 못 꺼도 로그아웃은 한다
    }
    await fetch("/api/login", { method: "DELETE" });
    toLogin();
  }, [toLogin]);

  return {
    sensors,
    online,
    devices,
    gateway,
    busy,
    error,
    operate,
    operateMany,
    logout,
    appliances,
    applianceError,
    applianceBusy,
    act,
  };
}

export type House = ReturnType<typeof useHouse>;
