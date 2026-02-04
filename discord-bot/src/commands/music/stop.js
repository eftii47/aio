const { EmbedBuilder } = require('discord.js');
const config = require('../../config/config');

module.exports = {
    name: 'stop',
    description: 'Stop the music and clear the queue',
    aliases: ['leave', 'disconnect', 'dc'],
    category: 'music',
    usage: '',
    examples: [',,stop'],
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
        
        player.destroy();
        
        message.reply({
            embeds: [new EmbedBuilder()
                .setColor(config.colors.success)
                .setDescription(`${config.emojis.success} Stopped the music and left the channel.`)
            ]
        });
    }
};

function createErrorEmbed(description) {
    return new EmbedBuilder()
        .setColor(config.colors.error)
        .setDescription(`${config.emojis.error} ${description}`);
}
