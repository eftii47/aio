const { EmbedBuilder } = require('discord.js');
const config = require('../../config/config');

module.exports = {
    name: 'play',
    description: 'Play a song or add it to the queue',
    aliases: ['p'],
    category: 'music',
    usage: '<song name or URL>',
    examples: [',,play never gonna give you up', ',,play https://youtube.com/...'],
    cooldown: 2,
    
    async execute(client, message, args, guildSettings) {
        const query = args.join(' ');
        
        if (!query) {
            return message.reply({
                embeds: [createErrorEmbed('Please provide a song name or URL.')]
            });
        }
        
        const { channel } = message.member.voice;
        
        if (!channel) {
            return message.reply({
                embeds: [createErrorEmbed('You must be in a voice channel to play music.')]
            });
        }
        
        if (!channel.permissionsFor(message.guild.members.me).has(['Connect', 'Speak'])) {
            return message.reply({
                embeds: [createErrorEmbed('I need permissions to join and speak in your voice channel.')]
            });
        }
        
        // Check DJ role
        if (guildSettings?.music?.djOnly && guildSettings?.music?.djRole) {
            if (!message.member.roles.cache.has(guildSettings.music.djRole) && 
                !message.member.permissions.has('ManageGuild')) {
                return message.reply({
                    embeds: [createErrorEmbed('You need the DJ role to use music commands.')]
                });
            }
        }
        
        const player = client.manager.create({
            guild: message.guild.id,
            voiceChannel: channel.id,
            textChannel: message.channel.id,
            selfDeafen: true,
            volume: guildSettings?.music?.defaultVolume || 100
        });
        
        if (player.state !== 'CONNECTED') {
            player.connect();
        }
        
        // Check if user is in the same voice channel
        if (player.voiceChannel !== channel.id) {
            return message.reply({
                embeds: [createErrorEmbed('You must be in the same voice channel as me.')]
            });
        }
        
        const loadingMsg = await message.reply({
            embeds: [new EmbedBuilder()
                .setColor(config.colors.primary)
                .setDescription(`${config.emojis.loading} Searching for **${query}**...`)
            ]
        });
        
        try {
            const res = await client.manager.search(query, message.author);
            
            if (res.loadType === 'LOAD_FAILED') {
                if (!player.queue.current) player.destroy();
                return loadingMsg.edit({
                    embeds: [createErrorEmbed('Failed to load the track.')]
                });
            }
            
            if (res.loadType === 'NO_MATCHES') {
                if (!player.queue.current) player.destroy();
                return loadingMsg.edit({
                    embeds: [createErrorEmbed('No results found.')]
                });
            }
            
            // Check queue size limit
            const maxQueue = guildSettings?.music?.maxQueueSize || 100;
            if (player.queue.size >= maxQueue) {
                return loadingMsg.edit({
                    embeds: [createErrorEmbed(`Queue is full! Maximum ${maxQueue} songs allowed.`)]
                });
            }
            
            if (res.loadType === 'PLAYLIST_LOADED') {
                const playlist = res.playlist;
                const tracks = res.tracks.slice(0, maxQueue - player.queue.size);
                
                for (const track of tracks) {
                    player.queue.add(track);
                }
                
                const embed = new EmbedBuilder()
                    .setColor(config.colors.success)
                    .setTitle(`${config.emojis.music} Playlist Added`)
                    .setDescription(`**[${playlist.name}](${query})**`)
                    .addFields(
                        { name: 'Songs Added', value: `${tracks.length}`, inline: true },
                        { name: 'Duration', value: formatDuration(playlist.duration), inline: true },
                        { name: 'Requested By', value: message.author.toString(), inline: true }
                    )
                    .setTimestamp();
                
                loadingMsg.edit({ embeds: [embed] });
                
            } else {
                const track = res.tracks[0];
                player.queue.add(track);
                
                if (player.queue.size > 1 || player.playing) {
                    const embed = new EmbedBuilder()
                        .setColor(config.colors.success)
                        .setTitle(`${config.emojis.music} Added to Queue`)
                        .setDescription(`**[${track.title}](${track.uri})**`)
                        .addFields(
                            { name: 'Duration', value: formatDuration(track.duration), inline: true },
                            { name: 'Position', value: `${player.queue.size}`, inline: true },
                            { name: 'Requested By', value: message.author.toString(), inline: true }
                        )
                        .setThumbnail(track.thumbnail)
                        .setTimestamp();
                    
                    loadingMsg.edit({ embeds: [embed] });
                } else {
                    loadingMsg.delete().catch(() => {});
                }
            }
            
            if (!player.playing && !player.paused && player.queue.size) {
                player.play();
            }
            
        } catch (error) {
            console.error('Play error:', error);
            loadingMsg.edit({
                embeds: [createErrorEmbed('An error occurred while trying to play the song.')]
            });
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

function createErrorEmbed(description) {
    return new EmbedBuilder()
        .setColor(config.colors.error)
        .setDescription(`${config.emojis.error} ${description}`);
}
