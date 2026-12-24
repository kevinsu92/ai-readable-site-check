// 페이지 머리의 title, description, OG, 트위터 값에 채우지 못한 값이 글자로 새어 나왔는지 찾는다.
const BROKEN = /undefined|\bnull\b|NaN|\[object /;

export function brokenMeta(html: string): string[] {
  const values = [
    ...[...html.matchAll(/<title>([^<]*)<\/title>/g)].map((m) => m[1]),
    ...[...html.matchAll(/<meta (?:name|property)="(?:description|og:[a-z:_]+|twitter:[a-z:_]+)" content="([^"]*)"/g)].map((m) => m[1]),
  ];
  return values.filter((v) => BROKEN.test(v));
}
