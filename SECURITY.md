# Security Policy

## Reporting a vulnerability

Use GitHub's private vulnerability reporting: open the repository's
**Security** tab and select **Report a vulnerability**. Reports stay
private and are visible only to the maintainer.

Do not open public issues for suspected vulnerabilities.

Response target: 72 hours. Fix timing depends on severity.

## Supported versions

The latest release only (1.0.x).

## Scope

In scope:

- Bot source (`src/`)
- `root-manifest.json`
- Build configuration

Out of scope:

- The Root platform itself
- `@rootsdk/*` SDK dependencies (tracked in the `dependencies`-labeled
  issues; they update only when Root ships new SDK releases)
- Community misconfiguration, such as over-privileged roles assigned to
  the bot or reaction roles that carry permissions the bot should not
  hand out

## Security scan record

- **Dependency audit** (npm audit): December 17, 2026 - 14 findings
  (1 critical, 4 high, 7 moderate, 2 low), all transitive dependencies
  of the Root SDK packages or requiring breaking upgrades. Tracked in
  the `dependencies`-labeled issue. Non-breaking remediation applied;
  none of the findings were resolvable from this repository.
- **Manual review** (OWASP-oriented): December 17, 2026 - no injection
  vectors, no dynamic code execution, no secrets in source, settings
  input validated at the boundary, errors logged server-side only. The
  `!reactionroles` setup command is restricted to members whose roles
  grant Manage Roles or Full Control; unauthorized use is ignored.
- **Secrets audit**: December 17, 2026 - `.env`, devhost databases,
  build output, and package artifacts are gitignored and untracked.
