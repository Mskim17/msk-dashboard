import { Server, ServerOff } from "lucide-react";
import type { ReactNode } from "react";

type Size = "xs" | "sm" | "md";
const BOX: Record<Size, string> = { xs: "h-5 w-5 rounded-full", sm: "h-6 w-6 rounded-full", md: "h-7 w-7 rounded-lg" };
const ICON: Record<Size, string> = { xs: "h-3.5 w-3.5", sm: "h-4 w-4", md: "h-5 w-5" };

/** 신호등 바탕(좋음: 연한 초록, 나쁨: 연한 빨강) 위에 연한 회색 아이콘 */
function SignalBadge({ ok, size, children }: { ok: boolean; size: Size; children: (cls: string) => ReactNode }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center ${BOX[size]} ${ok ? "bg-[#DDF3E4]" : "bg-[#FBE1E1]"}`}
      aria-hidden="true"
    >
      {children(`${ICON[size]} text-[#8A919E]`)}
    </span>
  );
}

/** 보행신호등처럼: 움직임 있으면 걷는 사람, 없으면 서 있는 사람 */
export function MotionLamp({ active, size = "md" }: { active: boolean; size?: Size }) {
  return (
    <SignalBadge ok={active} size={size}>
      {(cls) => (
        <svg
          viewBox="0 0 24 24"
          className={cls}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {active ? (
            <>
              <circle cx="13.5" cy="4.5" r="2" />
              <path d="M12.8 8.2 10.8 14" />
              <path d="M12.6 9 9.2 11.2" />
              <path d="M12.6 9l2.6 3.2" />
              <path d="M10.8 14l2.6 3 .4 4" />
              <path d="M10.8 14l-2 4-2.6 2" />
            </>
          ) : (
            <>
              <circle cx="12" cy="4.5" r="2" />
              <path d="M9 13.5V9.5A1.5 1.5 0 0 1 10.5 8h3A1.5 1.5 0 0 1 15 9.5v4" />
              <path d="M10.5 12v9" />
              <path d="M13.5 12v9" />
            </>
          )}
        </svg>
      )}
    </SignalBadge>
  );
}

/** 서버 연결: 연결되면 서버, 끊기면 서버 꺼짐 */
export function ServerLamp({ online, size = "md" }: { online: boolean; size?: Size }) {
  const Icon = online ? Server : ServerOff;
  return <SignalBadge ok={online} size={size}>{(cls) => <Icon className={cls} strokeWidth={1.8} />}</SignalBadge>;
}
