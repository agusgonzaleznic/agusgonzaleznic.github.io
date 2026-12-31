// Logs, once per cold start, which TLS key exchange group this function's TLS
// stack negotiates with a server that supports the hybrid. Node can't name a
// hybrid group itself, so it is read back from the far end: Cloudflare's trace
// endpoint prints the group the server agreed (kex=) and the protocol (tls=).
// Each real call still gets what its own server picks: SES and GitHub pick
// X25519 today.
//
// Why it exists: the nodejs26.x runtime offers the post-quantum hybrid
// X25519MLKEM768 by default, but nodejs22.x and nodejs24.x turn it off in the
// openssl.cnf their bootstrap loads, so a runtime change can lose it silently.
// kex=X25519MLKEM768 in this line proves it is on; kex=X25519 means it no
// longer is. If that happens, OPENSSL_CONF=/dev/null in the function's
// environment turns it back on. process.versions.openssl is 3.5 either way, so
// it proves nothing and isn't logged.
//
// It never throws and never waits long: one GET, cut off after 1.5 s, and any
// failure is logged by its error name. The same file sits in all three Lambda
// source folders; contact-lambda-src/tls-kex.test.mjs keeps them identical.

export const TRACE_URL = "https://challenges.cloudflare.com/cdn-cgi/trace";
export const TIMEOUT_MS = 1500;

// The kex= and tls= fields of a trace body; null for a field that is missing.
export function parseTrace(text) {
  const fields = {};
  for (const line of String(text).split("\n")) {
    const at = line.indexOf("=");
    if (at > 0) fields[line.slice(0, at)] = line.slice(at + 1).trim();
  }
  return { kex: fields.kex || null, tls: fields.tls || null };
}

export async function logKeyExchange({
  fetchImpl = globalThis.fetch,
  log = console.log,
  timeoutMs = TIMEOUT_MS,
} = {}) {
  const started = Date.now();
  const record = {
    event: "tls_kex",
    openssl_conf: process.env.OPENSSL_CONF ?? null,
  };
  try {
    const res = await fetchImpl(TRACE_URL, {
      signal: AbortSignal.timeout(timeoutMs),
    });
    Object.assign(record, { status: res.status }, parseTrace(await res.text()));
  } catch (err) {
    record.error = err?.name || "Error";
  }
  record.ms = Date.now() - started;
  log(JSON.stringify(record));
  return record;
}
