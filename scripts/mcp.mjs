// Generic compact CLI for the connected Atlassian MCP tools.
// Usage:
//   node scripts/mcp.mjs --list
//   node scripts/mcp.mjs --schema getJiraIssue
//   node scripts/mcp.mjs getJiraIssue '{"issueIdOrKey":"PROJ-123","view":"compact"}'
//   node scripts/mcp.mjs searchConfluence '{"cql":"text ~ \"todo\"","limit":5}'
import { createAtlassianMcp } from "./mcp-client.mjs";

const [cmd, ...rest] = process.argv.slice(2);
const full = rest.includes("--full");
const args = rest.filter((a) => a !== "--full");
const usage = `Usage: node scripts/mcp.mjs --list | --schema <tool> | <tool> [jsonArgs] [--full]`;

if (!cmd || cmd === "--help" || cmd === "-h") {
  console.log(usage);
  process.exit(0);
}

const show = (value) => {
  const text = typeof value === "string" ? value : JSON.stringify(value, null, 2);
  console.log(full ? text : text.slice(0, 6000) + (text.length > 6000 ? "\n... [truncated; use --full]" : ""));
};

try {
  const mcp = await createAtlassianMcp();

  if (cmd === "--list") {
    for (const tool of await mcp.listTools()) console.log(tool.name);
    process.exit(0);
  }
  if (cmd === "--schema") {
    const [name] = args;
    if (!name) throw new Error(usage);
    const tool = (await mcp.listTools()).find((t) => t.name === name);
    if (!tool) throw new Error(`Unknown tool: ${name}`);
    show({ description: tool.description, inputSchema: tool.inputSchema });
    process.exit(0);
  }

  const input = args.join(" ");
  let parsed = input ? JSON.parse(input) : {};
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new Error("Arguments must be a JSON object");
  }
  const tools = await mcp.listTools();
  const tool = tools.find((t) => t.name === cmd);
  if (!tool) throw new Error(`Unknown tool: ${cmd} (run --list)`);
  if (tool.inputSchema?.required?.includes("cloudId") && !parsed.cloudId) {
    parsed = { cloudId: await mcp.cloudId(), ...parsed };
  }
  if (cmd.startsWith("execute") && parsed.inputs && !parsed.inputs.cloudId) {
    parsed = { ...parsed, inputs: { cloudId: await mcp.cloudId(), ...parsed.inputs } };
  }
  show(await mcp.call(cmd, parsed));
} catch (err) {
  console.error(`mcp: ${err.message}`);
  process.exit(1);
}
