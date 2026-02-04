const { EmbedBuilder } = require('discord.js');
const config = require('../../config/config');

module.exports = {
    name: 'shuffle',
    description: 'Shuffle the queue',
    aliases: ['mix'],
    category: 'music',
    usage: '',
    examples: [',,shuffle'],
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
        
        if (player.queue.size < 2) {
            return message.reply({
                embeds: [createErrorEmbed('Need at least 2 songs in queue to shuffle.')]
            });
        }
        
        player.queue.shuffle();
        
        message.reply({
            embeds: [new EmbedBuilder()
                .setColor(config.colors.success)
                .setDescription(`${config.emojis.success} Shuffled **${player.queue.size}** songs in the queue.`)
            ]
        });
    }
};

function createErrorEmbed(description) {
    return new EmbedBuilder()
        .setColor(config.colors.error)
        .setDescription(`${config.emojis.error} ${description}`);
}
