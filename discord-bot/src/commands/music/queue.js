const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const config = require('../../config/config');

module.exports = {
    name: 'queue',
    description: 'View the music queue',
    aliases: ['q', 'list'],
    category: 'music',
    usage: '[page]',
    examples: [',,queue', ',,queue 2'],
    cooldown: 2,
    
    async execute(client, message, args, guildSettings) {
        const player = client.manager.get(message.guild.id);
        
        if (!player || !player.queue.current) {
            return message.reply({
                embeds: [createErrorEmbed('There is no music playing.')]
            });
        }
        
        const queue = player.queue;
        const current = queue.current;
        
        const embed = new EmbedBuilder()
            .setColor(config.colors.primary)
            .setTitle(`${config.emojis.music} Music Queue`)
            .setThumbnail(current.thumbnail);
        
        // Now playing
        embed.addFields({
            name: '🎵 Now Playing',
            value: `**[${current.title}](${current.uri})**\n` +
                   `Duration: \`${formatDuration(current.duration)}\` | Requested by: ${current.requester}`
        });
        
        // Queue
        if (queue.size > 0) {
            const page = parseInt(args[0]) || 1;
            const pageSize = 10;
            const totalPages = Math.ceil(queue.size / pageSize);
            const start = (page - 1) * pageSize;
            const end = start + pageSize;
            
            const tracks = queue.slice(start, end);
            
            let queueList = '';
            tracks.forEach((track, index) => {
                queueList += `**${start + index + 1}.** [${track.title}](${track.uri}) - \`${formatDuration(track.duration)}\`\n`;
            });
            
            embed.addFields({
                name: `📋 Up Next (${queue.size} songs)`,
                value: queueList || 'No songs in queue'
            });
            
            // Total duration
            const totalDuration = queue.reduce((acc, track) => acc + track.duration, current.duration);
            
            embed.addFields(
                { name: 'Total Duration', value: formatDuration(totalDuration), inline: true },
                { name: 'Loop Mode', value: player.trackRepeat ? 'Track' : player.queueRepeat ? 'Queue' : 'Off', inline: true },
                { name: 'Volume', value: `${player.volume}%`, inline: true }
            );
            
            embed.setFooter({ text: `Page ${page}/${totalPages} • ${queue.size} songs in queue` });
        } else {
            embed.setFooter({ text: 'Queue is empty' });
        }
        
        // Control buttons
        const row = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('music_previous')
                    .setEmoji('⏮️')
                    .setStyle(ButtonStyle.Secondary),
                new ButtonBuilder()
                    .setCustomId('music_pause')
                    .setEmoji(player.paused ? '▶️' : '⏸️')
                    .setStyle(ButtonStyle.Primary),
                new ButtonBuilder()
                    .setCustomId('music_skip')
                    .setEmoji('⏭️')
                    .setStyle(ButtonStyle.Secondary),
                new ButtonBuilder()
                    .setCustomId('music_stop')
                    .setEmoji('⏹️')
                    .setStyle(ButtonStyle.Danger),
                new ButtonBuilder()
                    .setCustomId('music_shuffle')
                    .setEmoji('🔀')
                    .setStyle(ButtonStyle.Secondary)
            );
        
        message.reply({ embeds: [embed], components: [row] });
    }
};

function formatDuration(ms) {
    const seconds = Math.floor((ms / 1000) % 60);
    const minutes = Math.floor((ms / (1000 * 60)) % 60);
    const hours = Math.floor(ms / (1000 * 60 * 60));
    
    if (hours > 0) {
        return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

function createErrorEmbed(description) {
    return new EmbedBuilder()
        .setColor(config.colors.error)
        .setDescription(`${config.emojis.error} ${description}`);
}
