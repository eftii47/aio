const { EmbedBuilder, AuditLogEvent } = require('discord.js');
const Guild = require('../models/Guild');
const config = require('../config/config');

module.exports = {
    name: 'messageDelete',
    async execute(client, message) {
        if (!message.guild) return;
        if (message.author?.bot) return;
        
        // Store snipe data
        if (message.content || message.attachments.size > 0) {
            const snipes = client.snipes.get(message.channel.id) || [];
            snipes.unshift({
                content: message.content,
                author: message.author,
                attachments: message.attachments.map(a => a.url),
                timestamp: Date.now()
            });
            
            // Keep only last 10 snipes
            if (snipes.length > 10) snipes.pop();
            client.snipes.set(message.channel.id, snipes);
        }
        
        // Get guild settings
        const guildSettings = await Guild.findOne({ guildId: message.guild.id });
        if (!guildSettings?.logging?.enabled) return;
        if (!guildSettings.logging.messageLog && !guildSettings.logging.allLogs) return;
        
        const logChannel = message.guild.channels.cache.get(
            guildSettings.logging.messageLog || guildSettings.logging.allLogs
        );
        if (!logChannel) return;
        
        // Try to get who deleted the message
        let executor = null;
        try {
            const auditLogs = await message.guild.fetchAuditLogs({
                type: AuditLogEvent.MessageDelete,
                limit: 1
            });
            
            const deleteLog = auditLogs.entries.first();
            if (deleteLog && 
                deleteLog.target.id === message.author?.id &&
                Date.now() - deleteLog.createdTimestamp < 5000) {
                executor = deleteLog.executor;
            }
        } catch (error) {}
        
        const embed = new EmbedBuilder()
            .setColor(config.colors.error)
            .setTitle('Message Deleted')
            .setAuthor({
                name: message.author?.tag || 'Unknown User',
                iconURL: message.author?.displayAvatarURL({ dynamic: true })
            })
            .addFields(
                { name: 'Channel', value: `${message.channel} (${message.channel.name})`, inline: true }
            )
            .setFooter({ text: `Author ID: ${message.author?.id || 'Unknown'}` })
            .setTimestamp();
        
        if (message.content) {
            embed.addFields({ 
                name: 'Content', 
                value: message.content.length > 1024 
                    ? message.content.slice(0, 1021) + '...' 
                    : message.content 
            });
        }
        
        if (message.attachments.size > 0) {
            embed.addFields({
                name: 'Attachments',
                value: message.attachments.map(a => a.url).join('\n').slice(0, 1024)
            });
        }
        
        if (executor && executor.id !== message.author?.id) {
            embed.addFields({ 
                name: 'Deleted By', 
                value: `${executor.tag} (${executor.id})`, 
                inline: true 
            });
        }
        
        logChannel.send({ embeds: [embed] }).catch(() => {});
    }
};
