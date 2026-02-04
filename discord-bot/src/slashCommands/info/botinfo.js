const { SlashCommandBuilder, EmbedBuilder, version: djsVersion } = require('discord.js');
const os = require('os');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('botinfo')
        .setDescription('Display information about the bot'),
    
    async execute(interaction, client) {
        await interaction.deferReply();
        
        const uptime = formatUptime(client.uptime);
        const memoryUsage = (process.memoryUsage().heapUsed / 1024 / 1024).toFixed(2);
        
        const embed = new EmbedBuilder()
            .setColor('#5865F2')
            .setTitle(`${client.user.username} Statistics`)
            .setThumbnail(client.user.displayAvatarURL({ dynamic: true, size: 256 }))
            .addFields(
                { name: '📊 General', value: [
                    `**Servers:** ${client.guilds.cache.size.toLocaleString()}`,
                    `**Users:** ${client.users.cache.size.toLocaleString()}`,
                    `**Channels:** ${client.channels.cache.size.toLocaleString()}`,
                    `**Commands:** ${client.commands.size}`
                ].join('\n'), inline: true },
                { name: '⚙️ System', value: [
                    `**Node.js:** ${process.version}`,
                    `**Discord.js:** v${djsVersion}`,
                    `**Memory:** ${memoryUsage} MB`,
                    `**OS:** ${os.platform()}`
                ].join('\n'), inline: true },
                { name: '⏱️ Uptime', value: uptime, inline: false }
            )
            .setTimestamp()
            .setFooter({ text: `Requested by ${interaction.user.tag}`, iconURL: interaction.user.displayAvatarURL() });
        
        await interaction.editReply({ embeds: [embed] });
    }
};

function formatUptime(ms) {
    const seconds = Math.floor((ms / 1000) % 60);
    const minutes = Math.floor((ms / (1000 * 60)) % 60);
    const hours = Math.floor((ms / (1000 * 60 * 60)) % 24);
    const days = Math.floor(ms / (1000 * 60 * 60 * 24));
    
    const parts = [];
    if (days > 0) parts.push(`${days}d`);
    if (hours > 0) parts.push(`${hours}h`);
    if (minutes > 0) parts.push(`${minutes}m`);
    if (seconds > 0) parts.push(`${seconds}s`);
    
    return parts.join(' ') || '0s';
}
