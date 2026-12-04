// Unit tests for tls-kex.mjs and its wiring in all three Lambdas (contact,
// Storyblok webhook, alert relay). Run: node --test (in this directory).
// Every fetch here is a stub: nothing leaves the machine.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { TRACE_URL, TIMEOUT_MS, parseTrace, logKeyExchange } from "./tls-kex.mjs";

const FOLDERS = [
  "../contact-lambda-src/",
  "../lambda-src/storyblok-rebuild/",
  "../alert-relay-src/",
].map((dir) => new URL(dir, import.meta.url));

const TRACE = [
  "fl=123f45",
  "h=challenges.cloudflare.com",
  "ip=192.0.2.1",
  "ts=1764856800.123",
  "visit_scheme=https",
  "http=http/1.1",
  "tls=TLSv1.3",
  "kex=X25519MLKEM768",
  "",
].join("\n");

function stubFetch(body = TRACE, status = 200) {
  const calls = [];
  const fn = async (url, opts) => {
    calls.push({ url: String(url), opts });
    return new Response(body, { status });
  };
  return { fn, calls };
}

test("the trace URL is Cloudflare's", () => {
  assert.equal(TRACE_URL, "https://challenges.cloudflare.com/cdn-cgi/trace");
});

test("parseTrace reads the group and the protocol", () => {
  assert.deepEqual(parseTrace(TRACE), { kex: "X25519MLKEM768", tls: "TLSv1.3" });
  assert.deepEqual(parseTrace("tls=TLSv1.3\r\nkex=X25519\r\n"), { kex: "X25519", tls: "TLSv1.3" });
});

test("parseTrace gives null for fields the body lacks", () => {
  assert.deepEqual(parseTrace("<html>blocked</html>"), { kex: null, tls: null });
  assert.deepEqual(parseTrace(""), { kex: null, tls: null });
  assert.deepEqual(parseTrace("kex=\ntls="), { kex: null, tls: null });
});

test("logKeyExchange logs one JSON line with the group, and not the IP", async () => {
  const { fn, calls } = stubFetch();
  const lines = [];
  const record = await logKeyExchange({ fetchImpl: fn, log: (l) => lines.push(l) });

  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, TRACE_URL);
  assert.ok(calls[0].opts.signal instanceof AbortSignal, "the request carries a timeout signal");
  assert.equal(lines.length, 1);
  const logged = JSON.parse(lines[0]);
  assert.deepEqual(logged, record);
  assert.equal(logged.event, "tls_kex");
  assert.equal(logged.kex, "X25519MLKEM768");
  assert.equal(logged.tls, "TLSv1.3");
  assert.equal(logged.status, 200);
  assert.equal(typeof logged.ms, "number");
  assert.ok(!("error" in logged));
  assert.ok(!lines[0].includes("192.0.2.1"), "the egress IP is not logged");
});

test("logKeyExchange records OPENSSL_CONF as set, and null when unset", async () => {
  const saved = process.env.OPENSSL_CONF;
  try {
    process.env.OPENSSL_CONF = "/dev/null";
    let r = await logKeyExchange({ fetchImpl: stubFetch().fn, log: () => {} });
    assert.equal(r.openssl_conf, "/dev/null");
    delete process.env.OPENSSL_CONF;
    r = await logKeyExchange({ fetchImpl: stubFetch().fn, log: () => {} });
    assert.equal(r.openssl_conf, null);
  } finally {
    if (saved === undefined) delete process.env.OPENSSL_CONF;
    else process.env.OPENSSL_CONF = saved;
  }
});

test("a body without kex= logs kex null with the status", async () => {
  const r = await logKeyExchange({ fetchImpl: stubFetch("<html>403</html>", 403).fn, log: () => {} });
  assert.equal(r.status, 403);
  assert.equal(r.kex, null);
  assert.ok(!("error" in r));
});

test("a network error is logged by name and never thrown", async () => {
  const lines = [];
  const r = await logKeyExchange({
    fetchImpl: async () => {
      throw new TypeError("fetch failed");
    },
    log: (l) => lines.push(l),
  });
  assert.equal(r.error, "TypeError");
  assert.equal(r.kex, undefined);
  assert.equal(JSON.parse(lines[0]).error, "TypeError");
});

// The test timeout turns a dropped abort signal into a failure, not a hang.
test("a server that never answers is cut off at the timeout", { timeout: 5000 }, async () => {
  // The interval stands in for a real request's open socket, which is what
  // keeps the event loop alive until the cut-off: AbortSignal.timeout's own
  // timer is unref'd, and on Node 22 the test would end before it fired.
  const hang = (_url, { signal }) =>
    new Promise((_resolve, reject) => {
      // Listener first: with no signal this throws before the interval exists,
      // so the file fails instead of staying alive.
      let socket;
      signal.addEventListener(
        "abort",
        () => {
          clearInterval(socket);
          reject(signal.reason);
        },
        { once: true },
      );
      socket = setInterval(() => {}, 1000);
    });
  const started = Date.now();
  const r = await logKeyExchange({ fetchImpl: hang, log: () => {}, timeoutMs: 50 });
  assert.equal(r.error, "TimeoutError");
  assert.ok(Date.now() - started < 1000, "returned soon after the timeout");
});

test("the cut-off stays short: every cold start pays it, inside the 10 s init", () => {
  assert.ok(TIMEOUT_MS > 0 && TIMEOUT_MS <= 1500, `TIMEOUT_MS is ${TIMEOUT_MS}`);
});

test("the three copies of tls-kex.mjs are identical", () => {
  const [first, ...rest] = FOLDERS.map((dir) => readFileSync(new URL("tls-kex.mjs", dir), "utf8"));
  for (const [i, other] of rest.entries()) {
    assert.equal(other, first, `${FOLDERS[i + 1].pathname}tls-kex.mjs differs from the contact copy`);
  }
});

// Each handler module, loaded fresh: no request under node --test, exactly one
// request and one tls_kex line when AWS_LAMBDA_FUNCTION_NAME says it's Lambda.
for (const dir of FOLDERS) {
  const name = dir.pathname.split("/").filter(Boolean).slice(-1)[0];

  test(`${name}/index.mjs logs the key exchange at cold start, in Lambda only`, async () => {
    const savedFetch = globalThis.fetch;
    const savedLog = console.log;
    const savedName = process.env.AWS_LAMBDA_FUNCTION_NAME;
    const { fn, calls } = stubFetch();
    const lines = [];
    try {
      globalThis.fetch = fn;
      console.log = (...args) => lines.push(args.join(" "));

      delete process.env.AWS_LAMBDA_FUNCTION_NAME;
      await import(new URL("index.mjs?outside-lambda", dir).href);
      assert.equal(calls.length, 0, "no request outside Lambda");

      process.env.AWS_LAMBDA_FUNCTION_NAME = "test-function";
      await import(new URL("index.mjs?cold-start", dir).href);
      assert.equal(calls.length, 1, "one request at cold start");
      assert.equal(calls[0].url, TRACE_URL);
      const kexLines = lines.filter((l) => l.includes('"event":"tls_kex"'));
      assert.equal(kexLines.length, 1);
      assert.equal(JSON.parse(kexLines[0]).kex, "X25519MLKEM768");
    } finally {
      globalThis.fetch = savedFetch;
      console.log = savedLog;
      if (savedName === undefined) delete process.env.AWS_LAMBDA_FUNCTION_NAME;
      else process.env.AWS_LAMBDA_FUNCTION_NAME = savedName;
    }
  });
}
