// Minimal Streamable HTTP client for the Atlassian MCP server.
// Reads Claude Code's cached OAuth token — never prints or persists it.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export const MCP_URL =
  process.env.ATLASSIAN_MCP_URL || "https://mcp.atlassian.com/v2/mcp";
export const CLOUD_ID =
  process.env.ATLASSIAN_CLOUD_ID || "90d975f7-cc23-4fdf-bdfe-2103cc5bc54b";
export const SITE_URL =
  process.env.ATLASSIAN_SITE_URL || "https://patoliya-bug-busters.atlassian.net";

export function getAtlassianToken() {
  if (process.env.ATLASSIAN_MCP_TOKEN) return process.env.ATLASSIAN_MCP_TOKEN;

  const credPath = path.join(os.homedir(), ".claude", ".credentials.json");
  if (!fs.existsSync(credPath)) {
    throw new Error(
      "No Atlassian MCP credentials found. Run Claude Code and connect the atlassian MCP, or set ATLASSIAN_MCP_TOKEN."
    );
  }
  const cred = JSON.parse(fs.readFileSync(credPath, "utf8"));
  const entry = Object.entries(cred.mcpOAuth || {}).find(
    ([key, value]) =>
      key.startsWith("atlassian|") || (value.serverUrl || "").includes("atlassian")
  );
  if (!entry) {
    throw new Error(
      "Atlassian MCP is not authenticated. Reconnect it in Claude Code (/mcp) or set ATLASSIAN_MCP_TOKEN."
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

  return {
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
}
