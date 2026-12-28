"use client";

import { useCallback, useEffect, useState } from "react";
import { Lightbulb, Plug } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export interface Device {
  id: number;
  name: string;
  type: "light" | "plug";
  on: boolean;
  brightness: number | null;
  reachable: boolean;
}

interface DevicesResponse {
  connected: boolean;
  error: string | null;
  devices: Device[];
}

export function DeviceCard({ onUnauthorized }: { onUnauthorized: () => void }) {
  const [state, setState] = useState<DevicesResponse | null>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/house/devices", { cache: "no-store" });
      if (res.status === 401) return onUnauthorized();
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "불러오기 실패");
      setState(json);
    } catch (e) {
      setState({ connected: false, error: e instanceof Error ? e.message : "불러오기 실패", devices: [] });
    }
  }, [onUnauthorized]);

  useEffect(() => {
    const first = setTimeout(load, 0);
    const t = setInterval(load, 10000);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, [load]);

  async function operate(device: Device, op: { on?: boolean; brightness?: number }) {
    setBusy(device.id);
    setError(null);
    try {
      const res = await fetch(`/api/house/devices/${device.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(op),
      });
      if (res.status === 401) return onUnauthorized();
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "제어 실패");
      setState((s) => s && { ...s, devices: s.devices.map((d) => (d.id === device.id ? json.device : d)) });
    } catch (e) {
      setError(`${device.name}: ${e instanceof Error ? e.message : "제어 실패"}`);
    } finally {
      setBusy(null);
    }
  }

  const devices = [...(state?.devices ?? [])].sort((a, b) => a.type.localeCompare(b.type) || a.name.localeCompare(b.name, "ko"));

  return (
    <Card className="rounded-xl">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium">전등 · 콘센트</CardTitle>
        {state && (
          <Badge variant={state.connected ? "default" : "destructive"}>
            {state.connected ? `${devices.filter((d) => d.on).length}개 켜짐` : "게이트웨이 끊김"}
          </Badge>
        )}
      </CardHeader>
      <CardContent className="space-y-3">
        {!state && <p className="text-sm text-muted-foreground">불러오는 중...</p>}
        {state?.error && <p className="text-sm text-destructive">{state.error}</p>}
        {devices.map((d) => {
          const Icon = d.type === "light" ? Lightbulb : Plug;
          return (
            <div key={d.id} className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Icon className={`h-4 w-4 shrink-0 ${d.on ? "text-amber-500" : "text-muted-foreground"}`} />
                  <span className="text-sm truncate">{d.name}</span>
                  {!d.reachable && <span className="text-xs text-destructive">응답 없음</span>}
                </div>
                <Button
                  size="sm"
                  variant={d.on ? "default" : "outline"}
                  disabled={busy === d.id || !d.reachable}
                  onClick={() => operate(d, { on: !d.on })}
                  aria-pressed={d.on}
                  className="w-16"
                >
                  {busy === d.id ? "..." : d.on ? "켜짐" : "꺼짐"}
                </Button>
              </div>
              {d.type === "light" && d.brightness !== null && (
                <input
                  type="range"
                  min={1}
                  max={100}
                  defaultValue={d.brightness}
                  key={`${d.id}-${d.brightness}`}
                  disabled={busy === d.id || !d.reachable}
                  aria-label={`${d.name} 밝기`}
                  className="w-full accent-amber-500"
                  onPointerUp={(e) => operate(d, { brightness: Number(e.currentTarget.value) })}
                  onKeyUp={(e) => operate(d, { brightness: Number(e.currentTarget.value) })}
                />
              )}
            </div>
          );
        })}
        {error && <p className="text-xs text-destructive">{error}</p>}
      </CardContent>
    </Card>
  );
}
