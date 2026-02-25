#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const server = new McpServer({ name: "mcp-json-transform", version: "1.0.0" });

server.tool("query", "Query JSON data using dot-path access and array operations.", {
  json: z.string().describe("JSON string to query"),
  path: z.string().describe("Dot-separated path (e.g. 'data.items[0].name', 'users.*.email')"),
}, async ({ json, path }) => {
  const data = JSON.parse(json);
  const result = resolvePath(data, path);
  return { content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }] };
});

server.tool("filter", "Filter array items in JSON by condition.", {
  json: z.string(), path: z.string().describe("Path to array"),
  field: z.string(), operator: z.enum(["eq", "neq", "gt", "lt", "gte", "lte", "contains", "startsWith"]),
  value: z.string(),
}, async ({ json, path, field, operator, value }) => {
  const data = JSON.parse(json);
  const arr = resolvePath(data, path);
  if (!Array.isArray(arr)) throw new Error("Path does not resolve to an array");
  const filtered = arr.filter((item: any) => {
    const v = item[field];
    const numV = Number(v), numVal = Number(value);
    switch (operator) {
      case "eq": return String(v) === value;
      case "neq": return String(v) !== value;
      case "gt": return numV > numVal;
      case "lt": return numV < numVal;
      case "gte": return numV >= numVal;
      case "lte": return numV <= numVal;
      case "contains": return String(v).toLowerCase().includes(value.toLowerCase());
      case "startsWith": return String(v).toLowerCase().startsWith(value.toLowerCase());
    }
  });
  return { content: [{ type: "text" as const, text: JSON.stringify({ count: filtered.length, results: filtered }, null, 2) }] };
});

server.tool("pick_fields", "Extract specific fields from objects in an array.", {
  json: z.string(), path: z.string().describe("Path to array"),
  fields: z.array(z.string()).describe("Fields to extract"),
}, async ({ json, path, fields }) => {
  const data = JSON.parse(json);
  const arr = resolvePath(data, path);
  if (!Array.isArray(arr)) throw new Error("Path does not resolve to an array");
  const picked = arr.map((item: any) => Object.fromEntries(fields.map((f) => [f, item[f]])));
  return { content: [{ type: "text" as const, text: JSON.stringify(picked, null, 2) }] };
});

server.tool("sort", "Sort an array in JSON by field.", {
  json: z.string(), path: z.string(),
  field: z.string(), order: z.enum(["asc", "desc"]).default("asc"),
}, async ({ json, path, field, order }) => {
  const data = JSON.parse(json);
  const arr = [...resolvePath(data, path)];
  arr.sort((a: any, b: any) => {
    const va = a[field], vb = b[field];
    const cmp = typeof va === "number" ? va - vb : String(va).localeCompare(String(vb));
    return order === "desc" ? -cmp : cmp;
  });
  return { content: [{ type: "text" as const, text: JSON.stringify(arr, null, 2) }] };
});

server.tool("flatten", "Flatten nested JSON into dot-notation key-value pairs.", {
  json: z.string(),
}, async ({ json }) => {
  const data = JSON.parse(json);
  const flat: Record<string, any> = {};
  function walk(obj: any, prefix = "") {
    for (const [k, v] of Object.entries(obj)) {
      const key = prefix ? `${prefix}.${k}` : k;
      if (v && typeof v === "object" && !Array.isArray(v)) walk(v, key);
      else flat[key] = v;
    }
  }
  walk(data);
  return { content: [{ type: "text" as const, text: JSON.stringify(flat, null, 2) }] };
});

server.tool("merge", "Deep merge two JSON objects.", {
  base: z.string(), overlay: z.string(),
}, async ({ base, overlay }) => {
  const a = JSON.parse(base), b = JSON.parse(overlay);
  function merge(target: any, source: any): any {
    for (const key of Object.keys(source)) {
      if (source[key] && typeof source[key] === "object" && !Array.isArray(source[key]) && target[key]) {
        target[key] = merge({ ...target[key] }, source[key]);
      } else { target[key] = source[key]; }
    }
    return target;
  }
  return { content: [{ type: "text" as const, text: JSON.stringify(merge({ ...a }, b), null, 2) }] };
});

function resolvePath(data: any, path: string): any {
  const parts = path.split(".");
  let current = data;
  for (const part of parts) {
    if (current == null) return undefined;
    const arrMatch = part.match(/^(.+)\[(\d+)\]$/);
    if (arrMatch) { current = current[arrMatch[1]]?.[parseInt(arrMatch[2])]; }
    else if (part === "*" && Array.isArray(current)) { /* keep as array */ }
    else if (part === "*") { current = Object.values(current); }
    else { current = current[part]; }
  }
  return current;
}

async function main() { const t = new StdioServerTransport(); await server.connect(t); }
main().catch((e) => { console.error("Fatal:", e); process.exit(1); });
