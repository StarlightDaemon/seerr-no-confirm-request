# RAIDEN Instance session startup

Prompt ID `raiden.instance.session-startup.v1`

Read the workspace and repository AGENTS.md files, the workspace claims, and the repository's current state and open loops. Check the intended checkout with `git rev-parse --show-toplevel`, `git worktree list`, and `git status --short --branch`. Inspect the local commits and identify unpushed work against the configured upstream when one exists.

Report the branch, uncommitted changes, and any outstanding commits relevant to the task. Follow Standing delegation v1 in the repository AGENTS.md for pushes, pull requests, merges, and publication gates.

On construct-linux, use the configured `publish` remote for authorized agent-branch pushes. Keep authentication in the configured Git transport or GitHub client. If authentication fails, report the operation and ask the operator to restore access in their local client. Keep credentials out of chat, command arguments, logs, and project records.
