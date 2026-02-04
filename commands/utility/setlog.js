import { Command } from "#structures/classes/Command";
import {
  EmbedBuilder,
  PermissionFlagsBits,
  ChannelType,
  ActionRowBuilder,
  StringSelectMenuBuilder,
} from "discord.js";
import { db } from "#database/DatabaseManager";
import emoji from "#config/emoji";

const LOG_EVENTS = {
  message_delete: { label: "Message Deletes", description: "Log deleted messages" },
  message_edit: { label: "Message Edits", description: "Log edited messages" },
  bulk_delete: { label: "Bulk Deletes", description: "Log bulk message deletions" },
  member_join: { label: "Member Joins", description: "Log when members join" },
  member_leave: { label: "Member Leaves", description: "Log when members leave" },
  member_ban: { label: "Member Bans", description: "Log member bans" },
  member_unban: { label: "Member Unbans", description: "Log member unbans" },
  timeout: { label: "Timeouts", description: "Log member timeouts" },
  nickname_changes: { label: "Nickname Changes", description: "Log nickname changes" },
  member_role_update: { label: "Role Updates", description: "Log role assignments" },
  voice_events: { label: "Voice Events", description: "Log voice channel activity" },
  channel_changes: { label: "Channel Changes", description: "Log channel modifications" },
  role_changes: { label: "Role Changes", description: "Log role modifications" },
  server_update: { label: "Server Updates", description: "Log server setting changes" },
  invite_create: { label: "Invite Created", description: "Log invite creation" },
  invite_delete: { label: "Invite Deleted", description: "Log invite deletion" },
  boost: { label: "Server Boosts", description: "Log server boosts" },
};

class SetLogCommand extends Command {
  constructor() {
    super({
      name: "setlog",
      description: "Configure server logging channels",
      usage: "setlog <event> <#channel | off>",
      aliases: ["logging", "log", "logs", "setlogs"],
      category: "utility",
      examples: [
        "setlog message_delete #logs",
        "setlog member_join #welcome-logs",
        "setlog voice_events off",
        "setlog list",
      ],
      cooldown: 5,
      userPermissions: [PermissionFlagsBits.ManageGuild],
      enabledSlash: true,
      slashData: {
        name: "setlog",
        description: "Configure server logging channels",
        options: [
          {
            name: "event",
            description: "The event to configure logging for",
            type: 3,
            required: true,
            choices: Object.entries(LOG_EVENTS).map(([value, { label }]) => ({ name: label, value })),
          },
          {
            name: "channel",
            description: "The channel to log to (leave empty to disable)",
            type: 7,
            required: false,
            channel_types: [ChannelType.GuildText],
          },
        ],
      },
    });
  }

  async execute({ client, message, args, prefix }) {
    const guildId = message.guild.id;

    // No args - show help
    if (!args[0]) {
      return this.showHelp(message, prefix);
    }

    // List current settings
    if (args[0].toLowerCase() === "list") {
      return this.showCurrentSettings(message, client, guildId);
    }

    const eventType = args[0].toLowerCase();
    
    // Validate event type
    if (!LOG_EVENTS[eventType]) {
      const validEvents = Object.keys(LOG_EVENTS).join(", ");
      const embed = new EmbedBuilder()
        .setColor(0x000000)
        .setTitle(`${emoji.get("cross")} Invalid Event`)
        .setDescription(`**Valid events:**\n\`${validEvents}\`\n\nUse \`${prefix}setlog list\` to see current settings.`);
      return message.reply({ embeds: [embed] });
    }

    // Get channel or disable
    let channelId = null;
    if (args[1] && args[1].toLowerCase() !== "off" && args[1].toLowerCase() !== "disable") {
      const channel = message.mentions.channels.first() ||
        message.guild.channels.cache.get(args[1]) ||
        message.guild.channels.cache.find(c => c.name === args[1]);

      if (!channel) {
        const embed = new EmbedBuilder()
          .setColor(0x000000)
          .setTitle(`${emoji.get("cross")} Channel Not Found`)
          .setDescription(`Could not find that channel.\n\n**Usage:** \`${prefix}setlog ${eventType} #channel\``);
        return message.reply({ embeds: [embed] });
      }

      if (channel.type !== ChannelType.GuildText) {
        const embed = new EmbedBuilder()
          .setColor(0x000000)
          .setTitle(`${emoji.get("cross")} Invalid Channel`)
          .setDescription("Please select a text channel for logging.");
        return message.reply({ embeds: [embed] });
      }

      channelId = channel.id;
    }

    // Save to database
    try {
      const settings = client.db.guild.getSettingsByType(guildId, "logging") || {};
      settings[`log_${eventType}`] = channelId !== null;
      settings[`${eventType}_channel_id`] = channelId;
      client.db.guild.saveSettingsByType(guildId, "logging", settings);

      const embed = new EmbedBuilder()
        .setColor(0x000000)
        .setTitle(`${emoji.get("check")} Logging Updated`)
        .setDescription(
          channelId
            ? `**${LOG_EVENTS[eventType].label}** will now be logged to <#${channelId}>`
            : `**${LOG_EVENTS[eventType].label}** logging has been disabled.`
        );
      return message.reply({ embeds: [embed] });
    } catch (error) {
      console.error("Error saving logging settings:", error);
      const embed = new EmbedBuilder()
        .setColor(0x000000)
        .setTitle(`${emoji.get("cross")} Error`)
        .setDescription("Failed to save logging settings. Please try again.");
      return message.reply({ embeds: [embed] });
    }
  }

  async executeSlash({ client, interaction }) {
    const guildId = interaction.guild.id;
    const eventType = interaction.options.getString("event");
    const channel = interaction.options.getChannel("channel");

    try {
      const settings = client.db.guild.getSettingsByType(guildId, "logging") || {};
      settings[`log_${eventType}`] = channel !== null;
      settings[`${eventType}_channel_id`] = channel?.id || null;
      client.db.guild.saveSettingsByType(guildId, "logging", settings);

      const embed = new EmbedBuilder()
        .setColor(0x000000)
        .setTitle(`${emoji.get("check")} Logging Updated`)
        .setDescription(
          channel
            ? `**${LOG_EVENTS[eventType].label}** will now be logged to ${channel}`
            : `**${LOG_EVENTS[eventType].label}** logging has been disabled.`
        );
      return interaction.reply({ embeds: [embed] });
    } catch (error) {
      console.error("Error saving logging settings:", error);
      const embed = new EmbedBuilder()
        .setColor(0x000000)
        .setTitle(`${emoji.get("cross")} Error`)
        .setDescription("Failed to save logging settings. Please try again.");
      return interaction.reply({ embeds: [embed], ephemeral: true });
    }
  }

  showHelp(message, prefix) {
    let eventList = "";
    for (const [key, { label, description }] of Object.entries(LOG_EVENTS)) {
      eventList += `\`${key}\` - ${description}\n`;
    }

    const embed = new EmbedBuilder()
      .setColor(0x000000)
      .setTitle(`${emoji.get("info")} Logging Configuration`)
      .setDescription(
        `Configure which events are logged and where.\n\n` +
        `**Usage:**\n` +
        `\`${prefix}setlog <event> <#channel>\` - Set log channel\n` +
        `\`${prefix}setlog <event> off\` - Disable logging\n` +
        `\`${prefix}setlog list\` - View current settings\n\n` +
        `**Available Events:**\n${eventList}`
      );
    return message.reply({ embeds: [embed] });
  }

  async showCurrentSettings(message, client, guildId) {
    const settings = client.db.guild.getSettingsByType(guildId, "logging") || {};

    let description = "";
    for (const [key, { label }] of Object.entries(LOG_EVENTS)) {
      const enabled = settings[`log_${key}`];
      const channelId = settings[`${key}_channel_id`];
      const status = enabled && channelId
        ? `${emoji.get("check")} <#${channelId}>`
        : `${emoji.get("cross")} Disabled`;
      description += `**${label}:** ${status}\n`;
    }

    const embed = new EmbedBuilder()
      .setColor(0x000000)
      .setTitle(`${emoji.get("info")} Current Logging Settings`)
      .setDescription(description || "No logging configured.")
      .setFooter({ text: `Use /setlog or prefix command to configure` });
    return message.reply({ embeds: [embed] });
  }
}

export default new SetLogCommand();
