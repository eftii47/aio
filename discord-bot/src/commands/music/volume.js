const { EmbedBuilder } = require('discord.js');
const config = require('../../config/config');

module.exports = {
    name: 'volume',
    description: 'Set the volume',
    aliases: ['vol', 'v'],
    category: 'music',
    usage: '<0-150>',
    examples: [',,volume 50', ',,vol 100'],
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
        
        if (!args[0]) {
            return message.reply({
                embeds: [new EmbedBuilder()
                    .setColor(config.colors.primary)
                    .setDescription(`${config.emojis.music} Current volume: **${player.volume}%**`)
                ]
            });
        }
        
        const volume = parseInt(args[0]);
        
        if (isNaN(volume) || volume < 0 || volume > 150) {
            return message.reply({
                embeds: [createErrorEmbed('Volume must be between 0 and 150.')]
            });
        }
        
        player.setVolume(volume);
        
        let emoji = '🔊';
        if (volume === 0) emoji = '🔇';
        else if (volume < 50) emoji = '🔉';
        
        message.reply({
            embeds: [new EmbedBuilder()
                .setColor(config.colors.success)
                .setDescription(`${emoji} Volume set to **${volume}%**`)
            ]
        });
    }
};

function createErrorEmbed(description) {
    return new EmbedBuilder()
        .setColor(config.colors.error)
        .setDescription(`${config.emojis.error} ${description}`);
}
