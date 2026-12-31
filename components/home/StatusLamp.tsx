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

/** 서버 연결: 연결되면 서버, 끊기면 서버 꺼짐 */
export function ServerLamp({ online, size = "md" }: { online: boolean; size?: Size }) {
  const Icon = online ? Server : ServerOff;
  return <SignalBadge ok={online} size={size}>{(cls) => <Icon className={cls} strokeWidth={1.8} />}</SignalBadge>;
}
