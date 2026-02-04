const { EmbedBuilder, version: djsVersion } = require('discord.js');
const config = require('../../config/config');
const os = require('os');
const moment = require('moment');
require('moment-duration-format');

module.exports = {
    name: 'stats',
    description: 'View bot statistics',
    aliases: ['botstats', 'status'],
    category: 'owner',
    ownerOnly: true,
    cooldown: 0,
    
    async execute(client, message, args, guildSettings) {
        const ownerIds = process.env.OWNER_IDS?.split(',') || [];
        if (!ownerIds.includes(message.author.id)) {
            return message.reply('❌ This command is owner only!');
        }
        
        const uptime = moment.duration(client.uptime).format('D [days], H [hrs], m [mins], s [secs]');
        const memUsed = (process.memoryUsage().heapUsed / 1024 / 1024).toFixed(2);
        const memTotal = (os.totalmem() / 1024 / 1024 / 1024).toFixed(2);
        const cpus = os.cpus();
        
        let totalUsers = 0;
        let totalChannels = 0;
        
        client.guilds.cache.forEach(guild => {
            totalUsers += guild.memberCount;
            totalChannels += guild.channels.cache.size;
        });
        
        const embed = new EmbedBuilder()
            .setColor(config.colors.primary)
            .setTitle('📊 Bot Statistics')
            .setThumbnail(client.user.displayAvatarURL())
            .addFields(
                { 
                    name: '📈 General', 
                    value: 
                        `**Servers:** ${client.guilds.cache.size.toLocaleString()}\n` +
                        `**Users:** ${totalUsers.toLocaleString()}\n` +
                        `**Channels:** ${totalChannels.toLocaleString()}\n` +
                        `**Commands:** ${client.commands.size}`,
                    inline: true 
                },
                { 
                    name: '⚙️ System', 
                    value: 
                        `**Memory:** ${memUsed} MB\n` +
                        `**Platform:** ${os.platform()}\n` +
                        `**CPU:** ${cpus[0]?.model?.split(' ').slice(0, 3).join(' ') || 'Unknown'}\n` +
                        `**Cores:** ${cpus.length}`,
                    inline: true 
                },
                { 
                    name: '🤖 Bot', 
                    value: 
                        `**Uptime:** ${uptime}\n` +
                        `**Discord.js:** v${djsVersion}\n` +
                        `**Node.js:** ${process.version}\n` +
                        `**Ping:** ${client.ws.ping}ms`,
                    inline: true 
                }
            )
            .setFooter({ text: `Requested by ${message.author.tag}` })
            .setTimestamp();
        
        // Add shard info if sharded
        if (client.shard) {
            embed.addFields({
                name: '🔗 Shard Info',
                value: 
                    `**Shard ID:** ${client.shard.ids[0]}\n` +
                    `**Total Shards:** ${client.shard.count}`,
                inline: false
            });
        }
        
        message.reply({ embeds: [embed] });
    }
};
