const { EmbedBuilder } = require('discord.js');

module.exports = {
    async handleButton(client, interaction, args) {
        const action = args[0];
        const player = client.manager.get(interaction.guild.id);
        
        if (!player) {
            return interaction.reply({
                content: '❌ Nothing is playing right now.',
                ephemeral: true
            });
        }
        
        const { channel } = interaction.member.voice;
        
        if (!channel || channel.id !== player.voiceChannel) {
            return interaction.reply({
                content: '❌ You must be in the same voice channel as me.',
                ephemeral: true
            });
        }
        
        switch (action) {
            case 'pause':
            case 'resume':
                player.pause(!player.paused);
                await interaction.reply({
                    content: player.paused ? '⏸️ Paused the music.' : '▶️ Resumed the music.',
                    ephemeral: true
                });
                break;
                
            case 'skip':
                player.stop();
                await interaction.reply({
                    content: '⏭️ Skipped to the next track.',
                    ephemeral: true
                });
                break;
                
            case 'stop':
                player.destroy();
                await interaction.reply({
                    content: '⏹️ Stopped the music and cleared the queue.',
                    ephemeral: true
                });
                break;
                
            case 'shuffle':
                player.queue.shuffle();
                await interaction.reply({
                    content: '🔀 Shuffled the queue.',
                    ephemeral: true
                });
                break;
                
            case 'loop':
                const loopMode = args[1];
                if (loopMode === 'track') {
                    player.setTrackRepeat(!player.trackRepeat);
                    await interaction.reply({
                        content: player.trackRepeat ? '🔂 Now looping the current track.' : '➡️ Track loop disabled.',
                        ephemeral: true
                    });
                } else if (loopMode === 'queue') {
                    player.setQueueRepeat(!player.queueRepeat);
                    await interaction.reply({
                        content: player.queueRepeat ? '🔁 Now looping the queue.' : '➡️ Queue loop disabled.',
                        ephemeral: true
                    });
                }
                break;
                
            case 'volume':
                const volumeChange = args[1];
                let newVolume = player.volume;
                
                if (volumeChange === 'up') {
                    newVolume = Math.min(150, player.volume + 10);
                } else if (volumeChange === 'down') {
                    newVolume = Math.max(0, player.volume - 10);
                }
                
                player.setVolume(newVolume);
                await interaction.reply({
                    content: `🔊 Volume set to ${newVolume}%`,
                    ephemeral: true
                });
                break;
                
            case 'queue':
                // Show queue
                if (player.queue.size === 0) {
                    return interaction.reply({
                        content: '📭 The queue is empty.',
                        ephemeral: true
                    });
                }
                
                const queueEmbed = new EmbedBuilder()
                    .setColor('#5865F2')
                    .setTitle('🎵 Queue')
                    .setDescription(
                        player.queue.slice(0, 10).map((track, i) => 
                            `**${i + 1}.** [${track.title.substring(0, 40)}](${track.uri})`
                        ).join('\n')
                    )
                    .setFooter({ text: `${player.queue.size} tracks in queue` });
                
                await interaction.reply({ embeds: [queueEmbed], ephemeral: true });
                break;
        }
    }
};
