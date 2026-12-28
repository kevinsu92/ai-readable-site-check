// data/derived/dataset.json 의 계약(contract). 수집·분석 담당이 이 모양으로 내보내면 UI는 그대로 동작한다.
// 없으면 src/data/sample.json(가상 데이터)으로 동작한다.

export type CrawlerState = "open" | "closed" | "partial";

/** GenRank entity.site.reading 을 그대로 옮긴 값 (null = 아직 읽지 못함) */
export interface Reading {
  robots: "found" | "none" | boolean; // 실제 API 는 "found"|"none". boolean 도 허용(샘플)
  status?: number | null; // robots.txt 요청의 HTTP 상태 (403 등이면 판독 불가)
  read_at?: string;
  robots_state?: "found" | "none" | "unreadable"; // found=규칙 읽음 · none=robots.txt 없음(AI 전부 허용) · unreadable=읽지 못함(403·연결 실패)
  crawlers: Record<string, CrawlerState> | null; // 키: 크롤러 토큰(소문자). null = 판독 불가
  sitemap: boolean;
  llms_txt: boolean;
  https: boolean;
  /** 점검에서 읽지 못해 있는지 모르는 파일. 점수에는 절반만 센다. */
  unread?: { sitemap?: boolean; llms?: boolean };
}

export interface CategoryRank {
  key: string;
  rank: number;
  total: number;
  previous_rank: number | null;
}

export interface Brand {
  id: string;
  slug: string;
  name: string;
  host: string | null; // entity.site.host
  reading: Reading | null;
  categories: CategoryRank[];
}

export interface RankedBrandRef {
  id: string;
  rank: number;
  score: number;
  previous_rank: number | null;
}

export interface Category {
  key: string;
  name: string; // name_ko
  total: number; // 카테고리 전체 브랜드 수
  rankings: RankedBrandRef[]; // 수집한 상위 N
}

export interface Finding {
  id: string;
  label: string;
  value: string; // 화면에 쓰는 수치 문장 (예: "62%")
  detail: string;
  n?: number; // 표본 수
  ci95?: [number, number]; // 0~1
  measured?: string; // 측정일
  limit?: string; // 한계 한 줄
}

export interface Dataset {
  meta: {
    week_start: string; // GenRank 측정 주 시작일 (YYYY-MM-DD)
    methodology_version: string;
    language: "ko" | "en";
    generated_at: string;
    reading_measured: string; // reading 은 월 1회 측정
    sample: boolean; // 가상 데이터 여부
  };
  categories: Category[];
  brands: Brand[];
  findings: Finding[];
}
