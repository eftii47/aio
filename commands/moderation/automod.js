import { Command } from "#structures/classes/Command";
import {
  EmbedBuilder,
  PermissionFlagsBits,
} from "discord.js";
import { db } from "#database/DatabaseManager";
import emoji from "#config/emoji";

const AUTOMOD_FEATURES = {
  anti_spam: { label: "Anti-Spam", description: "Prevent message spam" },
  anti_links: { label: "Anti-Links", description: "Block unauthorized links" },
  anti_invites: { label: "Anti-Invites", description: "Block Discord invites" },
  anti_caps: { label: "Anti-Caps", description: "Prevent excessive caps" },
  anti_mentions: { label: "Anti-Mentions", description: "Limit mass mentions" },
  anti_emojis: { label: "Anti-Emojis", description: "Limit excessive emojis" },
  bad_words: { label: "Bad Words Filter", description: "Filter profanity" },
};

class AutomodCommand extends Command {
  constructor() {
    super({
      name: "automod",
      description: "Configure automod settings for the server",
      usage: "automod <feature> <on|off|settings>",
      aliases: ["am", "automoderation", "modauto"],
      category: "moderation",
      examples: [
        "automod anti_spam on",
        "automod anti_links off",
        "automod anti_invites on",
        "automod list",
        "automod settings",
      ],
      cooldown: 5,
      userPermissions: [PermissionFlagsBits.ManageGuild],
      enabledSlash: true,
      slashData: {
        name: "automod",
        description: "Configure automod settings",
        options: [
          {
            name: "toggle",
            description: "Enable or disable an automod feature",
            type: 1,
            options: [
              {
                name: "feature",
                description: "The automod feature to toggle",
                type: 3,
                required: true,
                choices: Object.entries(AUTOMOD_FEATURES).map(([value, { label }]) => ({ name: label, value })),
              },
              {
                name: "enabled",
                description: "Enable or disable",
                type: 5,
                required: true,
              },
            ],
          },
          {
            name: "settings",
            description: "Configure specific automod settings",
            type: 1,
            options: [
              {
                name: "spam_threshold",
                description: "Messages before spam detection (default: 5)",
                type: 4,
                required: false,
                min_value: 3,
                max_value: 20,
              },
              {
                name: "caps_threshold",
                description: "Percentage of caps allowed (default: 70)",
                type: 4,
                required: false,
                min_value: 50,
                max_value: 100,
              },
              {
                name: "mention_limit",
                description: "Max mentions per message (default: 5)",
                type: 4,
                required: false,
                min_value: 1,
                max_value: 20,
              },
              {
                name: "emoji_limit",
                description: "Max emojis per message (default: 10)",
                type: 4,
                required: false,
                min_value: 1,
                max_value: 50,
              },
            ],
          },
          {
            name: "view",
            description: "View current automod settings",
            type: 1,
          },
          {
            name: "addword",
            description: "Add a word to the bad words filter",
            type: 1,
            options: [
              {
                name: "word",
                description: "The word to add to the filter",
                type: 3,
                required: true,
              },
            ],
          },
          {
            name: "removeword",
            description: "Remove a word from the bad words filter",
            type: 1,
            options: [
              {
                name: "word",
                description: "The word to remove from the filter",
                type: 3,
                required: true,
              },
            ],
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

    // Handle list/settings/view
    if (["list", "settings", "view", "show"].includes(subCommand)) {
      return this.showSettings(message, client, guildId, prefix);
    }

    // Handle addword
    if (subCommand === "addword" && args[1]) {
      return this.addWord(message, client, guildId, args[1].toLowerCase());
    }

    // Handle removeword
    if (subCommand === "removeword" && args[1]) {
      return this.removeWord(message, client, guildId, args[1].toLowerCase());
    }

    // Handle feature toggle
    if (AUTOMOD_FEATURES[subCommand]) {
      const enabled = args[1]?.toLowerCase() === "on" || args[1]?.toLowerCase() === "true" || args[1] === "1";
      return this.toggleFeature(message, client, guildId, subCommand, enabled);
    }

    // Show help
    return this.showHelp(message, prefix);
  }

  async executeSlash({ client, interaction }) {
    const guildId = interaction.guild.id;
    const subCommand = interaction.options.getSubcommand();

    switch (subCommand) {
      case "toggle": {
        const feature = interaction.options.getString("feature");
        const enabled = interaction.options.getBoolean("enabled");
        return this.toggleFeatureSlash(interaction, client, guildId, feature, enabled);
      }
      case "settings": {
        const spamThreshold = interaction.options.getInteger("spam_threshold");
        const capsThreshold = interaction.options.getInteger("caps_threshold");
        const mentionLimit = interaction.options.getInteger("mention_limit");
        const emojiLimit = interaction.options.getInteger("emoji_limit");
        return this.updateSettingsSlash(interaction, client, guildId, {
          spam_threshold: spamThreshold,
          caps_threshold: capsThreshold,
          mention_limit: mentionLimit,
          emoji_limit: emojiLimit,
        });
      }
      case "view":
        return this.showSettingsSlash(interaction, client, guildId);
      case "addword": {
        const word = interaction.options.getString("word").toLowerCase();
        return this.addWordSlash(interaction, client, guildId, word);
      }
      case "removeword": {
        const word = interaction.options.getString("word").toLowerCase();
        return this.removeWordSlash(interaction, client, guildId, word);
      }
    }
  }

  async toggleFeature(message, client, guildId, feature, enabled) {
    const settings = client.db.guild.getSettingsByType(guildId, "automod") || {};
    settings[feature] = enabled;
    settings.enabled = true; // Enable automod when any feature is enabled
    client.db.guild.saveSettingsByType(guildId, "automod", settings);

    const embed = new EmbedBuilder()
      .setColor(0x000000)
      .setTitle(`${emoji.get("check")} Automod Updated`)
      .setDescription(`**${AUTOMOD_FEATURES[feature].label}** has been ${enabled ? "enabled" : "disabled"}.`);
    return message.reply({ embeds: [embed] });
  }

  async toggleFeatureSlash(interaction, client, guildId, feature, enabled) {
    const settings = client.db.guild.getSettingsByType(guildId, "automod") || {};
    settings[feature] = enabled;
    settings.enabled = true;
    client.db.guild.saveSettingsByType(guildId, "automod", settings);

    const embed = new EmbedBuilder()
      .setColor(0x000000)
      .setTitle(`${emoji.get("check")} Automod Updated`)
      .setDescription(`**${AUTOMOD_FEATURES[feature].label}** has been ${enabled ? "enabled" : "disabled"}.`);
    return interaction.reply({ embeds: [embed] });
  }

  async updateSettingsSlash(interaction, client, guildId, updates) {
    const settings = client.db.guild.getSettingsByType(guildId, "automod") || {};
    
    let changes = [];
    for (const [key, value] of Object.entries(updates)) {
      if (value !== null) {
        settings[key] = value;
        changes.push(`**${key.replace(/_/g, " ")}:** ${value}`);
      }
    }

    if (changes.length === 0) {
      const embed = new EmbedBuilder()
        .setColor(0x000000)
        .setTitle(`${emoji.get("cross")} No Changes`)
        .setDescription("No settings were changed. Please specify at least one setting.");
      return interaction.reply({ embeds: [embed], ephemeral: true });
    }

    client.db.guild.saveSettingsByType(guildId, "automod", settings);

    const embed = new EmbedBuilder()
      .setColor(0x000000)
      .setTitle(`${emoji.get("check")} Automod Settings Updated`)
      .setDescription(changes.join("\n"));
    return interaction.reply({ embeds: [embed] });
  }

  async addWord(message, client, guildId, word) {
    const settings = client.db.guild.getSettingsByType(guildId, "automod") || {};
    settings.filtered_words = settings.filtered_words || [];
    
    if (settings.filtered_words.includes(word)) {
      const embed = new EmbedBuilder()
        .setColor(0x000000)
        .setTitle(`${emoji.get("cross")} Already Exists`)
        .setDescription(`The word "${word}" is already in the filter.`);
      return message.reply({ embeds: [embed] });
    }

    settings.filtered_words.push(word);
    client.db.guild.saveSettingsByType(guildId, "automod", settings);

    const embed = new EmbedBuilder()
      .setColor(0x000000)
      .setTitle(`${emoji.get("check")} Word Added`)
      .setDescription(`Added "${word}" to the bad words filter.`);
    return message.reply({ embeds: [embed] });
  }

  async addWordSlash(interaction, client, guildId, word) {
    const settings = client.db.guild.getSettingsByType(guildId, "automod") || {};
    settings.filtered_words = settings.filtered_words || [];
    
    if (settings.filtered_words.includes(word)) {
      const embed = new EmbedBuilder()
        .setColor(0x000000)
        .setTitle(`${emoji.get("cross")} Already Exists`)
        .setDescription(`The word "${word}" is already in the filter.`);
      return interaction.reply({ embeds: [embed], ephemeral: true });
    }

    settings.filtered_words.push(word);
    client.db.guild.saveSettingsByType(guildId, "automod", settings);

    const embed = new EmbedBuilder()
      .setColor(0x000000)
      .setTitle(`${emoji.get("check")} Word Added`)
      .setDescription(`Added "${word}" to the bad words filter.`);
    return interaction.reply({ embeds: [embed] });
  }

  async removeWord(message, client, guildId, word) {
    const settings = client.db.guild.getSettingsByType(guildId, "automod") || {};
    settings.filtered_words = settings.filtered_words || [];
    
    const index = settings.filtered_words.indexOf(word);
    if (index === -1) {
      const embed = new EmbedBuilder()
        .setColor(0x000000)
        .setTitle(`${emoji.get("cross")} Not Found`)
        .setDescription(`The word "${word}" is not in the filter.`);
      return message.reply({ embeds: [embed] });
    }

    settings.filtered_words.splice(index, 1);
    client.db.guild.saveSettingsByType(guildId, "automod", settings);

    const embed = new EmbedBuilder()
      .setColor(0x000000)
      .setTitle(`${emoji.get("check")} Word Removed`)
      .setDescription(`Removed "${word}" from the bad words filter.`);
    return message.reply({ embeds: [embed] });
  }

  async removeWordSlash(interaction, client, guildId, word) {
    const settings = client.db.guild.getSettingsByType(guildId, "automod") || {};
    settings.filtered_words = settings.filtered_words || [];
    
    const index = settings.filtered_words.indexOf(word);
    if (index === -1) {
      const embed = new EmbedBuilder()
        .setColor(0x000000)
        .setTitle(`${emoji.get("cross")} Not Found`)
        .setDescription(`The word "${word}" is not in the filter.`);
      return interaction.reply({ embeds: [embed], ephemeral: true });
    }

    settings.filtered_words.splice(index, 1);
    client.db.guild.saveSettingsByType(guildId, "automod", settings);

    const embed = new EmbedBuilder()
      .setColor(0x000000)
      .setTitle(`${emoji.get("check")} Word Removed`)
      .setDescription(`Removed "${word}" from the bad words filter.`);
    return interaction.reply({ embeds: [embed] });
  }

  async showSettings(message, client, guildId, prefix) {
    const settings = client.db.guild.getSettingsByType(guildId, "automod") || {};

    let featureStatus = "";
    for (const [key, { label }] of Object.entries(AUTOMOD_FEATURES)) {
      const enabled = settings[key];
      featureStatus += `${enabled ? emoji.get("check") : emoji.get("cross")} **${label}**\n`;
    }

    const embed = new EmbedBuilder()
      .setColor(0x000000)
      .setTitle(`${emoji.get("info")} Automod Settings`)
      .addFields([
        { name: "Features", value: featureStatus || "None configured", inline: false },
        { 
          name: "Thresholds", 
          value: `Spam: ${settings.spam_threshold || 5} msgs\nCaps: ${settings.caps_threshold || 70}%\nMentions: ${settings.mention_limit || 5}\nEmojis: ${settings.emoji_limit || 10}`,
          inline: true 
        },
        {
          name: "Filtered Words",
          value: settings.filtered_words?.length > 0 ? `${settings.filtered_words.length} word(s)` : "None",
          inline: true,
        },
      ])
      .setFooter({ text: `Use ${prefix}automod <feature> <on/off> to configure` });

    return message.reply({ embeds: [embed] });
  }

  async showSettingsSlash(interaction, client, guildId) {
    const settings = client.db.guild.getSettingsByType(guildId, "automod") || {};

    let featureStatus = "";
    for (const [key, { label }] of Object.entries(AUTOMOD_FEATURES)) {
      const enabled = settings[key];
      featureStatus += `${enabled ? emoji.get("check") : emoji.get("cross")} **${label}**\n`;
    }

    const embed = new EmbedBuilder()
      .setColor(0x000000)
      .setTitle(`${emoji.get("info")} Automod Settings`)
      .addFields([
        { name: "Features", value: featureStatus || "None configured", inline: false },
        { 
          name: "Thresholds", 
          value: `Spam: ${settings.spam_threshold || 5} msgs\nCaps: ${settings.caps_threshold || 70}%\nMentions: ${settings.mention_limit || 5}\nEmojis: ${settings.emoji_limit || 10}`,
          inline: true 
        },
        {
          name: "Filtered Words",
          value: settings.filtered_words?.length > 0 ? `${settings.filtered_words.length} word(s)` : "None",
          inline: true,
        },
      ]);

    return interaction.reply({ embeds: [embed] });
  }

  showHelp(message, prefix) {
    let featureList = "";
    for (const [key, { label, description }] of Object.entries(AUTOMOD_FEATURES)) {
      featureList += `\`${key}\` - ${description}\n`;
    }

    const embed = new EmbedBuilder()
      .setColor(0x000000)
      .setTitle(`${emoji.get("info")} Automod Configuration`)
      .setDescription(
        `**Usage:**\n` +
        `\`${prefix}automod <feature> <on/off>\` - Toggle feature\n` +
        `\`${prefix}automod addword <word>\` - Add filtered word\n` +
        `\`${prefix}automod removeword <word>\` - Remove filtered word\n` +
        `\`${prefix}automod settings\` - View current settings\n\n` +
        `**Available Features:**\n${featureList}`
      );
    return message.reply({ embeds: [embed] });
  }
}

export default new AutomodCommand();
