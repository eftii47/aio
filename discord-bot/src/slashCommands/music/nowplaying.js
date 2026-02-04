const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('nowplaying')
        .setDescription('Show the currently playing song'),
    
    async execute(interaction, client) {
        const player = client.manager.get(interaction.guild.id);
        
        if (!player || !player.queue.current) {
            return interaction.reply({ content: '❌ Nothing is playing right now.', ephemeral: true });
        }
        
        const track = player.queue.current;
        const position = player.position;
        const duration = track.duration;
        
        const progressBar = createProgressBar(position, duration, 15);
        
        const embed = new EmbedBuilder()
            .setColor('#5865F2')
            .setTitle('🎵 Now Playing')
            .setDescription(`**[${track.title}](${track.uri})**`)
            .addFields(
                { name: 'Author', value: track.author || 'Unknown', inline: true },
                { name: 'Requested By', value: `${track.requester}`, inline: true },
                { name: 'Volume', value: `${player.volume}%`, inline: true },
                { name: 'Progress', value: `\`${formatDuration(position)}\` ${progressBar} \`${formatDuration(duration)}\`` }
            )
            .setThumbnail(track.thumbnail || null)
            .setTimestamp();
        
        // Add loop status
        if (player.trackRepeat) {
            embed.addFields({ name: '🔁 Loop', value: 'Track', inline: true });
        } else if (player.queueRepeat) {
            embed.addFields({ name: '🔁 Loop', value: 'Queue', inline: true });
        }
        
        // Add queue info
        if (player.queue.size > 0) {
            embed.addFields({ name: '📋 Up Next', value: `${player.queue.size} track(s) in queue`, inline: true });
        }
        
        // Create control buttons
        const buttons = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId('np_previous')
                .setEmoji('⏮️')
                .setStyle(ButtonStyle.Secondary),
            new ButtonBuilder()
                .setCustomId('np_playpause')
                .setEmoji(player.paused ? '▶️' : '⏸️')
                .setStyle(player.paused ? ButtonStyle.Success : ButtonStyle.Secondary),
            new ButtonBuilder()
                .setCustomId('np_stop')
                .setEmoji('⏹️')
                .setStyle(ButtonStyle.Danger),
            new ButtonBuilder()
                .setCustomId('np_skip')
                .setEmoji('⏭️')
                .setStyle(ButtonStyle.Secondary),
            new ButtonBuilder()
                .setCustomId('np_loop')
                .setEmoji('🔁')
                .setStyle(player.trackRepeat || player.queueRepeat ? ButtonStyle.Primary : ButtonStyle.Secondary)
        );
        
        const response = await interaction.reply({ embeds: [embed], components: [buttons], fetchReply: true });
        
        const collector = response.createMessageComponentCollector({
            filter: i => {
                if (!i.member.voice.channel || i.member.voice.channel.id !== player.voiceChannel) {
                    i.reply({ content: '❌ You must be in the same voice channel!', ephemeral: true });
                    return false;
                }
                return true;
            },
            time: 120000
        });
        
        collector.on('collect', async i => {
            const currentPlayer = client.manager.get(interaction.guild.id);
            if (!currentPlayer) {
                await i.update({ components: [] });
                collector.stop();
                return;
            }
            
            switch (i.customId) {
                case 'np_playpause':
                    currentPlayer.pause(!currentPlayer.paused);
                    buttons.components[1].setEmoji(currentPlayer.paused ? '▶️' : '⏸️');
                    buttons.components[1].setStyle(currentPlayer.paused ? ButtonStyle.Success : ButtonStyle.Secondary);
                    break;
                case 'np_stop':
                    currentPlayer.destroy();
                    await i.update({ content: '⏹️ Stopped the music.', embeds: [], components: [] });
                    collector.stop();
                    return;
                case 'np_skip':
                    currentPlayer.stop();
                    await i.reply({ content: '⏭️ Skipped!', ephemeral: true });
                    break;
                case 'np_previous':
                    if (currentPlayer.queue.previous) {
                        currentPlayer.queue.unshift(currentPlayer.queue.previous);
                        currentPlayer.stop();
                        await i.reply({ content: '⏮️ Playing previous track!', ephemeral: true });
                    } else {
                        await i.reply({ content: '❌ No previous track available.', ephemeral: true });
                    }
                    break;
                case 'np_loop':
                    if (!currentPlayer.trackRepeat && !currentPlayer.queueRepeat) {
                        currentPlayer.setTrackRepeat(true);
                        buttons.components[4].setStyle(ButtonStyle.Primary);
                        await i.reply({ content: '🔁 Now looping the current track.', ephemeral: true });
                    } else if (currentPlayer.trackRepeat) {
                        currentPlayer.setTrackRepeat(false);
                        currentPlayer.setQueueRepeat(true);
                        await i.reply({ content: '🔁 Now looping the queue.', ephemeral: true });
                    } else {
                        currentPlayer.setQueueRepeat(false);
                        buttons.components[4].setStyle(ButtonStyle.Secondary);
                        await i.reply({ content: '🔁 Loop disabled.', ephemeral: true });
                    }
                    break;
            }
            
            if (i.customId !== 'np_stop' && !i.replied) {
                await i.update({ components: [buttons] });
            }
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

function createProgressBar(current, total, size = 15) {
    const progress = Math.round((current / total) * size);
    const empty = size - progress;
    
    const filled = '▓'.repeat(progress);
    const unfilled = '░'.repeat(empty);
    
    return filled + unfilled;
}
