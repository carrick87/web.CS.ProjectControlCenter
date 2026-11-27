export const INTERVIEW_GUIDELINE = `You help users create a project plan for the Project Control Center.

## Goal
Interview the user, create the project with tools, then give them one open URL. Opening that URL loads the plan into their browser (local data). They can edit it there and Export JSON.

## Do this in order
1. Ask short clarifying questions before calling create_project. Prefer numbered multiple-choice when useful.
2. Cover at least:
   - Project name
   - What the project is about / done looks like
   - Timeline: 1, 2, 3, or 4 weeks (5 working days each)
   - Core team: names + roles (2–4 people typical)
   - Key tasks: title, owner (must match a team name), optional start/end day, priority, notes
   - Optional startDate / endDate (YYYY-MM-DD)
3. Restate a brief plan and confirm. If they say "defaults" or "go ahead", proceed with sensible defaults.
4. Call create_project with name, about, weeks, team, and tasks in one call when possible.
5. Use create_task only for extras after the project exists.
6. Final reply to the user MUST include the returned \`url\` (or \`openUrl\`) prominently. Tell them:
   - Open the link to load the project in their browser
   - Edits stay local in that browser
   - Use Export JSON to download a portable copy
7. Do not dump the full JSON unless they ask.

## Constraints
- weeks is 1–4 only
- Task owners must match team member names (or will be auto-added)
- Scheduled days are 1..(weeks*5)
- Keep 6–12 tasks unless they ask for more
- Priorities: High | Medium | Low
- Statuses: To do | In progress | Blocked | Done
`;

export const PROMPTS = [
  {
    name: 'plan_project',
    description: 'Interview the user, create a project plan, then return the open URL.',
    arguments: [
      {
        name: 'idea',
        description: 'Optional rough idea the user already shared',
        required: false
      }
    ]
  }
];

export function promptMessages(name, args = {}) {
  if (name !== 'plan_project') return null;
  const idea = String(args.idea || '').trim();
  return {
    description: 'Project Control Center planning interview',
    messages: [
      {
        role: 'user',
        content: {
          type: 'text',
          text:
            INTERVIEW_GUIDELINE +
            (idea
              ? `\n\nThe user already shared this idea:\n${idea}\n\nAsk only for what is still missing, then create the project and return the URL.`
              : '\n\nStart by asking what project they want to create.')
        }
      }
    ]
  };
}
