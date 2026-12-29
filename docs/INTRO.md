# 소개 자료

이 서비스를 남에게 알려 줄 때 그대로 가져다 쓰는 글과 그림입니다. 수는 2026-12-27 주 값입니다. 주가 바뀌어도 '12월 27일 주'를 붙이면 그 주의 사실로 남습니다.

## 한 줄

AI 답의 각주에 내 글이 실렸는지, AI 검색 봇에게 문이 열려 있는지 확인합니다.

## 알려 줄 사실

| 사실 | 함께 적을 것 |
|---|---|
| 2026-12-27 주 AI 답 252개 가운데 12개가 그 AI의 검색 봇에게 오지 말라고 적어 둔 글을 각주로 달았습니다 | AI가 그 글을 읽었다는 뜻은 아니고 까닭은 모릅니다 |
| 첫 화면에 주소를 적는 동안 건물에서 내 글이 꽂힌 창이 켜집니다 | 확인을 누르기 전에는 적은 주소를 보내지 않습니다 |
| AI 답을 붙이면 출처 가운데 닫아 둔 글을 보여 줍니다 | 서버에는 출처 주소만 갑니다 |
| 설치와 API 키 없이 파일 하나로 내 robots.txt를 점검합니다 | [`examples/ai-bots.mjs`](../examples/ai-bots.mjs), Node 18 이상 |

공통 한계: 질문 42개의 표본입니다. 파일을 고친다고 AI 답에 실린다는 보장은 없습니다.

## 복사해서 쓰는 글

써 본 뒤 본인 말로 고쳐 올려도 됩니다. 곳마다 홍보 규칙이 다르니 먼저 확인하세요. 직접 쓴 글만 받는 게시판에는 붙이지 마세요.

```text
AI 답 각주에 내 홈페이지 글이 실렸는지 보는 사이트가 있어요. 가입 없이 주소만 넣으면 돼요.
https://ai-readable-site-check.vercel.app
데이터는 GenRank.com API, 출처: GenRank.com
```

```text
12월 27일 주 AI 답 252개 중 12개가, 그 AI의 검색 봇에게 오지 말라는 글을 각주로 달았대요. AI가 읽었다는 뜻은 아니래요.
https://ai-readable-site-check.vercel.app/footnotes
데이터는 GenRank.com API, 출처: GenRank.com
```

```text
AI 답을 복사해 붙이면 그 AI가 막힌 글을 출처로 댔는지 보여 줘요.
https://ai-readable-site-check.vercel.app/gate
데이터는 GenRank.com API, 출처: GenRank.com
```

## 그림

| 그림 | 쓰는 곳 |
|---|---|
| [소셜 미리보기 1280x640](media/social-preview-1280x640.png) | 저장소 설정의 Social preview, 글의 대표 그림 |
| [창이 켜지는 장면 GIF](media/typing-windows.gif) | 블로그 본문 |
| [첫 화면](../public/screenshots/home-390.png) | 블로그 본문 |
| [답 검문](../public/screenshots/gate-390.png) | 블로그 본문 |

GenRank.com 공모전 출품작이고 코드는 MIT 라이선스입니다. 출처: [GenRank.com](https://www.genrank.com) (API 사용)
