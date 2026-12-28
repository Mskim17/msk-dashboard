"use client";
// 집 서버 값(10초마다)과 기기 제어. 로그인이 풀리면 /login으로 보낸다.
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { EMPTY_SENSORS, type Device, type Operation, type SensorData } from "@/lib/types";

const POLL_MS = 10_000;

export function useHouse() {
  const router = useRouter();
  const [sensors, setSensors] = useState<SensorData>(EMPTY_SENSORS);
  const [online, setOnline] = useState(false);
  const [devices, setDevices] = useState<Device[] | null>(null);
  const [gateway, setGateway] = useState<{ connected: boolean; error: string | null }>({ connected: false, error: null });
  const [busy, setBusy] = useState<Set<number>>(new Set());
  const [error, setError] = useState<string | null>(null);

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
    const [s, d] = await Promise.allSettled([get("/api/house/dashboard"), get("/api/house/devices")]);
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

  const logout = useCallback(async () => {
    await fetch("/api/login", { method: "DELETE" });
    toLogin();
  }, [toLogin]);

  return { sensors, online, devices, gateway, busy, error, operate, operateMany, logout };
}

export type House = ReturnType<typeof useHouse>;
