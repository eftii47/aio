const { EmbedBuilder } = require('discord.js');
const config = require('../../config/config');

module.exports = {
    name: 'loop',
    description: 'Toggle loop mode (off/track/queue)',
    aliases: ['repeat', 'l'],
    category: 'music',
    usage: '[off/track/queue]',
    examples: [',,loop', ',,loop track', ',,loop queue'],
    cooldown: 2,
    
    async execute(client, message, args, guildSettings) {
        const player = client.manager.get(message.guild.id);
        
        if (!player) {
            return message.reply({
                embeds: [createErrorEmbed('There is no music playing.')]
            });
        }
        
        const { channel } = message.member.voice;
        
        if (!channel || channel.id !== player.voiceChannel) {
            return message.reply({
                embeds: [createErrorEmbed('You must be in the same voice channel as me.')]
            });
        }
        
        const mode = args[0]?.toLowerCase();
        
        let loopMode, loopText, emoji;
        
        if (mode === 'off' || mode === 'disable') {
            player.setTrackRepeat(false);
            player.setQueueRepeat(false);
            loopMode = 'off';
            loopText = 'Loop disabled';
            emoji = '➡️';
        } else if (mode === 'track' || mode === 'song' || mode === 'current') {
            player.setTrackRepeat(true);
            player.setQueueRepeat(false);
            loopMode = 'track';
            loopText = 'Looping current track';
            emoji = '🔂';
        } else if (mode === 'queue' || mode === 'all') {
            player.setTrackRepeat(false);
            player.setQueueRepeat(true);
            loopMode = 'queue';
            loopText = 'Looping entire queue';
            emoji = '🔁';
        } else {
            // Cycle through modes
            if (!player.trackRepeat && !player.queueRepeat) {
                player.setTrackRepeat(true);
                loopMode = 'track';
                loopText = 'Looping current track';
                emoji = '🔂';
            } else if (player.trackRepeat) {
                player.setTrackRepeat(false);
                player.setQueueRepeat(true);
                loopMode = 'queue';
                loopText = 'Looping entire queue';
                emoji = '🔁';
            } else {
                player.setQueueRepeat(false);
                loopMode = 'off';
                loopText = 'Loop disabled';
                emoji = '➡️';
            }
        }
        
        message.reply({
            embeds: [new EmbedBuilder()
                .setColor(config.colors.success)
                .setDescription(`${emoji} ${loopText}`)
            ]
        });
    }
};

function createErrorEmbed(description) {
    return new EmbedBuilder()
        .setColor(config.colors.error)
        .setDescription(`${config.emojis.error} ${description}`);
}
