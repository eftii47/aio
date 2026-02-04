const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('play')
        .setDescription('Play a song or add it to the queue')
        .addStringOption(option =>
            option.setName('query')
                .setDescription('Song name or URL')
                .setRequired(true)),
    
    async execute(interaction, client) {
        const query = interaction.options.getString('query');
        const { channel } = interaction.member.voice;
        
        if (!channel) {
            return interaction.reply({ content: '❌ You must be in a voice channel to use this command!', ephemeral: true });
        }
        
        if (interaction.guild.members.me.voice.channel && channel.id !== interaction.guild.members.me.voice.channel.id) {
            return interaction.reply({ content: '❌ You must be in the same voice channel as me!', ephemeral: true });
        }
        
        await interaction.deferReply();
        
        try {
            const player = client.manager.create({
                guild: interaction.guild.id,
                voiceChannel: channel.id,
                textChannel: interaction.channel.id,
                selfDeafen: true
            });
            
            if (player.state !== 'CONNECTED') {
                player.connect();
            }
            
            const result = await client.manager.search(query, interaction.user);
            
            if (result.loadType === 'LOAD_FAILED') {
                return interaction.editReply('❌ Failed to load track.');
            }
            
            if (result.loadType === 'NO_MATCHES') {
                return interaction.editReply('❌ No results found.');
            }
            
            if (result.loadType === 'PLAYLIST_LOADED') {
                const playlist = result.playlist;
                
                for (const track of result.tracks) {
                    player.queue.add(track);
                }
                
                const embed = new EmbedBuilder()
                    .setColor('#5865F2')
                    .setTitle('📋 Playlist Added')
                    .setDescription(`Added **${result.tracks.length}** tracks from **${playlist.name}**`)
                    .setTimestamp();
                
                if (!player.playing && !player.paused && player.queue.totalSize === result.tracks.length) {
                    player.play();
                }
                
                return interaction.editReply({ embeds: [embed] });
            }
            
            const track = result.tracks[0];
            player.queue.add(track);
            
            const embed = new EmbedBuilder()
                .setColor('#5865F2')
                .setTitle(player.playing ? '🎵 Added to Queue' : '🎵 Now Playing')
                .setDescription(`[${track.title}](${track.uri})`)
                .addFields(
                    { name: 'Duration', value: formatDuration(track.duration), inline: true },
                    { name: 'Author', value: track.author || 'Unknown', inline: true },
                    { name: 'Requested By', value: `${interaction.user}`, inline: true }
                )
                .setThumbnail(track.thumbnail || null)
                .setTimestamp();
            
            if (player.playing) {
                embed.addFields({ name: 'Position in Queue', value: `#${player.queue.size}`, inline: true });
            }
            
            if (!player.playing && !player.paused && !player.queue.size) {
                player.play();
            }
            
            return interaction.editReply({ embeds: [embed] });
            
        } catch (error) {
            console.error(error);
            return interaction.editReply('❌ An error occurred while processing your request.');
        }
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
