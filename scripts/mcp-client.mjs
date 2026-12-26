// Minimal Streamable HTTP client for the Atlassian MCP server.
// Reads Claude Code's cached OAuth token — never prints or persists it.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export const MCP_URL =
  process.env.ATLASSIAN_MCP_URL || "https://mcp.atlassian.com/v2/mcp";

// Uses ATLASSIAN_CLOUD_ID / ATLASSIAN_SITE_URL when set, otherwise the site the login can access.
export async function resolveSite(call) {
  const cloudId = process.env.ATLASSIAN_CLOUD_ID;
  const url = process.env.ATLASSIAN_SITE_URL?.replace(/\/+$/, "");
  if (cloudId && url) return { cloudId, url };

  const res = await call("getAccessibleAtlassianResources");
  const list = [res, res?.data, res?.resources, res?.data?.resources].find(Array.isArray) || [];
  const sites = [...new Map(list.map((s) => [s.id, { cloudId: s.id, url: s.url }])).values()].filter(
    (s) => (!cloudId || s.cloudId === cloudId) && (!url || s.url === url)
  );
  if (sites.length === 1) return sites[0];
  if (!sites.length) throw new Error("No matching Jira site for this login. Check ATLASSIAN_SITE_URL and the Atlassian connection.");
  throw new Error(`Several Jira sites found, set ATLASSIAN_SITE_URL to one of: ${sites.map((s) => s.url).join(", ")}`);
}

export function getAtlassianToken() {
  if (process.env.ATLASSIAN_MCP_TOKEN) return process.env.ATLASSIAN_MCP_TOKEN;

  const credPath = path.join(os.homedir(), ".claude", ".credentials.json");
  if (!fs.existsSync(credPath)) {
    throw new Error(
      "No Atlassian MCP credentials found. Run Claude Code and connect the atlassian MCP, or set ATLASSIAN_MCP_TOKEN."
    );
  }
  const cred = JSON.parse(fs.readFileSync(credPath, "utf8"));
  const entry = Object.entries(cred.mcpOAuth || {})
    .filter(([, value]) => value.serverUrl === MCP_URL)
    .sort(([, a], [, b]) => (b.expiresAt || 0) - (a.expiresAt || 0))[0];
  if (!entry) {
    throw new Error(
      `No Atlassian login saved for ${MCP_URL}. Reconnect atlassian in Claude Code (/mcp) or set ATLASSIAN_MCP_TOKEN.`
    );
  }
  const { accessToken, expiresAt } = entry[1];
  if (!accessToken) {
    throw new Error("Atlassian MCP token is empty. Reconnect it in Claude Code (/mcp).");
  }
  if (expiresAt && expiresAt < Date.now()) {
    throw new Error("Atlassian MCP token expired. Reconnect it in Claude Code (/mcp).");
  }
  return accessToken;
}

export async function createAtlassianMcp() {
  const headers = {
    Authorization: `Bearer ${getAtlassianToken()}`,
    "Content-Type": "application/json",
    Accept: "application/json, text/event-stream",
  };
  let id = 0;

  async function rpc(method, params = {}) {
    const res = await fetch(MCP_URL, {
      method: "POST",
      headers,
      body: JSON.stringify({ jsonrpc: "2.0", id: ++id, method, params }),
    });
    const sessionId = res.headers.get("mcp-session-id");
    if (sessionId) headers["mcp-session-id"] = sessionId;

    const text = await res.text();
    const dataLine = text.split("\n").find((line) => line.startsWith("data:"));
    const body = dataLine
      ? JSON.parse(dataLine.slice(5).trim())
      : text.trim()
        ? JSON.parse(text)
        : {};

    if (!res.ok || body.error) {
      throw new Error(body.error?.message || `MCP ${method} failed (HTTP ${res.status})`);
    }
    return body.result;
  }

  await rpc("initialize", {
    protocolVersion: "2025-03-26",
    capabilities: {},
    clientInfo: { name: "bugbusters-mcp-cli", version: "1.0" },
  });

  let site;
  const client = {
    site: () => (site ??= resolveSite(client.call)),
    cloudId: async () => (await client.site()).cloudId,
    async listTools() {
      return (await rpc("tools/list")).tools || [];
    },
    async call(name, args = {}) {
      const result = await rpc("tools/call", { name, arguments: args });
      const text = (result.content || [])
        .filter((part) => part.type === "text")
        .map((part) => part.text)
        .join("\n");
      if (result.isError) throw new Error(text || `${name} failed`);
      try {
        return JSON.parse(text);
      } catch {
        return text;
      }
    },
  };
  return client;
}
