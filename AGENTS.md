# AISH website workflow

- Run the `ai-site-harness` Skill before planning or changing this website.
- Treat `.aish/program.json`, task specs, Git commits, externally signed Receipts, and release manifests as the source of truth; task state/evidence are operational caches.
- Do not implement without a task ID, exact base SHA, declared scope, acceptance criteria, and daily allocation.
- Use one task branch, one worktree, and one lease token/generation per writing window. Never share the raw token with another task window.
- Only one active task may change global design, shared layout, dependencies, build, CI, or deployment files.
- Checkpoint coherent work by commit; keep handoffs short and resumable.
- Verification evidence must match the current non-operational source fingerprint. Metadata-only AISH commits stay valid; real source changes make old checks stale.
- Agents may prepare screenshots and reports but may not mint task-verification, integration, reviewer, release, or production Receipts. A terminal prompt is not human authentication.
- Workers do not merge the protected branch, approve visual baselines, or deploy production.
- Integrate serially against current main; build once, promote one artifact, verify the live version, and retain rollback.
- Never commit the access password or plaintext presentation source.
- Do not use browser or visible-UI automation for this project unless the user explicitly lifts the current safety restriction.
