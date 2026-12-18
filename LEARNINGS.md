# LEARNINGS.md

## Problems faced during development

A record of the bugs and errors hit while building and deploying
ReactionRoleBot, kept as learning criteria for future Root bot work.

### 1. Dashboard settings arrive as wrapper objects

- Symptom: mappings configured in the dashboard never reached the bot;
  the setting read as empty.
- Cause: the dashboard delivers text settings as `{ value: string }`
  wrapper objects, not plain strings, contradicting the SDK type
  declarations.
- Fix: `readSettingText()` in src/reaction-roles.ts unwraps the
  `value` field before use.
- Lesson: verify runtime payload shapes against the SDK types; types
  can lie about what the server actually sends.

### 2. Devhost event stream is flaky (platform bug)

- Symptom: bot-to-cloud RPCs always worked, but cloud-to-bot events
  (messages, reactions, typing) were dead on most devhost restarts.
  Roughly 1 restart in 5 came up live.
- Findings:
  - Dev tokens expire after about 2 hours; an expired token means a
    permanently deaf stream. Regenerate at dev.rootapp.com ->
    Settings -> Generate new dev token.
  - Even with a fresh token, most restarts come up dead. Suspected
    server-side event-registration race.
  - Respawning the bot child (touch dist/main.js) does not re-roll
    the stream; only a full devhost restart does.
- Workaround: deploy to the Root cloud and test there. Cloud-hosted
  event routing worked on the first try.
- Lesson: when a local dev tool is flaky, move verification to the
  production path instead of fighting the tool.

### 3. Upload failures print a bare result code

- Symptom: `rootsdk upload package` printed `App Push result: 1` with
  no error message; the Versions tab stayed empty.
- Cause: `App Push result: 0` means success; any other value is a
  failure the CLI does not map to a friendly message. Piping the
  output also masks the real exit code.
- Contributing factor: the upload token was stored in .env wrapped in
  single quotes, and the extraction script only stripped double
  quotes, so the literal quote characters were sent as part of the
  token.
- Lesson: capture a command's true exit code before piping its
  output, and normalize .env values by trimming both quote styles.

### 4. Required settings break bot installation

- Symptom: installing the bot in the staging community failed with
  the generic error "Something you entered isn't valid".
- Cause: the manifest declared the `mappings` setting as
  `required: true` with an empty default. The Bot install dialog has
  no settings step (unlike the App flow), so the client submits an
  empty value for a required field and the server rejects it.
- Fix: set `required: false` in root-manifest.json (version 1.0.1).
  The bot already handles an empty mappings setting gracefully.
- Lesson: for bots, settings that the leader configures after
  install must not be required at install time.

### 5. Manifest permissions do not count for role assignment

- Symptom (preempted): a bot with the `manageRoles` manifest
  permission still cannot assign a role that carries permissions.
- Cause: when a role carries permissions, Root compares that role's
  permissions against the roles assigned to the bot plus Everyone.
  Manifest permissions are excluded from the comparison.
- Fix: documented in README.md; keep reaction roles cosmetic, or
  give the bot a community role with at least the permissions the
  reaction roles carry.
- Lesson: platform permission systems often have two layers; read
  the docs for the layer that enforces, not just the layer that
  declares.

### 6. Every upload needs a new version

- Root identifies versions by major.minor.patch; reusing an existing
  version is rejected with "App version already exists". Increment
  `version` in root-manifest.json, rebuild, and upload again.

### 7. Dependency vulnerabilities (open, 2026-12-17)

`npm audit` reports 14 vulnerabilities (1 critical, 4 high, 7 moderate,
2 low). `npm audit fix` resolves none; every fix needs a breaking
major-version upgrade inside the Root SDK's own dependency tree, not
our code. No GitHub remote existed at audit time, so this section
tracks them inline.

| Package | Severity | Installed | Fix | Breaking? |
| ------- | -------- | --------- | --- | --------- |
| tar (via @rootsdk/dev-tools) | critical | 7.5.24 | > 8.0.1 | yes (major) |
| tar (via sqlite3 -> node-gyp) | high | 6.2.1 | > 8.0.1 | yes (major) |
| @tootallnate/once | high | 1.1.2 | >= 2.0.1 | yes (major) |
| glob / minimatch / others | moderate, low | various | various | mostly yes |

All are install/build-time tooling (packaging CLI, node-gyp fetch
cache), not the bot's runtime code, which runs in Root's cloud.
Remediation: wait for the Root SDK to bump its dependencies, then
re-run `npm audit`. Do not run `npm audit fix --force`; it would
major-upgrade packages inside the SDK and likely break the packaging
CLI.

### 8. Silent bot means a permission Deny, not a code bug

- Symptom: bot online, channel assignment and Channel Visibility both
  set, mappings saved, role name correct - yet `!reactionroles`
  produced no response at all, not even an error reply.
- Cause: an entry covering the bot (one of its roles or a channel
  permission overwrite) denied its manifest permissions. Root's model
  is explicit: Deny wins over every Allow, and roles can restrict a
  bot below what its manifest grants. The specific deny was never
  isolated.
- Fix that worked: assign the bot a role with Community Full Control
  (the Admin role). Full Control bypasses Channel Visibility and every
  permission setting, so the bot started responding immediately.
- Lesson: when a bot is silent, trace permissions before touching
  code - check every entry that covers it (its own channel entry,
  each assigned role, Everyone) for a Deny on Send Messages or
  Add Reactions. Admin is the blunt instrument and the quick fix;
  the least-privilege fix is finding and flipping the deny.
