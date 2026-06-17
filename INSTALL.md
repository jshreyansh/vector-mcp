# Vector MCP — Install Guide

## Step 1: Authenticate

```bash
npx vector-mcp auth
```

This opens a browser window. Log in with your Vector account and approve the device.
Your token is saved to `~/.vector/credentials.json` automatically.

## Step 2: Add to Claude Code

```bash
claude mcp add vector -s user -- npx -y vector-mcp
```

Restart Claude Code. All Vector tools will be available in every session.

---

## Other commands

Check connection status:
```bash
npx vector-mcp status
```

Revoke access:
```bash
npx vector-mcp revoke
```

---

## Available Tools

| Tool | Purpose |
|---|---|
| `vector_my_summary` | Personal dashboard — start here every morning |
| `vector_list_projects` | All projects with health |
| `vector_get_project` | Single project detail |
| `vector_create_project` | Create a project |
| `vector_update_project` | Edit project details |
| `vector_add_member` | Invite or remove a member |
| `vector_list_threads` | List threads with filters |
| `vector_get_thread` | Full thread detail |
| `vector_create_thread` | Create a thread |
| `vector_update_thread` | Edit thread details, links, dates |
| `vector_assign_contributor` | Add/remove contributors |
| `vector_search` | Search across everything |
| `vector_my_subtasks` | Your assigned subtasks |
| `vector_create_subtask` | Create a subtask |
| `vector_update_subtask` | Update subtask status/details |
| `vector_report_blocker` | Report a blocker |
| `vector_resolve_blocker` | Resolve a blocker |
| `vector_link_pr` | Link a PR to a thread |
| `vector_post_activity` | Post an update on a thread |
| `vector_get_activity` | Get thread activity log |
| `vector_post_standup` | Post your daily standup |
| `vector_list_blockers` | All blocked threads org-wide |
| `vector_get_deadlines` | Upcoming due dates |
| `vector_team_load` | Team capacity overview |
| `vector_get_team` | All members + roles |
| `vector_ask` | Ask Vector AI a question |
