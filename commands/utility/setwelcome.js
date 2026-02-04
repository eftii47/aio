import { Command } from "#structures/classes/Command";
import {
  EmbedBuilder,
  PermissionFlagsBits,
  ChannelType,
} from "discord.js";
import { db } from "#database/DatabaseManager";
import emoji from "#config/emoji";

class SetWelcomeCommand extends Command {
  constructor() {
    super({
      name: "setwelcome",
      description: "Configure welcome and goodbye messages",
      usage: "setwelcome <join|leave|channel|toggle> [value]",
      aliases: ["welcome", "welcomeset", "setgreet", "greet"],
      category: "utility",
      examples: [
        "setwelcome channel #welcome",
        "setwelcome join Welcome {user} to {server}!",
        "setwelcome leave Goodbye {user}!",
        "setwelcome toggle on",
        "setwelcome view",
      ],
      cooldown: 5,
      userPermissions: [PermissionFlagsBits.ManageGuild],
      enabledSlash: true,
      slashData: {
        name: "setwelcome",
        description: "Configure welcome and goodbye messages",
        options: [
          {
            name: "channel",
            description: "Set the welcome/goodbye channel",
            type: 1,
            options: [
              {
                name: "channel",
                description: "The channel for welcome/goodbye messages",
                type: 7,
                required: true,
                channel_types: [ChannelType.GuildText],
              },
            ],
          },
          {
            name: "join",
            description: "Set the welcome message",
            type: 1,
            options: [
              {
                name: "message",
                description: "The welcome message ({user}, {server}, {membercount} variables)",
                type: 3,
                required: true,
              },
            ],
          },
          {
            name: "leave",
            description: "Set the goodbye message",
            type: 1,
            options: [
              {
                name: "message",
                description: "The goodbye message ({user}, {server}, {membercount} variables)",
                type: 3,
                required: true,
              },
            ],
          },
          {
            name: "toggle",
            description: "Enable or disable welcome messages",
            type: 1,
            options: [
              {
                name: "enabled",
                description: "Enable or disable",
                type: 5,
                required: true,
              },
            ],
          },
          {
            name: "view",
            description: "View current welcome settings",
            type: 1,
          },
        ],
      },
    });
  }

  async execute({ client, message, args, prefix }) {
    const guildId = message.guild.id;

    if (!args[0]) {
      return this.showSettings(message, client, guildId, prefix);
    }

    const subCommand = args[0].toLowerCase();

    switch (subCommand) {
      case "channel":
        return this.setChannel(message, client, guildId, args.slice(1));
      case "join":
      case "welcome":
        return this.setJoinMessage(message, client, guildId, args.slice(1).join(" "));
      case "leave":
      case "goodbye":
        return this.setLeaveMessage(message, client, guildId, args.slice(1).join(" "));
      case "toggle":
      case "enable":
      case "disable":
        return this.toggle(message, client, guildId, args[1] || (subCommand === "enable" ? "on" : subCommand === "disable" ? "off" : null));
      case "view":
      case "settings":
      case "show":
        return this.showSettings(message, client, guildId, prefix);
      default:
        return this.showHelp(message, prefix);
    }
  }

  async executeSlash({ client, interaction }) {
    const guildId = interaction.guild.id;
    const subCommand = interaction.options.getSubcommand();

    switch (subCommand) {
      case "channel": {
        const channel = interaction.options.getChannel("channel");
        return this.setChannelSlash(interaction, client, guildId, channel);
      }
      case "join": {
        const message = interaction.options.getString("message");
        return this.setJoinMessageSlash(interaction, client, guildId, message);
      }
      case "leave": {
        const message = interaction.options.getString("message");
        return this.setLeaveMessageSlash(interaction, client, guildId, message);
      }
      case "toggle": {
        const enabled = interaction.options.getBoolean("enabled");
        return this.toggleSlash(interaction, client, guildId, enabled);
      }
      case "view":
        return this.showSettingsSlash(interaction, client, guildId);
    }
  }

  async setChannel(message, client, guildId, args) {
    const channel = message.mentions.channels.first() ||
      message.guild.channels.cache.get(args[0]) ||
      message.guild.channels.cache.find(c => c.name === args[0]);

    if (!channel) {
      const embed = new EmbedBuilder()
        .setColor(0x000000)
        .setTitle(`${emoji.get("cross")} Channel Not Found`)
        .setDescription("Please mention a valid text channel.");
      return message.reply({ embeds: [embed] });
    }

    const settings = client.db.guild.getSettingsByType(guildId, "welcome") || {};
    settings.channel_id = channel.id;
    client.db.guild.saveSettingsByType(guildId, "welcome", settings);

    const embed = new EmbedBuilder()
      .setColor(0x000000)
      .setTitle(`${emoji.get("check")} Welcome Channel Set`)
      .setDescription(`Welcome/goodbye messages will be sent to ${channel}`);
    return message.reply({ embeds: [embed] });
  }

  async setChannelSlash(interaction, client, guildId, channel) {
    const settings = client.db.guild.getSettingsByType(guildId, "welcome") || {};
    settings.channel_id = channel.id;
    client.db.guild.saveSettingsByType(guildId, "welcome", settings);

    const embed = new EmbedBuilder()
      .setColor(0x000000)
      .setTitle(`${emoji.get("check")} Welcome Channel Set`)
      .setDescription(`Welcome/goodbye messages will be sent to ${channel}`);
    return interaction.reply({ embeds: [embed] });
  }

  async setJoinMessage(message, client, guildId, text) {
    if (!text) {
      const embed = new EmbedBuilder()
        .setColor(0x000000)
        .setTitle(`${emoji.get("cross")} Invalid Usage`)
        .setDescription("Please provide a welcome message.\n\n**Variables:** `{user}`, `{server}`, `{membercount}`, `{username}`");
      return message.reply({ embeds: [embed] });
    }

    const settings = client.db.guild.getSettingsByType(guildId, "welcome") || {};
    settings.join_message = text;
    settings.welcome_enabled = true;
    client.db.guild.saveSettingsByType(guildId, "welcome", settings);

    const embed = new EmbedBuilder()
      .setColor(0x000000)
      .setTitle(`${emoji.get("check")} Welcome Message Set`)
      .setDescription(`**New Message:**\n${text}`);
    return message.reply({ embeds: [embed] });
  }

  async setJoinMessageSlash(interaction, client, guildId, text) {
    const settings = client.db.guild.getSettingsByType(guildId, "welcome") || {};
    settings.join_message = text;
    settings.welcome_enabled = true;
    client.db.guild.saveSettingsByType(guildId, "welcome", settings);

    const embed = new EmbedBuilder()
      .setColor(0x000000)
      .setTitle(`${emoji.get("check")} Welcome Message Set`)
      .setDescription(`**New Message:**\n${text}`);
    return interaction.reply({ embeds: [embed] });
  }

  async setLeaveMessage(message, client, guildId, text) {
    if (!text) {
      const embed = new EmbedBuilder()
        .setColor(0x000000)
        .setTitle(`${emoji.get("cross")} Invalid Usage`)
        .setDescription("Please provide a goodbye message.\n\n**Variables:** `{user}`, `{server}`, `{membercount}`, `{username}`");
      return message.reply({ embeds: [embed] });
    }

    const settings = client.db.guild.getSettingsByType(guildId, "welcome") || {};
    settings.leave_message = text;
    settings.goodbye_enabled = true;
    client.db.guild.saveSettingsByType(guildId, "welcome", settings);

    const embed = new EmbedBuilder()
      .setColor(0x000000)
      .setTitle(`${emoji.get("check")} Goodbye Message Set`)
      .setDescription(`**New Message:**\n${text}`);
    return message.reply({ embeds: [embed] });
  }

  async setLeaveMessageSlash(interaction, client, guildId, text) {
    const settings = client.db.guild.getSettingsByType(guildId, "welcome") || {};
    settings.leave_message = text;
    settings.goodbye_enabled = true;
    client.db.guild.saveSettingsByType(guildId, "welcome", settings);

    const embed = new EmbedBuilder()
      .setColor(0x000000)
      .setTitle(`${emoji.get("check")} Goodbye Message Set`)
      .setDescription(`**New Message:**\n${text}`);
    return interaction.reply({ embeds: [embed] });
  }

  async toggle(message, client, guildId, value) {
    const enabled = value?.toLowerCase() === "on" || value?.toLowerCase() === "true" || value === "1";
    
    const settings = client.db.guild.getSettingsByType(guildId, "welcome") || {};
    settings.enabled = enabled;
    settings.welcome_enabled = enabled;
    settings.goodbye_enabled = enabled;
    client.db.guild.saveSettingsByType(guildId, "welcome", settings);

    const embed = new EmbedBuilder()
      .setColor(0x000000)
      .setTitle(`${emoji.get("check")} Welcome System ${enabled ? "Enabled" : "Disabled"}`)
      .setDescription(enabled 
        ? "Welcome and goodbye messages are now enabled."
        : "Welcome and goodbye messages are now disabled.");
    return message.reply({ embeds: [embed] });
  }

  async toggleSlash(interaction, client, guildId, enabled) {
    const settings = client.db.guild.getSettingsByType(guildId, "welcome") || {};
    settings.enabled = enabled;
    settings.welcome_enabled = enabled;
    settings.goodbye_enabled = enabled;
    client.db.guild.saveSettingsByType(guildId, "welcome", settings);

    const embed = new EmbedBuilder()
      .setColor(0x000000)
      .setTitle(`${emoji.get("check")} Welcome System ${enabled ? "Enabled" : "Disabled"}`)
      .setDescription(enabled 
        ? "Welcome and goodbye messages are now enabled."
        : "Welcome and goodbye messages are now disabled.");
    return interaction.reply({ embeds: [embed] });
  }

  async showSettings(message, client, guildId, prefix) {
    const settings = client.db.guild.getSettingsByType(guildId, "welcome") || {};

    const embed = new EmbedBuilder()
      .setColor(0x000000)
      .setTitle(`${emoji.get("info")} Welcome Settings`)
      .addFields([
        {
          name: "Status",
          value: settings.enabled || settings.welcome_enabled ? `${emoji.get("check")} Enabled` : `${emoji.get("cross")} Disabled`,
          inline: true,
        },
        {
          name: "Channel",
          value: settings.channel_id ? `<#${settings.channel_id}>` : "Not set",
          inline: true,
        },
        {
          name: "Welcome Message",
          value: settings.join_message || "Default message",
          inline: false,
        },
        {
          name: "Goodbye Message",
          value: settings.leave_message || "Default message",
          inline: false,
        },
      ])
      .setFooter({ text: `Use ${prefix}setwelcome <subcommand> to configure` });

    return message.reply({ embeds: [embed] });
  }

  async showSettingsSlash(interaction, client, guildId) {
    const settings = client.db.guild.getSettingsByType(guildId, "welcome") || {};

    const embed = new EmbedBuilder()
      .setColor(0x000000)
      .setTitle(`${emoji.get("info")} Welcome Settings`)
      .addFields([
        {
          name: "Status",
          value: settings.enabled || settings.welcome_enabled ? `${emoji.get("check")} Enabled` : `${emoji.get("cross")} Disabled`,
          inline: true,
        },
        {
          name: "Channel",
          value: settings.channel_id ? `<#${settings.channel_id}>` : "Not set",
          inline: true,
        },
        {
          name: "Welcome Message",
          value: settings.join_message || "Default message",
          inline: false,
        },
        {
          name: "Goodbye Message",
          value: settings.leave_message || "Default message",
          inline: false,
        },
      ]);

    return interaction.reply({ embeds: [embed] });
  }

  showHelp(message, prefix) {
    const embed = new EmbedBuilder()
      .setColor(0x000000)
      .setTitle(`${emoji.get("info")} Welcome System Configuration`)
      .setDescription(
        `**Commands:**\n` +
        `\`${prefix}setwelcome channel #channel\` - Set welcome channel\n` +
        `\`${prefix}setwelcome join <message>\` - Set welcome message\n` +
        `\`${prefix}setwelcome leave <message>\` - Set goodbye message\n` +
        `\`${prefix}setwelcome toggle <on/off>\` - Enable/disable system\n` +
        `\`${prefix}setwelcome view\` - View current settings\n\n` +
        `**Message Variables:**\n` +
        `\`{user}\` - Mentions the user\n` +
        `\`{username}\` - User's name\n` +
        `\`{server}\` - Server name\n` +
        `\`{membercount}\` - Total member count`
      );
    return message.reply({ embeds: [embed] });
  }
}

export default new SetWelcomeCommand();
