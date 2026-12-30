/** 신호등처럼: 움직임 있으면 초록불, 없으면 빨간불 */
export function MotionLamp({ active }: { active: boolean }) {
  return (
    <span
      className={`h-2.5 w-2.5 shrink-0 rounded-full ${
        active ? "bg-[#22B35B] shadow-[0_0_0_3px_rgba(34,179,91,0.22)]" : "bg-[#E5484D] shadow-[0_0_0_3px_rgba(229,72,77,0.18)]"
      }`}
      aria-hidden="true"
    />
  );
}
