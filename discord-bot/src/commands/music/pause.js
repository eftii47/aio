const { EmbedBuilder } = require('discord.js');
const config = require('../../config/config');

module.exports = {
    name: 'pause',
    description: 'Pause the current song',
    aliases: [],
    category: 'music',
    usage: '',
    examples: [',,pause'],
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
        
        if (player.paused) {
            return message.reply({
                embeds: [createErrorEmbed('The music is already paused.')]
            });
        }
        
        player.pause(true);
        
        message.reply({
            embeds: [new EmbedBuilder()
                .setColor(config.colors.success)
                .setDescription(`${config.emojis.success} Paused the music.`)
            ]
        });
    }
};

function createErrorEmbed(description) {
    return new EmbedBuilder()
        .setColor(config.colors.error)
        .setDescription(`${config.emojis.error} ${description}`);
}
