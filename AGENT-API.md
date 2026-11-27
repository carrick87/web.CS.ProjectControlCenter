# Agent API · Project Control Center (v2.0.0)

Agents interview the user, create a project, then return an **open URL**. Opening that URL loads the plan into the user’s browser (local storage). They can edit it and **Export JSON**.

Full interview script: [AGENTS.md](./AGENTS.md)

## Outcome

```text
https://s-project-planner.vercel.app/?project=<id>
```

Create responses include `url` / `openUrl`. Always give that link to the user.

## Auth (create / list)

```http
Authorization: Bearer <AGENT_API_KEY>
```

Share open (`GET /api/share/:id`) needs **no** auth — that is what the open URL uses.

## Workflow

1. Ask clarifying questions (name, about, weeks, team, tasks).
2. `POST /api/projects` or MCP `create_project`.
3. Reply with the returned `url`.
4. User opens the link → project saved locally in their browser.
5. User clicks **Export JSON** when they want a file.

## REST

### Create project → returns `url`

```http
POST /api/projects
Content-Type: application/json

{
  "name": "Warehouse rollout",
  "about": "Ship receiving and pick flow in 2 weeks",
  "weeks": 2,
  "team": [{ "name": "Alex", "role": "Lead" }],
  "tasks": [{ "title": "Kick-off", "owner": "Alex", "start": 1, "end": 1, "priority": "High" }]
}
```

Response includes `url`, for example:

`https://s-project-planner.vercel.app/?project=proj_…`

### Create task

`POST /api/projects/:id/tasks` — also returns the same project `url`.

### Public share (used by the open URL)

`GET /api/share/:id` — no auth.

## MCP

Endpoint: `https://s-project-planner.vercel.app/api/mcp`

- Prompt: `plan_project` (interview script)
- Tools: `create_project`, `create_task`, `list_projects`, `get_project`
- `initialize` includes the interview instructions
- Create tools return `url`

### Cursor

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

## Env

| Variable | Purpose |
| --- | --- |
| `AGENT_API_KEY` | Bearer token for agents |
| `BLOB_STORE_ID` | Private Blob store |
| `PUBLIC_APP_URL` | Optional canonical site URL for `url` fields |
