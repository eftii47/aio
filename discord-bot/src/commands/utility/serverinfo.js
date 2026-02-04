const { EmbedBuilder } = require('discord.js');
const config = require('../../config/config');

module.exports = {
    name: 'serverinfo',
    description: 'View information about the server',
    aliases: ['si', 'guildinfo'],
    category: 'utility',
    usage: '',
    examples: [',,serverinfo'],
    cooldown: 5,
    
    async execute(client, message, args, guildSettings) {
        const guild = message.guild;
        
        // Fetch owner
        const owner = await guild.fetchOwner();
        
        // Count channels
        const textChannels = guild.channels.cache.filter(c => c.type === 0).size;
        const voiceChannels = guild.channels.cache.filter(c => c.type === 2).size;
        const categoryChannels = guild.channels.cache.filter(c => c.type === 4).size;
        const forumChannels = guild.channels.cache.filter(c => c.type === 15).size;
        
        // Count members
        const members = guild.members.cache;
        const humans = members.filter(m => !m.user.bot).size;
        const bots = members.filter(m => m.user.bot).size;
        const online = members.filter(m => m.presence?.status === 'online').size;
        
        // Verification levels
        const verificationLevels = {
            0: 'None',
            1: 'Low',
            2: 'Medium',
            3: 'High',
            4: 'Very High'
        };
        
        // Boost info
        const boostLevel = guild.premiumTier;
        const boostCount = guild.premiumSubscriptionCount;
        
        const embed = new EmbedBuilder()
            .setColor(config.colors.primary)
            .setTitle(guild.name)
            .setThumbnail(guild.iconURL({ dynamic: true, size: 512 }))
            .addFields(
                { name: '👑 Owner', value: `${owner.user.tag}`, inline: true },
                { name: '📅 Created', value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:R>`, inline: true },
                { name: '🆔 Server ID', value: guild.id, inline: true },
                { name: `👥 Members (${guild.memberCount})`, value: 
                    `**Humans:** ${humans}\n` +
                    `**Bots:** ${bots}\n` +
                    `**Online:** ${online}`,
                    inline: true
                },
                { name: `📁 Channels (${guild.channels.cache.size})`, value: 
                    `**Text:** ${textChannels}\n` +
                    `**Voice:** ${voiceChannels}\n` +
                    `**Categories:** ${categoryChannels}${forumChannels > 0 ? `\n**Forums:** ${forumChannels}` : ''}`,
                    inline: true
                },
                { name: '🎭 Roles', value: `${guild.roles.cache.size}`, inline: true },
                { name: '😀 Emojis', value: `${guild.emojis.cache.size}`, inline: true },
                { name: '🔒 Verification', value: verificationLevels[guild.verificationLevel], inline: true },
                { name: '💎 Boost', value: `Level ${boostLevel} (${boostCount} boosts)`, inline: true }
            )
            .setFooter({ text: `Requested by ${message.author.tag}`, iconURL: message.author.displayAvatarURL() })
            .setTimestamp();
        
        if (guild.bannerURL()) {
            embed.setImage(guild.bannerURL({ size: 512 }));
        }
        
        if (guild.description) {
            embed.setDescription(guild.description);
        }
        
        message.reply({ embeds: [embed] });
    }
};
