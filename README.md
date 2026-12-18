# ReactionRoleBot

A Root community bot that hands out roles when members react to a legend message.

## How it works

```
leader runs !reactionroles
        |
        v
bot posts legend + pre-seeds emoji reactions
        |
        v
member reacts  -> role assigned
member un-reacts -> role removed
```

Emoji-to-role mappings are configured in the bot's settings, one per line or
separated by semicolons:

`:shortcode: = Role Name`

Example: `:thumbsup: = Announcements`

Both standard emojis (`:thumbsup:`) and custom community emojis (`:adm:`) work;
the bot resolves community emojis by shortcode and handles their ID-based
reaction format automatically.

## Setup for community leaders

1. Install the bot from the community's App Store (requires the Manage Apps
   permission).
2. Assign the bot to the target channel: Community settings -> Apps ->
   ReactionRoleBot -> Channel assignment.
3. Add the emoji-to-role mappings in the bot's settings.
4. Run `!reactionroles` in the channel. Only members whose roles grant
   Manage Roles or Full Control can trigger it; other members are
   ignored.

## Troubleshooting: bot is online but never responds

A silent bot (no reply, no legend, not even an error message) almost
always means a permission Deny is blocking it, not a bug. Root's rule
is that Deny wins over every Allow, and roles can restrict the bot
below the permissions its manifest requests. Check, in order:

1. Channel assignment and Channel Visibility both include the channel
   where you run the command.
2. Every entry covering the bot in the channel's permissions (its own
   entry, each of its roles, Everyone) for a Deny on Send Messages or
   Add Reactions.
3. The bot's roles for community-level denies.

The quick fix is assigning the bot a role with Full Control (such as
Admin), which bypasses every permission setting. The least-privilege
fix is finding and flipping the underlying Deny.

## IMPORTANT: roles that carry permissions

The bot can hand out any **cosmetic** role (name and color only) with no
further setup. But when a reaction role **carries permissions**, Root
compares that role's permissions against the roles assigned to the bot
(plus Everyone). The bot's manifest permissions do not count toward this
comparison.

```
reaction role carries permissions?
   |
   +-- no  -> nothing else needed
   |
   +-- yes -> give the bot a community role with
              at least those permissions,
              or the assignment fails with NoPermissionToAdd
```

Recommendation: keep reaction roles cosmetic. If a reaction role must carry
permissions, assign the bot a role with at least the same permissions, and
no more (least privilege).

## Development

```bash
npm run build   # compile TypeScript to dist/
npm run bot     # run locally via rootsdk devhost (uses DEV_TOKEN from .env)
```

Deploy: `npx rootsdk build package` creates `rootapp-<version>.pkg`, then
`npx rootsdk upload package --file <pkg> --authToken <auth_...>` uploads it
(upload token comes from dev.rootapp.com -> Settings -> Tokens).
