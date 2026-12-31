// Logs, once per cold start, which TLS key exchange group this function's TLS
// stack negotiates with a server that supports the hybrid. Node can't name a
// hybrid group itself, so it is read back from the far end: Cloudflare's trace
// endpoint prints the group the server agreed (kex=) and the protocol (tls=).
// Each real call still gets what its own server picks: SES and GitHub pick
// X25519 today.
//
// Why it exists: terraform sets OPENSSL_CONF=/dev/null on this function. The
// nodejs26.x bootstrap otherwise applies the TLS profile Lambda asks for,
// commercial-2025, whose Groups list has no X25519MLKEM768, so every outbound
// TLS connection would be classical. kex=X25519MLKEM768 in this line proves the
// override holds; kex=X25519 means it no longer does. Only a live cold start
// proves it: the public nodejs:26 image applies no profile.
// process.versions.openssl is 3.5 either way, so it proves nothing and isn't
// logged.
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
