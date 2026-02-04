const { EmbedBuilder } = require('discord.js');
const config = require('../../config/config');

module.exports = {
    name: 'skip',
    description: 'Skip the current song',
    aliases: ['s', 'next'],
    category: 'music',
    usage: '[amount]',
    examples: [',,skip', ',,skip 3'],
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
        
        if (!player.queue.current) {
            return message.reply({
                embeds: [createErrorEmbed('There is no song to skip.')]
            });
        }
        
        const amount = parseInt(args[0]) || 1;
        
        if (amount > 1) {
            // Skip multiple songs
            for (let i = 0; i < amount - 1 && player.queue.size > 0; i++) {
                player.queue.remove(0);
            }
        }
        
        const skippedTrack = player.queue.current;
        player.stop();
        
        message.reply({
            embeds: [new EmbedBuilder()
                .setColor(config.colors.success)
                .setDescription(`${config.emojis.success} Skipped **[${skippedTrack.title}](${skippedTrack.uri})**${amount > 1 ? ` and ${amount - 1} more` : ''}`)
            ]
        });
    }
};

function createErrorEmbed(description) {
    return new EmbedBuilder()
        .setColor(config.colors.error)
        .setDescription(`${config.emojis.error} ${description}`);
}
