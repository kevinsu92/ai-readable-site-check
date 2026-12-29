# robots.txt를 읽을 때 헷갈렸던 세 가지

## 1. 내 이름이 적힌 묶음이 있으면 `*` 묶음은 보지 않습니다

```
User-agent: *
Disallow: /

User-agent: GPTBot
Allow: /blog
```

이 파일에서 GPTBot은 `/admin`도 열 수 있습니다. 자기 이름이 적힌 묶음만 따르고 거기에는 막는 줄이 없기 때문입니다. 반대로 Googlebot은 이름이 없어 `*`를 따르니 막힙니다.

## 2. 줄 순서가 아니라 긴 규칙이 이깁니다

`Disallow: /`와 `Allow: /blog`가 같은 묶음에 있으면 `/blog/글`에는 더 긴 `Allow: /blog`가 적용됩니다. 길이가 같으면 허용이 이깁니다.

## 3. 읽지 못한 것과 없는 것은 다릅니다

404는 규칙이 없다는 뜻이라 다 열린 것으로 봅니다. 5xx는 표준(RFC 9309)에서 전부 막힌 것으로 보라고 합니다. 429처럼 요청이 많다고 돌려보낸 경우에는 열림도 닫힘도 말하지 않고 '모름'으로 둡니다. [`examples/ai-bots.mjs`](../examples/ai-bots.mjs)는 5xx도 '모름'으로 적습니다.

## 직접 보기

```bash
curl -O https://raw.githubusercontent.com/kevinsu92/ai-readable-site-check/main/examples/ai-bots.mjs
node ai-bots.mjs example.com
```
