const { EmbedBuilder } = require('discord.js');
const Guild = require('../models/Guild');
const config = require('../config/config');

module.exports = {
    name: 'messageUpdate',
    async execute(client, oldMessage, newMessage) {
        if (!oldMessage.guild) return;
        if (oldMessage.author?.bot) return;
        if (oldMessage.content === newMessage.content) return;
        
        // Store edit snipe data
        const editSnipes = client.editSnipes.get(oldMessage.channel.id) || [];
        editSnipes.unshift({
            oldContent: oldMessage.content,
            newContent: newMessage.content,
            author: oldMessage.author,
            timestamp: Date.now()
        });
        
        if (editSnipes.length > 10) editSnipes.pop();
        client.editSnipes.set(oldMessage.channel.id, editSnipes);
        
        // Get guild settings
        const guildSettings = await Guild.findOne({ guildId: oldMessage.guild.id });
        if (!guildSettings?.logging?.enabled) return;
        if (!guildSettings.logging.messageLog && !guildSettings.logging.allLogs) return;
        
        const logChannel = oldMessage.guild.channels.cache.get(
            guildSettings.logging.messageLog || guildSettings.logging.allLogs
        );
        if (!logChannel) return;
        
        const embed = new EmbedBuilder()
            .setColor(config.colors.warning)
            .setTitle('Message Edited')
            .setAuthor({
                name: oldMessage.author?.tag || 'Unknown User',
                iconURL: oldMessage.author?.displayAvatarURL({ dynamic: true })
            })
            .addFields(
                { name: 'Channel', value: `${oldMessage.channel} (${oldMessage.channel.name})`, inline: true },
                { name: 'Jump to Message', value: `[Click Here](${newMessage.url})`, inline: true },
                { 
                    name: 'Before', 
                    value: oldMessage.content?.slice(0, 1024) || 'No content' 
                },
                { 
                    name: 'After', 
                    value: newMessage.content?.slice(0, 1024) || 'No content' 
                }
            )
            .setFooter({ text: `Author ID: ${oldMessage.author?.id || 'Unknown'}` })
            .setTimestamp();
        
        logChannel.send({ embeds: [embed] }).catch(() => {});
    }
};
