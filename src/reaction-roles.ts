import {
  rootServer,
  ChannelGuid,
  CommunityRoleGuid,
  CommunityRoleListItem,
  MessageGuid,
  UserGuid,
  RootApiException,
  ChannelMessageCreatedEvent,
  ChannelMessageReactionCreatedEvent,
  ChannelMessageReactionDeletedEvent,
  ChannelMessageEvent,
  MessageType,
} from "@rootsdk/server-bot";

interface ResolvedMapping {
  shortcode: string;
  legendEmoji: string;
  roleId: CommunityRoleGuid;
  roleName: string;
}

interface TrackedMessage {
  channelId: ChannelGuid;
  roles: Record<string, CommunityRoleGuid>;
}

const SETUP_COMMAND = "!reactionroles";
const MESSAGE_KEY_PREFIX = "reaction-role-message:";

export function initializeReactionRoles(): void {
  rootServer.community.channelMessages.on(
    ChannelMessageEvent.ChannelMessageCreated,
    onMessage,
  );
  rootServer.community.channelMessages.on(
    ChannelMessageEvent.ChannelMessageReactionCreated,
    onReactionAdded,
  );
  rootServer.community.channelMessages.on(
    ChannelMessageEvent.ChannelMessageReactionDeleted,
    onReactionRemoved,
  );
}

async function onMessage(evt: ChannelMessageCreatedEvent): Promise<void> {
  if (evt.messageType === MessageType.System) return;
  if (!evt.messageContent?.startsWith(SETUP_COMMAND)) return;
  if (!(await canManageRoles(evt.userId))) return;
  await postSetupMessage(evt.channelId);
}

// Only members who could already assign roles by hand may post the
// setup legend; anyone else is silently ignored. Fails closed.
async function canManageRoles(userId: UserGuid): Promise<boolean> {
  try {
    const member = await rootServer.community.communityMembers.get({ userId });
    const roles = await rootServer.community.communityRoles.list();
    return roles.some(
      (role) =>
        member.communityRoleIds.includes(role.id) &&
        (role.communityPermission.communityManageRoles ||
          role.communityPermission.communityFullControl),
    );
  } catch (xcpt: unknown) {
    logException("authorize setup command", xcpt);
    return false;
  }
}

async function postSetupMessage(channelId: ChannelGuid): Promise<void> {
  const mappings = readSettingMappings();
  if (mappings.length === 0) {
    await reply(
      channelId,
      "No mappings configured. Add lines like ':thumbsup: = Role Name' to the bot's settings, then run !reactionroles again.",
    );
    return;
  }

  const roles: CommunityRoleListItem[] =
    await rootServer.community.communityRoles.list();
  const emojis = await rootServer.community.communityEmojis.list();
  const resolved: ResolvedMapping[] = [];
  const unknown: string[] = [];
  for (const mapping of mappings) {
    const role = roles.find(
      (r) => r.name.toLowerCase() === mapping.roleName.toLowerCase(),
    );
    if (!role) {
      unknown.push(mapping.roleName);
      continue;
    }

    // Community emojis need their ID in reaction shortcodes and legend
    // links; standard emojis use the bare two-colon shortcode.
    const bare = mapping.shortcode.replace(/^:+|:+$/g, "");
    const emoji = emojis.find(
      (e) => e.shortcode.replace(/^:+|:+$/g, "") === bare,
    );
    const shortcode = emoji ? `:${bare}:${emoji.id}:` : mapping.shortcode;
    const legendEmoji = emoji
      ? `[:${bare}:](root://emoji/${bare}/${emoji.id})`
      : `[${mapping.shortcode}](root://emoji/${mapping.shortcode})`;
    resolved.push({
      shortcode,
      legendEmoji,
      roleId: role.id,
      roleName: role.name,
    });
  }

  if (resolved.length === 0) {
    await reply(
      channelId,
      `No configured roles matched. Role names not found: ${unknown.join(", ")}`,
    );
    return;
  }

  const legend: string =
    "Tap a reaction to grab a role:\n" +
    resolved.map((m) => `${m.legendEmoji} -> ${m.roleName}`).join("\n");
  const message = await rootServer.community.channelMessages.create({
    channelId,
    content: legend,
  });

  for (const m of resolved) {
    try {
      await rootServer.community.channelMessages.reactionCreate({
        channelId,
        messageId: message.id,
        shortcode: m.shortcode,
      });
    } catch (xcpt: unknown) {
      logException(`pre-seed reaction ${m.shortcode}`, xcpt);
    }
  }

  const tracked: TrackedMessage = {
    channelId,
    roles: Object.fromEntries(resolved.map((m) => [m.shortcode, m.roleId])),
  };
  await rootServer.dataStore.appData.set({
    key: MESSAGE_KEY_PREFIX + message.id,
    value: tracked,
  });

  if (unknown.length > 0) {
    await reply(
      channelId,
      `Setup posted, but these role names were not found: ${unknown.join(", ")}`,
    );
  }
}

async function onReactionAdded(
  evt: ChannelMessageReactionCreatedEvent,
): Promise<void> {
  // The bot authors every tracked message, so a reaction from the message
  // author is the bot pre-seeding its own reactions - not a member action.
  if (evt.userId === evt.messageUserId) return;

  const tracked = await getTrackedMessage(evt.messageId);
  const roleId = tracked?.roles[evt.shortcode];
  if (!roleId) return;

  try {
    await rootServer.community.communityMemberRoles.add({
      communityRoleId: roleId,
      userIds: [evt.userId],
    });
  } catch (xcpt: unknown) {
    logException(`assign role for ${evt.shortcode}`, xcpt);
  }
}

async function onReactionRemoved(
  evt: ChannelMessageReactionDeletedEvent,
): Promise<void> {
  if (evt.userId === evt.messageUserId) return;

  const tracked = await getTrackedMessage(evt.messageId);
  const roleId = tracked?.roles[evt.shortcode];
  if (!roleId) return;

  try {
    await rootServer.community.communityMemberRoles.remove({
      communityRoleId: roleId,
      userIds: [evt.userId],
    });
  } catch (xcpt: unknown) {
    logException(`remove role for ${evt.shortcode}`, xcpt);
  }
}

async function getTrackedMessage(
  messageId: MessageGuid,
): Promise<TrackedMessage | undefined> {
  return rootServer.dataStore.appData.get<TrackedMessage>(
    MESSAGE_KEY_PREFIX + messageId,
  );
}

function readSettingText(
  itemKey: string,
  fallback: string,
): string {
  // The dashboard delivers text settings as { value: string } wrapper
  // objects, not plain strings, despite the SDK type declaration.
  const setting: unknown = rootServer.globalSettings?.reactionRoles?.[itemKey];
  const raw: unknown =
    typeof setting === "object" &&
    setting !== null &&
    typeof (setting as { value?: unknown }).value === "string"
      ? (setting as { value: string }).value
      : setting;
  if (typeof raw !== "string" || raw.trim().length === 0) return fallback;
  return raw;
}

function readSettingMappings(): { shortcode: string; roleName: string }[] {
  const raw = readSettingText("mappings", "");

  const mappings: { shortcode: string; roleName: string }[] = [];
  for (const line of raw.split(/[\n;]/)) {
    const separator = line.indexOf("=");
    if (separator === -1) continue;
    const shortcode = line.slice(0, separator).trim();
    const roleName = line.slice(separator + 1).trim();
    if (!shortcode.startsWith(":") || !shortcode.endsWith(":")) continue;
    if (shortcode.length < 3 || roleName.length === 0) continue;
    mappings.push({ shortcode, roleName });
  }
  return mappings;
}

async function reply(channelId: ChannelGuid, content: string): Promise<void> {
  try {
    await rootServer.community.channelMessages.create({ channelId, content });
  } catch (xcpt: unknown) {
    logException("send message", xcpt);
  }
}

function logException(context: string, xcpt: unknown): void {
  if (xcpt instanceof RootApiException) {
    console.error(`${context}: RootApiException ${xcpt.errorCode}`);
  } else if (xcpt instanceof Error) {
    console.error(`${context}: ${xcpt.message}`);
  } else {
    console.error(`${context}: unknown error`, xcpt);
  }
}
