---
read_when: "Enable Studio MCP and connect a client on Windows or macOS"
last_reviewed: 2026-12-06
---

# Setup and connection

**Official source:** https://create.roblox.com/docs/en-us/studio/mcp

## Quick connect

1. In Studio: **Assistant → ⋯ → Manage MCP Servers** (or **Assistant Settings → MCP Servers**).
2. Enable **Enable Studio as MCP server**.
3. Expand **Quick connect** and toggle on your installed client (Antigravity, Claude Code, Claude Desktop, Codex CLI, Cursor, Gemini CLI, or Visual Studio Code).
4. Restart the AI client if tools do not appear.

## Manual JSON configuration (`mcpServers`)

**Windows:**
```json
{
  "mcpServers": {
    "Roblox_Studio": {
      "command": "cmd.exe",
      "args": ["/c", "%LOCALAPPDATA%\\Roblox\\mcp.bat"]
    }
  }
}
```

**macOS:**
```json
{
  "mcpServers": {
    "Roblox_Studio": {
      "command": "/Applications/RobloxStudio.app/Contents/MacOS/StudioMCP"
    }
  }
}
```

Raw CLI equivalents: `cmd.exe /c %LOCALAPPDATA%\Roblox\mcp.bat` (Windows) and `/Applications/RobloxStudio.app/Contents/MacOS/StudioMCP` (macOS). Adjust if Studio is installed in a non-default location.

On macOS, launching Studio itself with `RobloxStudio --background` keeps it from stealing focus ([Studio CLI](https://create.roblox.com/docs/en-us/studio/cli#launch-in-the-background)); this flag applies to Studio, not the `StudioMCP` bridge.

## Verify connection

Check for the green connected indicator in Studio's **Manage MCP Servers** panel, then ask the agent to call `list_roblox_studios` and inspect `game.Workspace`.
