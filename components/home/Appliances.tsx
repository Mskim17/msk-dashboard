"use client";
// Home Assistant에 붙은 가전 카드(로봇청소기 · 빔프로젝터 · 제습기 · 프린터 · 구글 홈 미니 · 예상 전기 사용량). 휴대폰 · PC가 같이 쓰고 색만 다르다.
import { useState } from "react";
import { Bot, Droplets, Newspaper, Printer, Projector, Speaker, Volume2, VolumeX, Zap } from "lucide-react";
import type { House } from "@/lib/useHouse";
import type { Appliances as Data } from "@/lib/types";

export type Theme = "mobile" | "desktop";

const THEMES = {
  mobile: {
    card: "rounded-2xl bg-white px-4 py-3.5",
    text: "text-[#15181E]",
    sub: "text-[#586070]",
    warn: "text-[#B5402A]",
    accent: "#2D5BD8",
    primary: "bg-[#15181E] text-white",
    secondary: "border border-[#C9CFD9] bg-white text-[#15181E]",
    switchOn: "bg-[#2D5BD8]",
    switchOff: "bg-[#C9CFD9]",
    iconOn: "text-[#2D5BD8]",
    iconOff: "text-[#8A919E]",
    divider: "border-[#E6E9EE]",
  },
  desktop: {
    card: "rounded-[18px] border border-[#E3DED4] bg-white p-[22px]",
    text: "text-[#1F1D1A]",
    sub: "text-[#5F5A52]",
    warn: "text-[#B5402A]",
    accent: "#2F3B52",
    primary: "bg-[#2F3B52] text-white hover:bg-[#3A4863]",
    secondary: "border border-[#D9D4CA] bg-white text-[#3A3630] hover:bg-[#FBFAF7]",
    switchOn: "bg-[#2F3B52]",
    switchOff: "bg-[#D9D4CA]",
    iconOn: "text-[#2F3B52]",
    iconOff: "text-[#8A847A]",
    divider: "border-[#EDE9E1]",
  },
} as const;

type T = (typeof THEMES)[Theme];

const VACUUM_STATE: Record<string, string> = {
  docked: "도크에서 대기",
  cleaning: "청소 중",
  returning: "도크로 가는 중",
  paused: "일시정지",
  idle: "대기",
  error: "오류",
  unavailable: "응답 없음",
};
const VACUUM_STATUS: Record<string, string> = {
  charging: "충전 중",
  charging_complete: "충전 완료",
  charging_problem: "충전 문제",
};
const PRINTER_STATE: Record<string, string> = { idle: "대기", printing: "인쇄 중", unavailable: "꺼짐 · 응답 없음" };
const SPEAKER_STATE: Record<string, string> = {
  off: "대기",
  idle: "대기",
  playing: "재생 중",
  paused: "일시정지",
  unavailable: "응답 없음",
};

/** 가전 묶음. 집 서버가 가전을 못 주면(HA 앱이 아니거나 HA 문제) 이유만 보인다 */
export function ApplianceCards({ house, theme, className }: { house: House; theme: Theme; className: string }) {
  const { appliances, applianceError } = house;
  const t = THEMES[theme];
  if (!appliances) {
    return <p className={`text-sm ${applianceError ? t.warn : t.sub}`}>{applianceError ?? "불러오는 중..."}</p>;
  }
  return (
    <div className={className}>
      {appliances.vacuum && <VacuumCard house={house} t={t} v={appliances.vacuum} />}
      {appliances.projector && <ProjectorCard house={house} t={t} p={appliances.projector} />}
      {appliances.dehumidifier && <DehumidifierCard house={house} t={t} d={appliances.dehumidifier} />}
      {appliances.printer && <PrinterCard t={t} p={appliances.printer} />}
      {appliances.speaker && <SpeakerCard house={house} t={t} s={appliances.speaker} />}
      {appliances.energy && <EnergyCard t={t} e={appliances.energy} />}
    </div>
  );
}

function Card({ t, icon, title, status, active, children }: {
  t: T;
  icon: React.ReactNode;
  title: string;
  status: React.ReactNode;
  active: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div className={`flex flex-col gap-3 ${t.card} ${t.text}`}>
      <div className="flex items-center gap-3.5">
        <span className={`shrink-0 ${active ? t.iconOn : t.iconOff}`}>{icon}</span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-base font-medium">{title}</span>
          <span className={`text-[13px] ${t.sub}`}>{status}</span>
        </span>
      </div>
      {children}
    </div>
  );
}

const iconClass = "h-6 w-6";

function Btn({ t, kind = "secondary", ...props }: { t: T; kind?: "primary" | "secondary" } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={`h-11 flex-1 rounded-[10px] px-3 text-sm font-medium transition-colors disabled:opacity-50 ${kind === "primary" ? t.primary : t.secondary}`}
    />
  );
}

function VacuumCard({ house, t, v }: { house: House; t: T; v: NonNullable<Data["vacuum"]> }) {
  const busy = house.applianceBusy.has("vacuum");
  const offline = v.state === "unavailable";
  const cleaning = v.state === "cleaning";
  const label = [
    v.state === "docked" && v.status ? (VACUUM_STATUS[v.status] ?? VACUUM_STATE.docked) : (VACUUM_STATE[v.state] ?? v.state),
    v.battery !== null ? `배터리 ${v.battery}%` : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const warnings = [
    v.error ? `오류: ${v.error}` : null,
    v.mainBrushHours !== null && v.mainBrushHours <= 0 ? "메인 브러시 교체 시기가 지났어요" : null,
    v.filterHours !== null && v.filterHours <= 0 ? "필터 교체 시기가 지났어요" : null,
  ].filter(Boolean);

  const start = () => {
    if (window.confirm("로봇청소기 청소를 시작할까요?")) house.act("vacuum", { action: "start" });
  };
  return (
    <Card t={t} icon={<Bot className={iconClass} aria-hidden="true" strokeWidth={1.8} />} title="로봇청소기" status={busy ? "보내는 중..." : label} active={cleaning}>
      {warnings.map((w) => (
        <p key={w} className={`text-[13px] ${t.warn}`}>
          {w}
        </p>
      ))}
      <div className="flex gap-2">
        {cleaning ? (
          <Btn t={t} kind="primary" disabled={busy} onClick={() => house.act("vacuum", { action: "pause" })}>
            일시정지
          </Btn>
        ) : (
          <Btn t={t} kind="primary" disabled={busy || offline} onClick={start}>
            청소 시작
          </Btn>
        )}
        {v.state === "docked" ? (
          <Btn t={t} disabled={busy || offline} onClick={() => house.act("vacuum", { action: "locate" })}>
            위치 찾기
          </Btn>
        ) : (
          <Btn t={t} disabled={busy || offline || v.state === "returning"} onClick={() => house.act("vacuum", { action: "dock" })}>
            도크로
          </Btn>
        )}
      </div>
    </Card>
  );
}

function ProjectorCard({ house, t, p }: { house: House; t: T; p: NonNullable<Data["projector"]> }) {
  const busy = house.applianceBusy.has("projector");
  const [waking, setWaking] = useState(false);
  const status = busy
    ? "보내는 중..."
    : p.on
      ? ["켜짐", p.source].filter(Boolean).join(" · ")
      : waking
        ? "켜는 중 · 30~45초 걸려요"
        : "꺼짐";
  const toggle = async () => {
    if (!p.on) setWaking(true);
    await house.act("projector", { action: p.on ? "off" : "on" });
    if (p.on) setWaking(false);
  };
  if (p.on && waking) setWaking(false); // 켜지면 안내를 지운다(렌더 중 상태 맞추기)

  return (
    <Card t={t} icon={<Projector className={iconClass} aria-hidden="true" strokeWidth={1.8} />} title="빔프로젝터" status={status} active={p.on}>
      <div className="flex items-center justify-between gap-3">
        <span className={`text-sm ${t.sub}`}>전원</span>
        <button
          role="switch"
          aria-checked={p.on}
          aria-label="빔프로젝터 전원"
          onClick={toggle}
          disabled={busy}
          className={`relative h-8 w-14 shrink-0 rounded-full transition-colors disabled:opacity-50 ${p.on ? t.switchOn : t.switchOff}`}
        >
          <span className={`absolute top-[3px] h-[26px] w-[26px] rounded-full bg-white shadow-sm transition-all ${p.on ? "left-[27px]" : "left-[3px]"}`} />
        </button>
      </div>
      {p.on && (
        <>
          {p.sources.length > 0 && (
            <label className="flex items-center justify-between gap-3">
              <span className={`text-sm ${t.sub}`}>입력</span>
              <select
                value={p.source ?? ""}
                disabled={busy}
                onChange={(e) => house.act("projector", { action: "source", value: e.currentTarget.value })}
                className={`h-11 min-w-0 flex-1 rounded-[10px] px-3 text-sm ${t.secondary}`}
              >
                {p.source === null && <option value="">선택</option>}
                {p.sources.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
          )}
          {p.volume !== null && (
            <div className="flex items-center gap-3">
              <button
                onClick={() => house.act("projector", { action: "mute", value: !p.muted })}
                disabled={busy}
                aria-pressed={p.muted ?? false}
                aria-label={p.muted ? "음소거 끄기" : "음소거"}
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] disabled:opacity-50 ${t.secondary}`}
              >
                {p.muted ? <VolumeX className="h-5 w-5" aria-hidden="true" /> : <Volume2 className="h-5 w-5" aria-hidden="true" />}
              </button>
              <VolumeSlider
                value={p.volume}
                disabled={busy}
                accent={t.accent}
                onCommit={(v) => house.act("projector", { action: "volume", value: v })}
              />
              <span className={`w-10 shrink-0 text-right text-sm tabular-nums ${t.sub}`}>{p.volume}</span>
            </div>
          )}
        </>
      )}
    </Card>
  );
}

/** 음량: 끌어서 놓을 때 한 번만 보낸다 */
function VolumeSlider({ value, disabled, accent, onCommit }: { value: number; disabled: boolean; accent: string; onCommit: (v: number) => void }) {
  const [v, setV] = useState(value);
  const [synced, setSynced] = useState(value);
  if (value !== synced) {
    setSynced(value);
    setV(value);
  }
  const commit = () => {
    if (v !== value) onCommit(v);
  };
  return (
    <input
      type="range"
      min={0}
      max={100}
      value={v}
      disabled={disabled}
      aria-label="빔프로젝터 음량"
      aria-valuetext={`${v}`}
      onChange={(e) => setV(Number(e.currentTarget.value))}
      onPointerUp={commit}
      onKeyUp={commit}
      style={{ accentColor: accent }}
      className="min-w-0 flex-1"
    />
  );
}

const DEHUMIDIFIER_MODE: Record<string, string> = {
  Smart: "스마트",
  Max: "최대",
  High: "강",
  Medium: "중",
  Quiet: "저소음",
  ClothesDrying: "의류 건조",
};
const TARGETS = [30, 35, 40, 45, 50, 55, 60, 65, 70];

function DehumidifierCard({ house, t, d }: { house: House; t: T; d: NonNullable<Data["dehumidifier"]> }) {
  const busy = house.applianceBusy.has("dehumidifier");
  const status = busy
    ? "보내는 중..."
    : !d.available
      ? "응답 없음"
      : [
          d.on ? "켜짐" : "꺼짐",
          d.humidity !== null ? `습도 ${d.humidity}%` : null,
          d.on && d.target !== null ? `목표 ${d.target}%` : null,
          d.on && d.powerW !== null ? `${Math.round(d.powerW)}W` : null,
        ]
          .filter(Boolean)
          .join(" · ");
  const warnings = [
    d.tankFull ? "물통이 가득 찼어요. 비워 주세요" : null,
    d.filter === "wash" ? "필터를 씻어 주세요" : d.filter === "replace" ? "필터를 바꿔 주세요" : null,
  ].filter(Boolean);
  const targets = d.target !== null && !TARGETS.includes(d.target) ? [...TARGETS, d.target].sort((a, b) => a - b) : TARGETS;

  return (
    <Card t={t} icon={<Droplets className={iconClass} aria-hidden="true" strokeWidth={1.8} />} title="제습기" status={status} active={d.on}>
      {warnings.map((w) => (
        <p key={w} className={`text-[13px] ${t.warn}`}>
          {w}
        </p>
      ))}
      <div className="flex items-center justify-between gap-3">
        <span className={`text-sm ${t.sub}`}>전원</span>
        <button
          role="switch"
          aria-checked={d.on}
          aria-label="제습기 전원"
          onClick={() => house.act("dehumidifier", { action: d.on ? "off" : "on" })}
          disabled={busy || !d.available}
          className={`relative h-8 w-14 shrink-0 rounded-full transition-colors disabled:opacity-50 ${d.on ? t.switchOn : t.switchOff}`}
        >
          <span className={`absolute top-[3px] h-[26px] w-[26px] rounded-full bg-white shadow-sm transition-all ${d.on ? "left-[27px]" : "left-[3px]"}`} />
        </button>
      </div>
      {d.on && d.available && (
        <>
          {d.modes.length > 0 && (
            <label className="flex items-center justify-between gap-3">
              <span className={`text-sm ${t.sub}`}>운전 모드</span>
              <select
                value={d.mode ?? ""}
                disabled={busy}
                onChange={(e) => house.act("dehumidifier", { action: "mode", value: e.currentTarget.value })}
                className={`h-11 min-w-0 flex-1 rounded-[10px] px-3 text-sm ${t.secondary}`}
              >
                {d.mode === null && <option value="">선택</option>}
                {d.modes.map((m) => (
                  <option key={m} value={m}>
                    {DEHUMIDIFIER_MODE[m] ?? m}
                  </option>
                ))}
              </select>
            </label>
          )}
          {d.target !== null && (
            <label className="flex items-center justify-between gap-3">
              <span className={`text-sm ${t.sub}`}>목표 습도</span>
              <select
                value={d.target}
                disabled={busy}
                onChange={(e) => house.act("dehumidifier", { action: "target", value: Number(e.currentTarget.value) })}
                className={`h-11 min-w-0 flex-1 rounded-[10px] px-3 text-sm ${t.secondary}`}
              >
                {targets.map((v) => (
                  <option key={v} value={v} disabled={!TARGETS.includes(v)}>
                    {v}%
                  </option>
                ))}
              </select>
            </label>
          )}
        </>
      )}
    </Card>
  );
}

function PrinterCard({ t, p }: { t: T; p: NonNullable<Data["printer"]> }) {
  const warnings = [
    p.noInk ? "잉크 없음" : p.lowInk ? "잉크 부족" : null,
    p.noPaper ? "용지 없음" : null,
    p.paperJam ? "용지 걸림" : null,
    p.doorOpen ? "덮개 열림" : null,
  ].filter(Boolean);
  return (
    <Card
      t={t}
      icon={<Printer className={iconClass} aria-hidden="true" strokeWidth={1.8} />}
      title="프린터"
      status={[PRINTER_STATE[p.state] ?? p.state, p.totalPages !== null ? `총 ${p.totalPages.toLocaleString("ko-KR")}장` : null].filter(Boolean).join(" · ")}
      active={p.state === "printing"}
    >
      <p className={`text-[13px] ${warnings.length ? t.warn : t.sub}`}>{warnings.length ? warnings.join(" · ") : "잉크 · 용지 이상 없음"}</p>
    </Card>
  );
}

const kwh = (v: number | null) => (v === null ? "--" : `${v < 10 ? v.toFixed(2) : v.toFixed(1)} kWh`);
const won = (v: number | null) => (v === null ? "--" : `약 ${Math.round(v).toLocaleString("ko-KR")}원`);

/** "2026-12" → "12월", 올해가 아니면 "2025년 12월" */
function monthLabel(m: string) {
  const [y, mo] = m.split("-").map(Number);
  const thisYear = Number(new Date().toLocaleString("en-CA", { timeZone: "Asia/Seoul", year: "numeric" }));
  return y === thisYear ? `${mo}월` : `${y}년 ${mo}월`;
}

/** 예상 전기 사용량: 켜진 기기 × 소비전력을 쌓은 추정치(제습기만 실제 측정 전력) */
function EnergyCard({ t, e }: { t: T; e: NonNullable<Data["energy"]> }) {
  const w = e.powerW ?? 0;
  return (
    <Card
      t={t}
      icon={<Zap className={iconClass} aria-hidden="true" strokeWidth={1.8} />}
      title="전기 사용량 (추정)"
      status={w > 0 ? `지금 ${Math.round(w)}W 쓰는 중` : "지금 켜진 기기 없음"}
      active={w > 0}
    >
      <div className="grid grid-cols-2 gap-2">
        {([["오늘", e.todayKwh, e.todayCost], ["이번 달", e.monthKwh, e.monthCost]] as const).map(([label, k, c]) => (
          <div key={label} className="flex flex-col gap-0.5">
            <span className={`text-xs ${t.sub}`}>{label}</span>
            <span className="text-lg font-bold leading-tight">{won(c)}</span>
            <span className={`text-[13px] ${t.sub}`}>{kwh(k)}</span>
          </div>
        ))}
      </div>
      {e.months && e.months.length > 0 && (
        <div className={`flex flex-col gap-1 border-t pt-2.5 ${t.divider}`}>
          <span className={`text-xs ${t.sub}`}>지난달</span>
          {e.months.slice(0, 6).map((m) => (
            <div key={m.month} className="flex items-baseline justify-between text-sm">
              <span>{monthLabel(m.month)}</span>
              <span>
                <span className="font-medium">{won(m.cost)}</span>
                <span className={`ml-2 text-[13px] ${t.sub}`}>{kwh(m.kwh)}</span>
              </span>
            </div>
          ))}
        </div>
      )}
      <p className={`text-xs ${t.sub}`}>
        켜진 시간 × 소비전력으로 낸 추정치(제습기는 실측){e.price ? ` · 단가 ${Math.round(e.price)}원/kWh` : ""}
      </p>
    </Card>
  );
}

/** 구글 홈 미니로 보낼 문장 최대 길이(집 서버와 같게) */
const MAX_SAY = 200;

function SpeakerCard({ house, t, s }: { house: House; t: T; s: NonNullable<Data["speaker"]> }) {
  const busy = house.applianceBusy.has("speaker");
  const [text, setText] = useState("");
  const playing = s.state === "playing";
  const offline = s.state === "unavailable";
  const say = async (e: React.FormEvent) => {
    e.preventDefault();
    const message = text.trim();
    if (!message) return;
    if (await house.act("speaker", { action: "say", value: message })) setText("");
  };
  return (
    <Card
      t={t}
      icon={<Speaker className={iconClass} aria-hidden="true" strokeWidth={1.8} />}
      title="구글 홈 미니"
      status={busy ? "말하는 중..." : [SPEAKER_STATE[s.state] ?? s.state, playing ? s.title : null].filter(Boolean).join(" · ")}
      active={playing || busy}
    >
      <form onSubmit={say} className="flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.currentTarget.value)}
          maxLength={MAX_SAY}
          placeholder="스피커로 말할 문장"
          aria-label="구글 홈 미니로 말할 문장"
          disabled={busy || offline}
          className={`h-11 min-w-0 flex-1 rounded-[10px] px-3 text-sm disabled:opacity-50 ${t.secondary}`}
        />
        <button
          type="submit"
          disabled={busy || offline || !text.trim()}
          className={`h-11 shrink-0 rounded-[10px] px-4 text-sm font-medium transition-colors disabled:opacity-50 ${t.primary}`}
        >
          말하기
        </button>
      </form>
      <button
        type="button"
        onClick={() => house.act("speaker", { action: "briefing" })}
        disabled={busy || offline}
        className={`mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-[10px] text-sm font-medium transition-colors disabled:opacity-50 ${t.secondary}`}
      >
        <Newspaper className="size-4" aria-hidden="true" strokeWidth={1.8} />
        아침 브리핑 듣기
      </button>
    </Card>
  );
}
