const { SlashCommandBuilder, EmbedBuilder, ChannelType } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('serverinfo')
        .setDescription('Display information about the server'),
    
    async execute(interaction, client) {
        const { guild } = interaction;
        
        await interaction.deferReply();
        
        // Fetch owner
        const owner = await guild.fetchOwner();
        
        // Count channels by type
        const channels = guild.channels.cache;
        const textChannels = channels.filter(c => c.type === ChannelType.GuildText).size;
        const voiceChannels = channels.filter(c => c.type === ChannelType.GuildVoice).size;
        const categories = channels.filter(c => c.type === ChannelType.GuildCategory).size;
        const stageChannels = channels.filter(c => c.type === ChannelType.GuildStageVoice).size;
        const forumChannels = channels.filter(c => c.type === ChannelType.GuildForum).size;
        const threadChannels = channels.filter(c => c.type === ChannelType.PublicThread || c.type === ChannelType.PrivateThread).size;
        
        // Count members
        const members = guild.members.cache;
        const humans = members.filter(m => !m.user.bot).size;
        const bots = members.filter(m => m.user.bot).size;
        const online = members.filter(m => m.presence?.status === 'online').size;
        const idle = members.filter(m => m.presence?.status === 'idle').size;
        const dnd = members.filter(m => m.presence?.status === 'dnd').size;
        
        // Boost info
        const boostLevel = guild.premiumTier;
        const boostCount = guild.premiumSubscriptionCount || 0;
        
        // Features
        const features = guild.features.map(f => formatFeature(f)).slice(0, 10);
        
        const embed = new EmbedBuilder()
            .setColor('#5865F2')
            .setTitle(guild.name)
            .setThumbnail(guild.iconURL({ dynamic: true, size: 256 }))
            .addFields(
                { name: '👑 Owner', value: `${owner.user.tag}`, inline: true },
                { name: '📅 Created', value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:R>`, inline: true },
                { name: '🆔 Server ID', value: guild.id, inline: true },
                
                { name: `👥 Members (${guild.memberCount})`, value: [
                    `👤 Humans: ${humans}`,
                    `🤖 Bots: ${bots}`,
                    `🟢 Online: ${online} | 🟡 Idle: ${idle} | 🔴 DND: ${dnd}`
                ].join('\n'), inline: false },
                
                { name: `📁 Channels (${channels.size})`, value: [
                    `💬 Text: ${textChannels}`,
                    `🔊 Voice: ${voiceChannels}`,
                    `📂 Categories: ${categories}`,
                    `🎭 Stage: ${stageChannels}`,
                    `📰 Forum: ${forumChannels}`,
                    `🧵 Threads: ${threadChannels}`
                ].join('\n'), inline: true },
                
                { name: '📊 Other', value: [
                    `📋 Roles: ${guild.roles.cache.size}`,
                    `😀 Emojis: ${guild.emojis.cache.size}`,
                    `🎨 Stickers: ${guild.stickers.cache.size}`,
                    `🔒 Verification: ${verificationLevels[guild.verificationLevel] || 'Unknown'}`
                ].join('\n'), inline: true },
                
                { name: `💎 Boost Status (Level ${boostLevel})`, value: [
                    `${boostCount} boost${boostCount !== 1 ? 's' : ''}`,
                    getBoostPerks(boostLevel)
                ].join('\n'), inline: false }
            )
            .setTimestamp();
        
        if (guild.description) {
            embed.setDescription(guild.description);
        }
        
        if (features.length > 0) {
            embed.addFields({ name: '✨ Features', value: features.join(', ') });
        }
        
        if (guild.banner) {
            embed.setImage(guild.bannerURL({ size: 1024 }));
        }
        
        await interaction.editReply({ embeds: [embed] });
    }
};

const verificationLevels = {
    0: 'None',
    1: 'Low',
    2: 'Medium',
    3: 'High',
    4: 'Very High'
};

function formatFeature(feature) {
    return feature.split('_').map(word => 
        word.charAt(0) + word.slice(1).toLowerCase()
    ).join(' ');
}

function getBoostPerks(level) {
    const perks = {
        0: '• No perks yet',
        1: '• 100 extra emoji slots\n• Custom splash\n• 128kbps audio',
        2: '• 150 extra emoji slots\n• Custom banner\n• 256kbps audio',
        3: '• 250 extra emoji slots\n• Vanity URL\n• 384kbps audio'
    };
    return perks[level] || perks[0];
}
