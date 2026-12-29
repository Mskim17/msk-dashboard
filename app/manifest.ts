import type { MetadataRoute } from "next";

// 홈 화면에 추가하면 앱처럼 열린다. 아이폰은 이렇게 연 앱에서만 웹 푸시를 받을 수 있다.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "MSK House",
    short_name: "MSK House",
    description: "우리 집 기기 · 알림",
    start_url: "/",
    display: "standalone",
    background_color: "#EEF1F5",
    theme_color: "#15181E",
    lang: "ko",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
