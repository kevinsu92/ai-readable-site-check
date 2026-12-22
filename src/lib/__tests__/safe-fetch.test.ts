import test from "node:test";
import assert from "node:assert/strict";
import { BlockedError, ipv6ToBytes, isBlockedIp, parseDomain } from "../safe-fetch.ts";

test("IPv4 사설·특수 대역 차단", () => {
  for (const ip of ["127.0.0.1", "0.0.0.0", "10.1.1.1", "172.16.0.1", "172.31.255.255", "192.168.1.1", "169.254.169.254", "100.64.0.1", "224.0.0.1", "255.255.255.255", "198.18.0.1"])
    assert.equal(isBlockedIp(ip), true, ip);
});
test("공인 주소 허용", () => {
  for (const ip of ["93.184.215.14", "8.8.8.8", "172.32.0.1", "2606:4700:4700::1111"]) assert.equal(isBlockedIp(ip), false, ip);
});
test("IPv6 는 표기와 무관하게 차단: 압축·비압축·IPv4 꼬리·매핑·호환·NAT64·6to4·site-local", () => {
  for (const ip of ["::1", "::", "0:0:0:0:0:0:0:1", "0000:0000:0000:0000:0000:0000:0000:0001", "::127.0.0.1", "::7f00:1", "::ffff:127.0.0.1", "::ffff:7f00:1", "::ffff:a9fe:a9fe",
    "0:0:0:0:0:ffff:127.0.0.1", "::ffff:0:127.0.0.1", "64:ff9b::7f00:1", "2002:7f00:1::", "fe80::1", "fec0::1", "fd00:ec2::254", "fc00::1", "ff02::1", "2001:db8::1", "fe80::1%eth0"])
    assert.equal(isBlockedIp(ip), true, ip);
});
test("해석 불가한 문자열은 차단", () => assert.equal(isBlockedIp("not-an-ip"), true));
test("ipv6ToBytes 길이와 값", () => {
  assert.deepEqual(ipv6ToBytes("::1"), [...Array(15).fill(0), 1]);
  assert.equal(ipv6ToBytes("1:2:3:4:5:6:7:8")?.length, 16);
  assert.equal(ipv6ToBytes("zzz"), null);
});
test("parseDomain: 공개 도메인은 정규화", () => {
  assert.equal(parseDomain("https://Example.com/path?x=1"), "example.com");
  assert.equal(parseDomain("example.com"), "example.com");
});
test("parseDomain: 위험·잘못된 입력은 BlockedError", () => {
  for (const s of ["http://127.0.0.1", "2130706433", "0x7f.1", "127.1", "[::1]", "localhost", "a.localhost", "foo.internal", "user:pw@example.com", "ftp://example.com", "file:///etc/passwd", "http://169.254.169.254/", "example.com@127.0.0.1", "", "x", "a".repeat(400)])
    assert.throws(() => parseDomain(s), BlockedError, JSON.stringify(s.slice(0, 40)));
});
