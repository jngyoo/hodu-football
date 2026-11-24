# Product releases, preview builds and saved-data schemas

## Three separate identities

- **Product release:** a reviewed milestone. `dist/release.mjs` is the single source. The current candidate has no new product release number; its channel is `development` and milestone is the first team game. Do not increment an integer for each edit.
- **Preview build:** the source commit. `scripts/write-build-info.mjs` records a validated `VERCEL_GIT_COMMIT_SHA` after tests pass. The information menu shows the short commit when available and `local` otherwise. Never export the environment or credentials.
- **Handoff schema:** `STORY_SCHEMA` in `story-flow.mjs`. New handoffs use `schemaVersion: 1`; this is unrelated to product releases. Version-18 links and the old session-storage key remain readable, and normalize to the new schema. Unknown schemas are rejected.

Historical v18–v25 references remain valid descriptions of past candidates. The owner requested promotion of this development build to the existing production address; this does not declare an Alpha milestone validated. The old `juke-1` experiment record identity and historical diagnostic storage keys are not product-release labels.

## Release cadence

Use commits and PR descriptions for development iterations. When the first-team milestone passes functional checks, rendered desktop/mobile review and the agreed beginner playtest gate, publish a named release such as `Alpha 0.1 — First Team Game`, with a Git tag and release notes. This name is a proposed next release, not an already validated result.

Use `0.1.1` for a reviewed corrective release within that scope and `0.2.0` for a newly validated playable milestone. Describe user-visible changes and outstanding limits in release notes. Every release must point to an exact commit. The preview's seven chapter numbers and three-card counts always describe the player's journey, never software versions.

The current owner-authorized promotion merges PR #9 into production/main. Vercel Authentication is unchanged. Browser and beginner validation remain open work even after deployment.
