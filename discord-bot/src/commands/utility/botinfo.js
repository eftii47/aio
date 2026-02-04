const { EmbedBuilder } = require('discord.js');
const config = require('../../config/config');
const os = require('os');

module.exports = {
    name: 'botinfo',
    description: 'View information about the bot',
    aliases: ['bi', 'stats', 'botstats'],
    category: 'utility',
    usage: '',
    examples: [',,botinfo'],
    cooldown: 5,
    
    async execute(client, message, args, guildSettings) {
        const uptime = formatUptime(client.uptime);
        const memUsage = (process.memoryUsage().heapUsed / 1024 / 1024).toFixed(2);
        const totalMemory = (os.totalmem() / 1024 / 1024 / 1024).toFixed(2);
        
        let totalUsers = 0;
        let totalChannels = 0;
        
        client.guilds.cache.forEach(guild => {
            totalUsers += guild.memberCount;
            totalChannels += guild.channels.cache.size;
        });
        
        const embed = new EmbedBuilder()
            .setColor(config.colors.primary)
            .setTitle(`${client.user.username} - Bot Information`)
            .setThumbnail(client.user.displayAvatarURL({ dynamic: true, size: 512 }))
            .addFields(
                { name: '📊 Statistics', value: 
                    `**Servers:** ${client.guilds.cache.size.toLocaleString()}\n` +
                    `**Users:** ${totalUsers.toLocaleString()}\n` +
                    `**Channels:** ${totalChannels.toLocaleString()}\n` +
                    `**Commands:** ${client.commands.size}`,
                    inline: true
                },
                { name: '⚙️ System', value: 
                    `**Uptime:** ${uptime}\n` +
                    `**Memory:** ${memUsage} MB / ${totalMemory} GB\n` +
                    `**Node.js:** ${process.version}\n` +
                    `**Discord.js:** v14`,
                    inline: true
                },
                { name: '🤖 Bot Info', value: 
                    `**ID:** ${client.user.id}\n` +
                    `**Created:** <t:${Math.floor(client.user.createdTimestamp / 1000)}:R>\n` +
                    `**Prefix:** \`${guildSettings?.prefix || config.prefix}\``,
                    inline: true
                },
                { name: '🔗 Links', value: 
                    `[Invite](https://discord.com/api/oauth2/authorize?client_id=${client.user.id}&permissions=8&scope=bot%20applications.commands) • ` +
                    `[Support](https://discord.gg/yoursupportserver) • ` +
                    `[Dashboard](${config.dashboard.url})`
                }
            )
            .setFooter({ text: `Requested by ${message.author.tag}`, iconURL: message.author.displayAvatarURL() })
            .setTimestamp();
        
        message.reply({ embeds: [embed] });
    }
};

function formatUptime(ms) {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    
    const parts = [];
    if (days > 0) parts.push(`${days}d`);
    if (hours % 24 > 0) parts.push(`${hours % 24}h`);
    if (minutes % 60 > 0) parts.push(`${minutes % 60}m`);
    if (seconds % 60 > 0) parts.push(`${seconds % 60}s`);
    
    return parts.join(' ') || '0s';
}
