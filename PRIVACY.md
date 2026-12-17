# ReactionRoleBot Privacy Policy

This policy describes what data ReactionRoleBot ("the bot") stores and why.
The bot runs on Root's platform inside communities that install it.

## What the bot stores

When a community leader runs `!reactionroles`, the bot posts a legend
message and stores, in the bot's Root app data store:

- The ID of the legend message it posted
- The ID of the channel it was posted in
- The emoji-to-role pairs for that message (emoji shortcode and role ID)

The bot also reads its own settings (the emoji-to-role mapping text) from
Root's settings system. That text is entered by the community leader.

## What the bot does not store

The bot does not store message content, member profiles, reaction history,
or any other personal data. When a member reacts, Root sends the bot an
event containing the member's user ID; the bot passes that ID to Root's
role assignment API to add or remove the member's role, and does not keep
a copy.

## Who else receives the data

Nobody. The bot makes no requests to any service other than Root's own
APIs. There is no analytics, advertising, or third-party sharing.

## How long data is kept

The stored legend message records are kept while the bot is installed in
the community, so the bot can keep recognizing reactions on those
messages. They do not contain personal data.

## Requesting deletion

To request deletion of the bot's stored data, open an issue in this
repository. Uninstalling the bot from a community also removes the bot's
access to that community's data.

## Changes to this policy

If this policy changes, the update will be published in this repository.
