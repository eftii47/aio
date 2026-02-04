const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const ModLog = require('../../models/ModLog');
const config = require('../../config/config');

module.exports = {
    name: 'modlogs',
    description: 'View moderation logs for a user',
    aliases: ['modlog', 'history', 'cases'],
    category: 'moderation',
    usage: '<user>',
    examples: [',,modlogs @user'],
    userPermissions: [PermissionFlagsBits.ModerateMembers],
    cooldown: 5,
    
    async execute(client, message, args, guildSettings) {
        if (!args[0]) {
            return message.reply({
                embeds: [createErrorEmbed('Please specify a user.')]
            });
        }
        
        // Try to get user (could be member or just ID)
        let userId = args[0].replace(/[<@!>]/g, '');
        let user;
        
        try {
            user = await client.users.fetch(userId);
        } catch {
            return message.reply({
                embeds: [createErrorEmbed('User not found.')]
            });
        }
        
        const logs = await ModLog.find({ 
            guildId: message.guild.id, 
            targetId: userId 
        }).sort({ timestamp: -1 }).limit(10);
        
        if (logs.length === 0) {
            return message.reply({
                embeds: [new EmbedBuilder()
                    .setColor(config.colors.success)
                    .setDescription(`${config.emojis.success} **${user.tag}** has no moderation history.`)
                ]
            });
        }
        
        const totalLogs = await ModLog.countDocuments({ 
            guildId: message.guild.id, 
            targetId: userId 
        });
        
        const embed = new EmbedBuilder()
            .setColor(config.colors.primary)
            .setTitle(`📋 Moderation History for ${user.tag}`)
            .setThumbnail(user.displayAvatarURL({ dynamic: true }))
            .setDescription(`Total Cases: **${totalLogs}**`)
            .setFooter({ text: `Showing last ${logs.length} cases` })
            .setTimestamp();
        
        const actionEmojis = {
            warn: '⚠️',
            mute: '🔇',
            unmute: '🔊',
            kick: '👢',
            ban: '🔨',
            unban: '🔓',
            softban: '🔨',
            timeout: '⏰'
        };
        
        for (const log of logs) {
            const emoji = actionEmojis[log.action] || '📝';
            embed.addFields({
                name: `${emoji} Case #${log.caseId} - ${log.action.toUpperCase()}`,
                value: `**Reason:** ${log.reason}\n**Moderator:** ${log.moderatorTag}\n**Date:** <t:${Math.floor(log.timestamp.getTime() / 1000)}:R>`
            });
        }
        
        message.reply({ embeds: [embed] });
    }
};

function createErrorEmbed(description) {
    return new EmbedBuilder()
        .setColor(config.colors.error)
        .setDescription(`${config.emojis.error} ${description}`);
}
