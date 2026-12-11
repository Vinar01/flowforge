import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import http from "node:http";
import https from "node:https";
import { setTimeout as sleep } from "node:timers/promises";
import type { WorkflowNode } from "@flowforge/shared-types";
import { mockResponse } from "./examples";
export function publicAddress(ip: string): boolean {
  if (isIP(ip) === 6) {
    const addr = ip.toLowerCase();
    return (
      /^2[0-9a-f]{3}:/.test(addr) &&
      !addr.startsWith("2001:db8:") &&
      !addr.startsWith("2001:0:") &&
      !addr.startsWith("2002:")
    );
  }
  if (isIP(ip) !== 4) return false;
  const [a, b] = ip.split(".").map(Number);
  return !(
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && [0, 168].includes(b)) ||
    (a === 100 && b >= 64 && b <= 127) ||
    a >= 224 ||
    (a === 198 && [18, 19, 51].includes(b)) ||
    (a === 203 && b === 0)
  );
}
export async function safeRequest(
  urlString: string,
  init: {
    method?: string;
    headers?: Record<string, string>;
    body?: unknown;
    signal: AbortSignal;
    timeoutMs?: number;
  },
): Promise<unknown> {
  const url = new URL(urlString);
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password
  )
    throw new Error(
      "Only public HTTP(S) URLs without embedded credentials are allowed",
    );
  const hostname = url.hostname.replace(/^\[|\]$/g, "");
  const addresses = isIP(hostname)
    ? [{ address: hostname, family: isIP(hostname) }]
    : await lookup(hostname, { all: true });
  if (!addresses.length || addresses.some((a) => !publicAddress(a.address)))
    throw new Error(
      "SSRF protection: private or reserved network address blocked",
    );
  if (url.port && !["80", "443"].includes(url.port))
    throw new Error("Only standard HTTP(S) ports are allowed");
  const selected = addresses[0];
  const headers = { ...init.headers };
  for (const h of Object.keys(headers))
    if (
      /^(host|connection|content-length|transfer-encoding|upgrade|proxy-.*)$/i.test(
        h,
      )
    )
      delete headers[h];
  if (init.body !== undefined) headers["content-type"] = "application/json";
  return new Promise((resolve, reject) => {
    const transport = url.protocol === "https:" ? https : http;
    const request = transport.request(
      url,
      {
        method: init.method ?? "GET",
        headers,
        signal: init.signal,
        lookup: (_hostname, _options, callback) =>
          callback(null, selected.address, selected.family),
      },
      (response) => {
        if (
          (response.statusCode ?? 0) >= 300 &&
          (response.statusCode ?? 0) < 400
        ) {
          response.destroy();
          reject(new Error("Redirects are blocked for external requests"));
          return;
        }
        let bytes = 0;
        const chunks: Buffer[] = [];
        response.on("data", (chunk: Buffer) => {
          bytes += chunk.length;
          if (bytes > 2 * 1024 * 1024) {
            response.destroy(new Error("Response exceeds 2 MiB limit"));
            return;
          }
          chunks.push(chunk);
        });
        response.on("error", reject);
        response.on("end", () => {
          if ((response.statusCode ?? 500) >= 400) {
            reject(
              new Error(
                `HTTP request failed with status ${response.statusCode}`,
              ),
            );
            return;
          }
          const body = Buffer.concat(chunks).toString("utf8");
          try {
            resolve(JSON.parse(body));
          } catch {
            resolve({ status: response.statusCode, body });
          }
        });
      },
    );
    request.setTimeout(init.timeoutMs ?? 10000, () =>
      request.destroy(new Error("HTTP request timed out")),
    );
    request.on("error", reject);
    if (init.body !== undefined) request.write(JSON.stringify(init.body));
    request.end();
  });
}
export async function requestNode(
  node: WorkflowNode,
  _input: unknown,
  signal: AbortSignal,
) {
  if (node.type !== "http" && node.type !== "graphql")
    throw new Error("Invalid request node");
  if (node.config.url.startsWith("mock://")) {
    await sleep(node.type === "http" ? 650 : 450, undefined, { signal });
    return structuredClone(mockResponse(node.config.url));
  }
  if (node.type === "graphql")
    return safeRequest(node.config.url, {
      method: "POST",
      body: { query: node.config.query, variables: node.config.variables },
      signal,
    });
  const url = new URL(node.config.url);
  for (const [key, value] of Object.entries(node.config.query ?? {}))
    url.searchParams.set(key, value);
  return safeRequest(url.toString(), { ...node.config, signal });
}
