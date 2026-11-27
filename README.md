# S Project Planner · v2.0.0

A browser project dashboard with a timeline, team, and tasks. From v2.0.0, Cursor / Claude Code / Codex can create a plan through an API or MCP, then hand you a URL that loads into local browser storage. Export JSON anytime.

**Live app (API + share links):** [https://s-project-planner.vercel.app](https://s-project-planner.vercel.app)  
**GitHub Pages (UI only):** [https://carrick87.github.io/web.CS.ProjectControlCenter/](https://carrick87.github.io/web.CS.ProjectControlCenter/)

Use the Vercel URL when opening agent-created `/?project=…` links.

## How to use the dashboard

1. Open the live app.
2. **Start a blank project**, **Create with AI**, or **Import JSON**.
3. Set up the project (title, timeline 1–4 weeks, dates, team).
4. Add or drag tasks on the timeline.
5. **Export JSON** to download a portable copy. **Import JSON** to load one again.

Projects are saved in that browser only after you open or create them. They are not synced across devices unless you export/import (or open a shared agent link again).

Sample file: `sales-order-middleware-phase1.json`.

## How to use with an AI agent

Agents should follow [AGENTS.md](./AGENTS.md). API details: [AGENT-API.md](./AGENT-API.md).

### What you get

1. You describe the project in chat (or the agent asks you).
2. The agent creates the plan on the server.
3. The agent gives you an open URL, for example:

   `https://s-project-planner.vercel.app/?project=proj_…`

4. You open the link → the plan loads into **this browser**.
5. You edit locally, then **Export JSON** if you want a file.

### Connect Cursor

Add to `.cursor/mcp.json` (use your `AGENT_API_KEY` from the Vercel project / local `.env.local`):

```json
{
  "mcpServers": {
    "project-control-center": {
      "url": "https://s-project-planner.vercel.app/api/mcp",
      "headers": {
        "Authorization": "Bearer YOUR_AGENT_API_KEY"
      }
    }
  }
}
```

Then ask something like: “Create a 2-week project plan for …”  
The agent should interview you, call `create_project`, and return the **url**.

### Connect Claude Code

```bash
claude mcp add --transport http project-control-center https://s-project-planner.vercel.app/api/mcp \
  --header "Authorization: Bearer YOUR_AGENT_API_KEY"
```

### REST (any agent)

```bash
curl -s https://s-project-planner.vercel.app/api/projects \
  -H "Authorization: Bearer $AGENT_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"name":"Demo","about":"Example","weeks":1,"team":[{"name":"Alex","role":"Lead"}],"tasks":[{"title":"Kick-off","owner":"Alex","start":1,"end":1,"priority":"High"}]}'
```

The JSON response includes `url`. Open that link in a browser.

## Version History

### v2.0.0 (Current)

- Agent REST + MCP API to create projects and tasks
- Interview guideline for agents (`AGENTS.md`, MCP `plan_project` prompt)
- Create responses return an open URL (`/?project=…`)
- Opening the URL loads the plan into local browser storage
- Public share endpoint for those links; Export JSON still downloads a portable copy

### v1.9

- Tasks show early, on time, due, or late based on finish day and project dates

### v1.8

- Create with AI uses a server route; Gemini key stays on the server

### v1.7

- Create a project with AI from name, details, and timeline

### v1.6

- Choose a 1 to 4 week timeline (5 working days each)

### v1.5

- Copyright footer and full release history dialog

### v1.4

- Reset clears the project saved in this browser

### v1.3

- New visits start blank; Import / Export JSON

### v1.2

- Project setup, today on the timeline, PDF export

### v1.1

- Core team editing and draggable timeline bars

### v1.0

- Local project plan with JSON import and export
