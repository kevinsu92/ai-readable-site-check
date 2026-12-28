// API 경로(src/app)를 node --test 에서 불러오기 위한 최소 해석기: "@/..." 별칭과 "next/server".
// 공유 그림은 JSX 라 node 가 읽지 못해, 받은 값을 그대로 돌려주는 대역으로 바꾼다.
import fs from "node:fs";
import { registerHooks } from "node:module";

const src = new URL("../../../", import.meta.url);
registerHooks({
  resolve(spec, context, next) {
    if (spec === "next/server") return next("next/server.js", context);
    if (spec === "@/lib/og") return next(new URL("./og-stub.ts", import.meta.url).href, context);
    if (spec.startsWith("@/")) {
      const file = [".ts", ".tsx", ""].map((ext) => new URL(spec.slice(2) + ext, src)).find((u) => fs.existsSync(u));
      if (file) return next(file.href, context);
    }
    return next(spec, context);
  },
  // /api/og 의 route.tsx 에는 JSX 가 없어 타입만 지우면 그대로 읽힌다.
  load(url, context, next) {
    if (url.endsWith("/app/api/og/route.tsx")) return { format: "module-typescript", source: fs.readFileSync(new URL(url)), shortCircuit: true };
    return next(url, context);
  },
});
