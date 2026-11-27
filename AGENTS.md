# Agent guide · Project Control Center (v2.0.0)

Use this when helping a user create a project plan via the agent API or MCP.

## Outcome

After you finish, the user gets **one URL**. Opening it loads the project into **their browser’s local storage**. They can edit it there and use **Export JSON**.

Example: `https://s-project-planner.vercel.app/?project=proj_…`

## Workflow

1. **Interview first** — do not call `create_project` until you have enough detail (or the user says “defaults” / “go ahead”).
2. **Ask about:**
   - Project name
   - What it is about / what done looks like
   - Timeline: **1 / 2 / 3 / 4 weeks** (5 working days each)
   - Team: names + roles (usually 2–4)
   - Tasks: title, owner (match a team name), optional start/end day, priority, notes
   - Optional calendar start/end dates (`YYYY-MM-DD`)
3. **Confirm** a short summary, then create.
4. Prefer **one** `create_project` call with `team` + `tasks` included.
5. Reply with the returned **`url`** as the main deliverable. Tell them to open it, then Export JSON if they want a file.

## Tools

| Tool / route | Use |
| --- | --- |
| MCP `plan_project` prompt | Starts the interview script |
| MCP `create_project` / `POST /api/projects` | Create plan → returns `url` |
| MCP `create_task` / `POST /api/projects/:id/tasks` | Add a task later → same `url` |
| `GET /api/share/:id` | Public load used by the open URL (no auth) |

## Rules

- Weeks only 1–4; scheduled days are `1` … `weeks * 5`
- Priorities: `High` \| `Medium` \| `Low`
- Statuses: `To do` \| `In progress` \| `Blocked` \| `Done`
- Keep ~6–12 tasks unless asked for more
- Do not dump full JSON unless the user asks
- Auth for create/list: `Authorization: Bearer <AGENT_API_KEY>`
