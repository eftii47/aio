import { Command } from "#classes/Command";
import {
  EmbedBuilder,
  ButtonBuilder,
  ButtonStyle,
  ActionRowBuilder,
  PermissionFlagsBits,
} from "discord.js";
import { config } from "#config/config";
import emoji from "#config/emoji";
import { db } from "#database/DatabaseManager";
import { logger } from "#utils/logger";

// Purge logging function
async function logPurge(guild, channel, moderator, deletedMessages) {
  try {
    const settings = db.guild.getSettingsByType(guild.id, 'logging');
    if (!settings?.enabled || !settings?.log_purge_content) return;
    
    const logChannelId = settings.purge_log_channel_id || settings.log_channel_id;
    if (!logChannelId) return;
    
    const logChannel = guild.channels.cache.get(logChannelId);
    if (!logChannel || !logChannel.isTextBased()) return;
    
    // Create main embed
    const embed = new EmbedBuilder()
      .setColor('#ff6b6b')
      .setTitle('🗑️ Bulk Messages Purged')
      .addFields(
        { name: 'Channel', value: `${channel}`, inline: true },
        { name: 'Messages Deleted', value: `${deletedMessages.size}`, inline: true },
        { name: 'Moderator', value: `${moderator.tag} (${moderator.id})`, inline: true }
      )
      .setTimestamp();
    
    await logChannel.send({ embeds: [embed] });
    
    // Create a text file with message contents
    if (deletedMessages.size > 0) {
      const includeAttachments = settings.purge_log_include_attachments !== false;
      const includeEmbeds = settings.purge_log_include_embeds !== false;
      
      let logContent = `=== PURGE LOG ===\n`;
      logContent += `Channel: #${channel.name} (${channel.id})\n`;
      logContent += `Moderator: ${moderator.tag} (${moderator.id})\n`;
      logContent += `Messages Deleted: ${deletedMessages.size}\n`;
      logContent += `Time: ${new Date().toISOString()}\n`;
      logContent += `========================\n\n`;
      
      const sortedMessages = [...deletedMessages.values()].sort((a, b) => a.createdTimestamp - b.createdTimestamp);
      
      for (const msg of sortedMessages) {
        const timestamp = new Date(msg.createdTimestamp).toLocaleString();
        logContent += `[${timestamp}] ${msg.author?.tag || 'Unknown User'}:\n`;
        logContent += msg.content || '*No text content*';
        logContent += '\n';
        
        if (includeAttachments && msg.attachments?.size > 0) {
          logContent += `  Attachments: ${msg.attachments.map(a => a.url).join(', ')}\n`;
        }
        
        if (includeEmbeds && msg.embeds?.length > 0) {
          logContent += `  Embeds: ${msg.embeds.length} embed(s)\n`;
        }
        
        logContent += '---\n';
      }
      
      const buffer = Buffer.from(logContent, 'utf-8');
      await logChannel.send({
        content: `📄 Purge log for ${deletedMessages.size} messages:`,
        files: [{
          attachment: buffer,
          name: `purge-log-${channel.name}-${Date.now()}.txt`
        }]
      });
    }
  } catch (error) {
    logger.error('PurgeLog', `Failed to send purge log: ${error.message}`);
  }
}

export default {
  name: "purge",
  description: "Delete multiple messages at once",
  usage: "purge <amount> [user]",
  aliases: ["clear", "prune"],
  category: "moderation",
  cooldown: 5,
  userPermissions: [PermissionFlagsBits.ManageMessages],
  permissions: [PermissionFlagsBits.ManageMessages],
  enabledSlash: true,
  slashData: {
    name: "purge",
    description: "Delete multiple messages at once",
    options: [
      { name: "amount", description: "Number of messages to delete (1-100)", type: 4, required: true },
      { name: "user", description: "Only delete messages from this user", type: 6, required: false },
    ],
  },

  async execute({ client, message, args }) {
    if (!args[0]) {
      const embed = new EmbedBuilder()
        .setColor(0x000000)
        .setTitle(`${emoji.get("cross")} Invalid Usage`)
        .setDescription(`Please provide the number of messages to delete.\n\n**Usage:** \`${this.usage}\``);

      return message.reply({ embeds: [embed] });
    }

    const amount = parseInt(args[0]);

    if (isNaN(amount) || amount < 1 || amount > 100) {
      const embed = new EmbedBuilder()
        .setColor(0x000000)
        .setTitle(`${emoji.get("cross")} Invalid Amount`)
        .setDescription("Please provide a number between 1 and 100.");

      return message.reply({ embeds: [embed] });
    }

    const target = message.mentions.users.first();

    try {
      await message.delete().catch(() => {});

      let messages = await message.channel.messages.fetch({ limit: 100 });
      
      if (target) {
        messages = messages.filter(m => m.author.id === target.id);
      }

      messages = messages.filter(m => Date.now() - m.createdTimestamp < 14 * 24 * 60 * 60 * 1000);
      
      const toDelete = [...messages.values()].slice(0, amount);
      const deleted = await message.channel.bulkDelete(toDelete, true);

      // Log purge to configured channel
      await logPurge(message.guild, message.channel, message.author, deleted, client);

      const supportButton = new ButtonBuilder()
        .setLabel("Support")
        .setURL(config.links.supportServer)
        .setStyle(ButtonStyle.Link);

      const row = new ActionRowBuilder().addComponents(supportButton);

      const embed = new EmbedBuilder()
        .setColor(0x000000)
        .setTitle(`${emoji.get("purge")} Messages Purged`)
        .setDescription(
          `**Deleted:** ${deleted.size} messages\n` +
          (target ? `**From User:** ${target.tag}\n` : '') +
          `**Moderator:** ${message.author.tag}`
        );

      const reply = await message.channel.send({ embeds: [embed], components: [row] });

      setTimeout(() => reply.delete().catch(() => {}), 5000);
    } catch (error) {
      const embed = new EmbedBuilder()
        .setColor(0x000000)
        .setTitle(`${emoji.get("cross")} Purge Failed`)
        .setDescription(`Failed to purge messages: ${error.message}`);

      return message.channel.send({ embeds: [embed] });
    }
  },

  async slashExecute({ client, interaction }) {
    const amount = interaction.options.getInteger("amount");
    const target = interaction.options.getUser("user");

    if (amount < 1 || amount > 100) {
      const embed = new EmbedBuilder().setColor(0x000000).setTitle(`${emoji.get("cross")} Invalid Amount`).setDescription("Please provide a number between 1 and 100.");
      return interaction.reply({ embeds: [embed], ephemeral: true });
    }

    try {
      let messages = await interaction.channel.messages.fetch({ limit: 100 });
      if (target) messages = messages.filter(m => m.author.id === target.id);
      messages = messages.filter(m => Date.now() - m.createdTimestamp < 14 * 24 * 60 * 60 * 1000);

      const toDelete = [...messages.values()].slice(0, amount);
      const deleted = await interaction.channel.bulkDelete(toDelete, true);

      // Log purge to configured channel
      await logPurge(interaction.guild, interaction.channel, interaction.user, deleted, client);

      const row = new ActionRowBuilder().addComponents(new ButtonBuilder().setLabel("Support").setURL(config.links.supportServer).setStyle(ButtonStyle.Link));
      const embed = new EmbedBuilder().setColor(0x000000).setTitle(`${emoji.get("purge")} Messages Purged`).setDescription(`**Deleted:** ${deleted.size} messages${target ? `\n**From User:** ${target.tag}` : ''}`);
      const reply = await interaction.reply({ embeds: [embed], components: [row], fetchReply: true });
      setTimeout(() => reply.delete().catch(() => {}), 5000);
    } catch (error) {
      const embed = new EmbedBuilder().setColor(0x000000).setTitle(`${emoji.get("cross")} Purge Failed`).setDescription(`Failed: ${error.message}`);
      return interaction.reply({ embeds: [embed], ephemeral: true });
    }
  },
};
