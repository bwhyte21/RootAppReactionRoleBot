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
