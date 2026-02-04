const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('queue')
        .setDescription('Display the current music queue')
        .addIntegerOption(option =>
            option.setName('page')
                .setDescription('Page number')
                .setRequired(false)),
    
    async execute(interaction, client) {
        const player = client.manager.get(interaction.guild.id);
        
        if (!player || !player.queue.current) {
            return interaction.reply({ content: '❌ Nothing is playing right now.', ephemeral: true });
        }
        
        const pageSize = 10;
        const queue = player.queue;
        const totalPages = Math.ceil(queue.size / pageSize) || 1;
        let page = interaction.options.getInteger('page') || 1;
        
        if (page < 1) page = 1;
        if (page > totalPages) page = totalPages;
        
        const start = (page - 1) * pageSize;
        const end = start + pageSize;
        
        const tracks = queue.slice(start, end);
        
        const embed = new EmbedBuilder()
            .setColor('#5865F2')
            .setTitle(`🎵 Music Queue - ${interaction.guild.name}`)
            .setThumbnail(queue.current.thumbnail || interaction.guild.iconURL())
            .addFields({
                name: '🎶 Now Playing',
                value: `[${queue.current.title}](${queue.current.uri})\n` +
                       `Duration: \`${formatDuration(queue.current.duration)}\` | Requested by: ${queue.current.requester}`
            });
        
        if (tracks.length > 0) {
            const trackList = tracks.map((track, i) => 
                `**${start + i + 1}.** [${track.title.substring(0, 40)}${track.title.length > 40 ? '...' : ''}](${track.uri}) - \`${formatDuration(track.duration)}\``
            ).join('\n');
            
            embed.addFields({ name: '📋 Up Next', value: trackList });
        }
        
        embed.addFields(
            { name: '📊 Queue Info', value: [
                `**Total Tracks:** ${queue.size + 1}`,
                `**Total Duration:** ${formatDuration(queue.totalSize ? queue.reduce((acc, track) => acc + track.duration, queue.current.duration) : queue.current.duration)}`,
                `**Loop:** ${player.trackRepeat ? 'Track' : player.queueRepeat ? 'Queue' : 'Off'}`
            ].join('\n'), inline: true },
            { name: '🔊 Player', value: [
                `**Volume:** ${player.volume}%`,
                `**Paused:** ${player.paused ? 'Yes' : 'No'}`,
                `**Filter:** ${player.filters?.current || 'None'}`
            ].join('\n'), inline: true }
        );
        
        embed.setFooter({ text: `Page ${page}/${totalPages} • ${queue.size} tracks in queue` });
        
        // Create buttons for pagination
        const buttons = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId('queue_first')
                .setEmoji('⏮️')
                .setStyle(ButtonStyle.Secondary)
                .setDisabled(page === 1),
            new ButtonBuilder()
                .setCustomId('queue_prev')
                .setEmoji('◀️')
                .setStyle(ButtonStyle.Secondary)
                .setDisabled(page === 1),
            new ButtonBuilder()
                .setCustomId('queue_page')
                .setLabel(`${page}/${totalPages}`)
                .setStyle(ButtonStyle.Primary)
                .setDisabled(true),
            new ButtonBuilder()
                .setCustomId('queue_next')
                .setEmoji('▶️')
                .setStyle(ButtonStyle.Secondary)
                .setDisabled(page === totalPages),
            new ButtonBuilder()
                .setCustomId('queue_last')
                .setEmoji('⏭️')
                .setStyle(ButtonStyle.Secondary)
                .setDisabled(page === totalPages)
        );
        
        const response = await interaction.reply({ embeds: [embed], components: queue.size > pageSize ? [buttons] : [], fetchReply: true });
        
        if (queue.size <= pageSize) return;
        
        const collector = response.createMessageComponentCollector({
            filter: i => i.user.id === interaction.user.id,
            time: 120000
        });
        
        collector.on('collect', async i => {
            switch (i.customId) {
                case 'queue_first':
                    page = 1;
                    break;
                case 'queue_prev':
                    page = Math.max(1, page - 1);
                    break;
                case 'queue_next':
                    page = Math.min(totalPages, page + 1);
                    break;
                case 'queue_last':
                    page = totalPages;
                    break;
            }
            
            const newStart = (page - 1) * pageSize;
            const newEnd = newStart + pageSize;
            const newTracks = queue.slice(newStart, newEnd);
            
            const newEmbed = EmbedBuilder.from(embed)
                .spliceFields(1, 1, {
                    name: '📋 Up Next',
                    value: newTracks.map((track, i) => 
                        `**${newStart + i + 1}.** [${track.title.substring(0, 40)}${track.title.length > 40 ? '...' : ''}](${track.uri}) - \`${formatDuration(track.duration)}\``
                    ).join('\n')
                })
                .setFooter({ text: `Page ${page}/${totalPages} • ${queue.size} tracks in queue` });
            
            const newButtons = ActionRowBuilder.from(buttons);
            newButtons.components[0].setDisabled(page === 1);
            newButtons.components[1].setDisabled(page === 1);
            newButtons.components[2].setLabel(`${page}/${totalPages}`);
            newButtons.components[3].setDisabled(page === totalPages);
            newButtons.components[4].setDisabled(page === totalPages);
            
            await i.update({ embeds: [newEmbed], components: [newButtons] });
        });
        
        collector.on('end', () => {
            const disabledButtons = ActionRowBuilder.from(buttons);
            disabledButtons.components.forEach(btn => btn.setDisabled(true));
            interaction.editReply({ components: [disabledButtons] }).catch(() => {});
        });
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
