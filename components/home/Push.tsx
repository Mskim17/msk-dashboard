"use client";
// 웹 푸시 켜기 · 끄기. 아이폰은 홈 화면에 추가한 앱으로 열었을 때만 된다(iOS 16.4+).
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

export function PushControl({ theme }: { theme: "mobile" | "desktop" }) {
  const [state, setState] = useState<State>({ kind: "loading" });
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      await Promise.resolve();
      const supported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
      const ios = /iPad|iPhone|iPod/.test(navigator.userAgent);
      const standalone = window.matchMedia("(display-mode: standalone)").matches;
      if (!supported) return !cancelled && setState({ kind: ios && !standalone ? "needs-install" : "unsupported" });
      const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
      const sub = await reg.pushManager.getSubscription();
      if (cancelled) return;
      if (sub) setState({ kind: "on", sub });
      else setState({ kind: Notification.permission === "denied" ? "denied" : "off" });
    })().catch(() => !cancelled && setState({ kind: "unsupported" }));
    return () => {
      cancelled = true;
    };
  }, []);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setNote(null);
    try {
      await fn();
    } catch (e) {
      setNote(e instanceof Error ? e.message : "실패했습니다");
    } finally {
      setBusy(false);
    }
  };

  const turnOn = () =>
    run(async () => {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState({ kind: permission === "denied" ? "denied" : "off" });
        return;
      }
      const res = await fetch("/api/house/push/key", { cache: "no-store" });
      const { publicKey, error } = await res.json();
      if (!res.ok || !publicKey) throw new Error(error ?? "집 서버에서 알림 키를 받지 못했습니다");
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyToBytes(publicKey) });
      await post("/api/house/push/subscribe", { subscription: sub.toJSON() });
      setState({ kind: "on", sub });
      setNote("알림을 켰어요");
    });

  const turnOff = (sub: PushSubscription) =>
    run(async () => {
      await post("/api/house/push/unsubscribe", { endpoint: sub.endpoint }).catch(() => {});
      await sub.unsubscribe();
      setState({ kind: "off" });
    });

  const test = () =>
    run(async () => {
      const r = await post("/api/house/push/test");
      setNote(r.sent > 0 ? "테스트 알림을 보냈어요" : "보낼 기기가 없어요");
    });

  const t =
    theme === "mobile"
      ? { box: "rounded-2xl bg-white px-4 py-3", text: "text-[#15181E]", sub: "text-[#586070]", primary: "bg-[#15181E] text-white", secondary: "border border-[#C9CFD9] bg-white text-[#15181E]" }
      : { box: "rounded-[14px] border border-[#E3DED4] bg-white px-4 py-3", text: "text-[#1F1D1A]", sub: "text-[#5F5A52]", primary: "bg-[#2F3B52] text-white", secondary: "border border-[#D9D4CA] bg-white text-[#3A3630]" };
  const btn = "h-10 shrink-0 rounded-[10px] px-3.5 text-sm font-medium disabled:opacity-50";

  const message = {
    loading: "알림 확인 중...",
    "needs-install": "알림을 받으려면 Safari 공유 버튼 → '홈 화면에 추가' 후 그 아이콘으로 열어 주세요.",
    unsupported: "이 브라우저는 알림을 지원하지 않아요.",
    denied: "알림이 막혀 있어요. 설정 → 알림에서 MSK House를 허용해 주세요.",
    off: "코타츠 · 로봇청소기 알림을 휴대폰으로 받을 수 있어요.",
    on: "알림 켜짐 · 코타츠 · 로봇청소기",
  }[state.kind];

  return (
    <div className={`flex flex-col gap-2 ${t.box} ${t.text}`}>
      <div className="flex items-center gap-3">
        {state.kind === "on" ? <Bell className="h-5 w-5 shrink-0" aria-hidden="true" /> : <BellOff className={`h-5 w-5 shrink-0 ${t.sub}`} aria-hidden="true" />}
        <p className={`min-w-0 flex-1 text-[13px] ${state.kind === "on" ? "" : t.sub}`}>{message}</p>
        {state.kind === "off" && (
          <button onClick={turnOn} disabled={busy} className={`${btn} ${t.primary}`}>
            알림 받기
          </button>
        )}
        {state.kind === "on" && (
          <>
            <button onClick={test} disabled={busy} className={`${btn} ${t.secondary}`}>
              테스트
            </button>
            <button onClick={() => turnOff(state.sub)} disabled={busy} className={`${btn} ${t.secondary}`}>
              끄기
            </button>
          </>
        )}
      </div>
      {note && <p className={`text-[13px] ${t.sub}`}>{note}</p>}
    </div>
  );
}
