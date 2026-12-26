import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createAtlassianMcp, getAtlassianToken, resolveSite } from "../scripts/mcp-client.mjs";

const envKeys = ["ATLASSIAN_MCP_TOKEN", "ATLASSIAN_MCP_URL", "ATLASSIAN_CLOUD_ID", "ATLASSIAN_SITE_URL"];
const savedEnv = Object.fromEntries(envKeys.map((k) => [k, process.env[k]]));
const savedFetch = globalThis.fetch;
const savedHome = process.env.HOME;
let tmpHome;
let credPath;

function writeCreds(entry) {
  fs.mkdirSync(path.join(tmpHome, ".claude"), { recursive: true });
  fs.writeFileSync(credPath, JSON.stringify({ mcpOAuth: { "atlassian|test": entry } }));
}

function fakeResponse(body, { ok = true, status = 200, session = "session-1" } = {}) {
  return {
    ok,
    status,
    headers: new Headers(session ? { "mcp-session-id": session } : {}),
    text: async () => (typeof body === "string" ? body : JSON.stringify(body)),
  };
}

beforeEach(() => {
  for (const key of envKeys) delete process.env[key];
  tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), "bugbusters-mcp-test-"));
  process.env.HOME = tmpHome;
  credPath = path.join(tmpHome, ".claude", ".credentials.json");
});

afterEach(() => {
  globalThis.fetch = savedFetch;
  if (savedHome === undefined) delete process.env.HOME;
  else process.env.HOME = savedHome;
  for (const key of envKeys) {
    if (savedEnv[key] === undefined) delete process.env[key];
    else process.env[key] = savedEnv[key];
  }
  fs.rmSync(tmpHome, { recursive: true, force: true });
});

describe("getAtlassianToken", () => {
  it("prefers ATLASSIAN_MCP_TOKEN over cached credentials", () => {
    process.env.ATLASSIAN_MCP_TOKEN = "from-env";
    expect(getAtlassianToken()).toBe("from-env");
  });

  it("reads the cached Atlassian OAuth token", () => {
    writeCreds({ serverUrl: "https://mcp.atlassian.com/v2/mcp", accessToken: "cached", expiresAt: Date.now() + 60_000 });
    expect(getAtlassianToken()).toBe("cached");
  });

  it("rejects an expired token without leaking it", () => {
    writeCreds({ serverUrl: "https://mcp.atlassian.com/v2/mcp", accessToken: "SECRET", expiresAt: Date.now() - 1 });
    expect(() => getAtlassianToken()).toThrow(/expired/i);
    expect(() => getAtlassianToken()).not.toThrow(/SECRET/);
  });

  it("ignores a login saved for a different server address", () => {
    writeCreds({ serverUrl: "https://mcp.atlassian.com/v1/mcp", accessToken: "SECRET", expiresAt: Date.now() + 60_000 });
    expect(() => getAtlassianToken()).toThrow(/No Atlassian login saved.*\/v2\/mcp/);
  });

  it("explains how to connect when credentials are missing", () => {
    expect(() => getAtlassianToken()).toThrow(/connect|credentials/i);
  });
});

describe("createAtlassianMcp", () => {
  it("initializes a session, parses JSON results and sends auth", async () => {
    process.env.ATLASSIAN_MCP_TOKEN = "test-token";
    const calls = [];
    globalThis.fetch = vi.fn(async (_url, init) => {
      const req = JSON.parse(init.body);
      calls.push({ req, auth: init.headers.Authorization, session: init.headers["mcp-session-id"] });
      if (req.method === "initialize") {
        return fakeResponse({ result: { serverInfo: { name: "atlassian-mcp-server" } } });
      }
      return fakeResponse({ result: { content: [{ type: "text", text: '{"data":{"key":"KAN-2"}}' }] } });
    });

    const mcp = await createAtlassianMcp();
    const result = await mcp.call("getJiraIssue", { issueIdOrKey: "KAN-2" });

    expect(result).toEqual({ data: { key: "KAN-2" } });
    expect(calls).toHaveLength(2);
    expect(calls[0].auth).toBe("Bearer test-token");
    expect(calls[0].req.method).toBe("initialize");
    expect(calls[1].session).toBe("session-1");
    expect(calls[1].req.params.name).toBe("getJiraIssue");
  });

  it("parses SSE data lines", async () => {
    process.env.ATLASSIAN_MCP_TOKEN = "test-token";
    globalThis.fetch = vi.fn(async (_url, init) => {
      const req = JSON.parse(init.body);
      if (req.method === "initialize") return fakeResponse({ result: {} }, { session: "" });
      return fakeResponse('event: message\ndata: {"result":{"content":[{"type":"text","text":"plain text"}]}}\n\n');
    });

    const mcp = await createAtlassianMcp();
    await expect(mcp.call("getAccessibleAtlassianResources")).resolves.toBe("plain text");
  });

  it("rejects JSON-RPC and tool errors cleanly", async () => {
    process.env.ATLASSIAN_MCP_TOKEN = "test-token";
    globalThis.fetch = vi.fn(async (_url, init) => {
      const req = JSON.parse(init.body);
      if (req.method === "initialize") return fakeResponse({ result: {} }, { session: "" });
      return fakeResponse({ result: { isError: true, content: [{ type: "text", text: "Issue not found" }] } });
    });

    const mcp = await createAtlassianMcp();
    await expect(mcp.call("getJiraIssue", { issueIdOrKey: "NOPE-1" })).rejects.toThrow("Issue not found");
  });
});

describe("resolveSite", () => {
  const a = { id: "id-a", url: "https://a.example.net" };
  const b = { id: "id-b", url: "https://b.example.net" };

  it("uses settings without a lookup when both are set", async () => {
    process.env.ATLASSIAN_CLOUD_ID = "id-x";
    process.env.ATLASSIAN_SITE_URL = "https://x.example.net/";
    const call = vi.fn();
    expect(await resolveSite(call)).toEqual({ cloudId: "id-x", url: "https://x.example.net" });
    expect(call).not.toHaveBeenCalled();
  });

  it("finds the only accessible site, wrapped or not, ignoring repeats", async () => {
    const site = { cloudId: "id-a", url: a.url };
    expect(await resolveSite(async () => [a, a])).toEqual(site);
    expect(await resolveSite(async () => ({ data: [a] }))).toEqual(site);
  });

  it("asks for ATLASSIAN_SITE_URL when several sites match, then honours it", async () => {
    await expect(resolveSite(async () => [a, b])).rejects.toThrow(/ATLASSIAN_SITE_URL.*a\.example.*b\.example/);
    process.env.ATLASSIAN_SITE_URL = b.url;
    expect((await resolveSite(async () => [a, b])).cloudId).toBe("id-b");
  });

  it("fails clearly when no site matches", async () => {
    await expect(resolveSite(async () => [])).rejects.toThrow(/No matching Jira site/);
  });
});
