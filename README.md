# mcp-json-transform

Query, filter, sort, flatten, and merge JSON data structures.

> **Free API** — No API key required.

## Tools

| Tool | Description |
|------|-------------|
| `query` | Query JSON data using dot-path access and array operations. |
| `filter` | Filter array items in JSON by condition. |
| `pick_fields` | Extract specific fields from objects in an array. |
| `sort` | Sort an array in JSON by field. |
| `flatten` | Flatten nested JSON into dot-notation key-value pairs. |
| `merge` | Deep merge two JSON objects. |

## Installation

```bash
git clone https://github.com/PetrefiedThunder/mcp-json-transform.git
cd mcp-json-transform
npm install
npm run build
```

## Usage with Claude Desktop

Add to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "json-transform": {
      "command": "node",
      "args": ["/path/to/mcp-json-transform/dist/index.js"]
    }
  }
}
```

## Usage with npx

```bash
npx mcp-json-transform
```

## License

MIT
