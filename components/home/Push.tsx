"use client";
// 웹 푸시 켜기 · 끄기(머리글의 종 버튼). 아이폰은 홈 화면에 추가한 앱으로 열었을 때만 된다(iOS 16.4+).
import { useEffect, useState } from "react";
import { Bell, BellOff } from "lucide-react";

type State =
  | { kind: "loading" }
  | { kind: "needs-install" } // 아이폰 Safari 탭: 홈 화면에 추가해야 함
  | { kind: "unsupported" }
  | { kind: "denied" }
  | { kind: "off" }
  | { kind: "on"; sub: PushSubscription };

function keyToBytes(base64: string) {
  const padded = (base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(padded);
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

async function post(path: string, body?: unknown) {
  const res = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body ?? {}),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? "요청 실패");
  return json;
}

/**
 * 종 버튼 하나: 누르면 알림을 켜고 끈다. 켤 수 없는 상태(홈 화면 앱이 아님 · 알림 막힘)면 이유를 알려 준다.
 * className은 옆의 로그아웃 버튼과 같은 모양을 받는다. onClass · offClass는 아이콘 색.
 */
export function PushButton({ className, onClass, offClass }: { className: string; onClass: string; offClass: string }) {
  const [state, setState] = useState<State>({ kind: "loading" });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      await Promise.resolve();
      const supported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
      const ios = /iPad|iPhone|iPod/.test(navigator.userAgent);
      const standalone = window.matchMedia("(display-mode: standalone)").matches;
      if (!supported)
        return (
          !cancelled &&
          setState({
            kind: ios && !standalone ? "needs-install" : "unsupported",
          })
        );
      const reg = await navigator.serviceWorker.register("/sw.js", {
        scope: "/",
        updateViaCache: "none",
      });
      const sub = await reg.pushManager.getSubscription();
      if (cancelled) return;
      if (sub) setState({ kind: "on", sub });
      else
        setState({
          kind: Notification.permission === "denied" ? "denied" : "off",
        });
    })().catch(() => !cancelled && setState({ kind: "unsupported" }));
    return () => {
      cancelled = true;
    };
  }, []);

  const turnOn = async () => {
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      setState({ kind: permission === "denied" ? "denied" : "off" });
      return;
    }
    const res = await fetch("/api/house/push/key", { cache: "no-store" });
    const { publicKey, error } = await res.json();
    if (!res.ok || !publicKey) throw new Error(error ?? "집 서버에서 알림 키를 받지 못했습니다");
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: keyToBytes(publicKey),
    });
    await post("/api/house/push/subscribe", { subscription: sub.toJSON() });
    setState({ kind: "on", sub });
    // 켜자마자 이 휴대폰으로 확인 알림을 보낸다(실패해도 켜진 상태는 그대로)
    await post("/api/house/push/test", { endpoint: sub.endpoint }).catch(() => {});
  };

  const turnOff = async (sub: PushSubscription) => {
    await post("/api/house/push/unsubscribe", { endpoint: sub.endpoint }).catch(() => {});
    await sub.unsubscribe();
    setState({ kind: "off" });
  };

  const HINT: Partial<Record<State["kind"], string>> = {
    "needs-install": "알림을 받으려면 Safari 공유 버튼 → '홈 화면에 추가' 후 그 아이콘으로 열어 주세요.",
    unsupported: "이 브라우저는 알림을 지원하지 않아요.",
    denied: "알림이 막혀 있어요. 설정 → 알림에서 MSK House를 허용해 주세요.",
  };

  const onClick = async () => {
    const hint = HINT[state.kind];
    if (hint) return window.alert(hint);
    setBusy(true);
    try {
      if (state.kind === "on") await turnOff(state.sub);
      else if (state.kind === "off") await turnOn();
    } catch (e) {
      window.alert(e instanceof Error ? e.message : "알림 설정에 실패했습니다");
    } finally {
      setBusy(false);
    }
  };

  const on = state.kind === "on";
  const label = on ? "알림 끄기 (켜져 있음)" : state.kind === "off" ? "알림 켜기" : "알림";
  return (
    <button
      onClick={onClick}
      disabled={busy || state.kind === "loading"}
      aria-label={label}
      aria-pressed={on}
      title={label}
      className={`${className} disabled:opacity-50`}
    >
      {on ? (
        <Bell className={`h-5 w-5 ${onClass}`} aria-hidden="true" fill="currentColor" />
      ) : (
        <BellOff className={`h-5 w-5 ${offClass}`} aria-hidden="true" />
      )}
    </button>
  );
}
