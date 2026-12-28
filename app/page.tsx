"use client";
// 휴대폰(768px 미만)은 3안 리모컨, PC는 1안 제어 먼저
import { useHouse } from "@/lib/useHouse";
import { Desktop } from "@/components/home/Desktop";
import { Mobile } from "@/components/home/Mobile";

export default function Home() {
  const house = useHouse();
  return (
    <main>
      <div className="md:hidden">
        <Mobile house={house} />
      </div>
      <div className="hidden md:block">
        <Desktop house={house} />
      </div>
    </main>
  );
}
