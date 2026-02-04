const { EmbedBuilder } = require('discord.js');
const config = require('../../config/config');

module.exports = {
    name: 'servers',
    description: 'List all servers the bot is in',
    aliases: ['serverlist', 'guilds'],
    category: 'owner',
    ownerOnly: true,
    cooldown: 0,
    
    async execute(client, message, args, guildSettings) {
        const ownerIds = process.env.OWNER_IDS?.split(',') || [];
        if (!ownerIds.includes(message.author.id)) {
            return message.reply('❌ This command is owner only!');
        }
        
        const page = parseInt(args[0]) || 1;
        const perPage = 10;
        
        const guilds = client.guilds.cache
            .sort((a, b) => b.memberCount - a.memberCount)
            .map((g, i) => ({
                index: i + 1,
                name: g.name,
                id: g.id,
                members: g.memberCount,
                owner: g.ownerId
            }));
        
        const totalPages = Math.ceil(guilds.length / perPage);
        const start = (page - 1) * perPage;
        const pageGuilds = guilds.slice(start, start + perPage);
        
        if (pageGuilds.length === 0) {
            return message.reply('❌ No servers on this page!');
        }
        
        const list = pageGuilds.map(g => 
            `**${g.index}.** ${g.name}\n` +
            `   └ ID: \`${g.id}\` • Members: ${g.members.toLocaleString()}`
        ).join('\n\n');
        
        const totalMembers = guilds.reduce((acc, g) => acc + g.members, 0);
        
        const embed = new EmbedBuilder()
            .setColor(config.colors.primary)
            .setTitle('🌐 Server List')
            .setDescription(list)
            .setFooter({ 
                text: `Page ${page}/${totalPages} • ${guilds.length} servers • ${totalMembers.toLocaleString()} total members` 
            })
            .setTimestamp();
        
        message.reply({ embeds: [embed] });
    }
};
