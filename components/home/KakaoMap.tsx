"use client";
// 카카오맵 · 교통 정보(기존 그대로 옮김)
import { useEffect } from "react";

interface KakaoMaps {
  load: (cb: () => void) => void;
  Map: new (el: HTMLElement, opts: object) => { addOverlayMapTypeId: (id: unknown) => void };
  LatLng: new (lat: number, lng: number) => unknown;
  Marker: new (opts: object) => { setMap: (map: unknown) => void };
  InfoWindow: new (opts: object) => { open: (map: unknown, marker: unknown) => void };
  MapTypeId: { TRAFFIC: unknown };
}

const PLACES = [
  { title: "가양9단지", lat: 37.5587, lng: 126.8638 },
  { title: "성수아이파크", lat: 37.5472, lng: 127.0558 },
];

export function KakaoMap({ className }: { className?: string }) {
  useEffect(() => {
    const init = () => {
      const maps = (window as unknown as { kakao?: { maps?: KakaoMaps } }).kakao?.maps;
      if (!maps) return;
      maps.load(() => {
        const container = document.getElementById("kakao-map");
        if (!container) return;
        const map = new maps.Map(container, { center: new maps.LatLng(37.5587, 126.8638), level: 7 });
        map.addOverlayMapTypeId(maps.MapTypeId.TRAFFIC);
        for (const p of PLACES) {
          const position = new maps.LatLng(p.lat, p.lng);
          const marker = new maps.Marker({ position });
          marker.setMap(map);
          new maps.InfoWindow({
            position,
            content: `<div style="padding:5px;font-size:13px;">${p.title}<br><a href="https://map.kakao.com/link/to/${p.title},${p.lat},${p.lng}" style="color:blue" target="_blank">길찾기</a></div>`,
          }).open(map, marker);
        }
      });
    };
    if ((window as unknown as { kakao?: { maps?: unknown } }).kakao?.maps) init();
    else document.querySelector('script[src*="dapi.kakao.com"]')?.addEventListener("load", init);
  }, []);

  return <div id="kakao-map" className={className} />;
}
