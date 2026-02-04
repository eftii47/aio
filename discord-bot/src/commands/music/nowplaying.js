const { EmbedBuilder } = require('discord.js');
const config = require('../../config/config');

module.exports = {
    name: 'nowplaying',
    description: 'Show the currently playing song',
    aliases: ['np', 'current', 'playing'],
    category: 'music',
    usage: '',
    examples: [',,nowplaying'],
    cooldown: 2,
    
    async execute(client, message, args, guildSettings) {
        const player = client.manager.get(message.guild.id);
        
        if (!player || !player.queue.current) {
            return message.reply({
                embeds: [createErrorEmbed('There is no music playing.')]
            });
        }
        
        const track = player.queue.current;
        const position = player.position;
        const duration = track.duration;
        
        // Create progress bar
        const progressBarLength = 20;
        const progress = Math.round((position / duration) * progressBarLength);
        const progressBar = '▬'.repeat(progress) + '🔘' + '▬'.repeat(progressBarLength - progress);
        
        const embed = new EmbedBuilder()
            .setColor(config.colors.primary)
            .setTitle(`${config.emojis.music} Now Playing`)
            .setDescription(`**[${track.title}](${track.uri})**`)
            .addFields(
                { name: 'Author', value: track.author, inline: true },
                { name: 'Requested By', value: track.requester?.toString() || 'Unknown', inline: true },
                { name: 'Volume', value: `${player.volume}%`, inline: true }
            )
            .setThumbnail(track.thumbnail)
            .setFooter({ 
                text: `${formatDuration(position)} ${progressBar} ${formatDuration(duration)}` 
            })
            .setTimestamp();
        
        // Add loop status
        if (player.trackRepeat) {
            embed.addFields({ name: 'Loop', value: '🔂 Track', inline: true });
        } else if (player.queueRepeat) {
            embed.addFields({ name: 'Loop', value: '🔁 Queue', inline: true });
        }
        
        message.reply({ embeds: [embed] });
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
