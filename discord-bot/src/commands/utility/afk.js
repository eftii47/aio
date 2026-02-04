const { EmbedBuilder } = require('discord.js');
const User = require('../../models/User');
const config = require('../../config/config');

module.exports = {
    name: 'afk',
    description: 'Set your AFK status',
    aliases: [],
    category: 'utility',
    usage: '[reason]',
    examples: [',,afk', ',,afk Going to sleep'],
    cooldown: 10,
    
    async execute(client, message, args, guildSettings) {
        const reason = args.join(' ') || 'AFK';
        
        // Set AFK in client cache
        client.afk.set(message.author.id, {
            reason: reason,
            since: Date.now()
        });
        
        // Save to database
        await User.findOneAndUpdate(
            { odId: message.author.id },
            { 
                $set: { 
                    'afk.status': true,
                    'afk.reason': reason,
                    'afk.since': new Date()
                }
            },
            { upsert: true }
        );
        
        const embed = new EmbedBuilder()
            .setColor(config.colors.primary)
            .setDescription(`${config.emojis.success} **${message.author.username}**, I've set your AFK: ${reason}`)
            .setTimestamp();
        
        message.reply({ embeds: [embed] });
        
        // Try to update nickname
        if (message.guild.members.me.permissions.has('ManageNicknames') &&
            message.member.manageable) {
            const currentNick = message.member.displayName;
            if (!currentNick.startsWith('[AFK]')) {
                message.member.setNickname(`[AFK] ${currentNick}`.slice(0, 32)).catch(() => {});
            }
        }
    }
};
