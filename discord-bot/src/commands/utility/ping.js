const { EmbedBuilder } = require('discord.js');
const config = require('../../config/config');

module.exports = {
    name: 'ping',
    description: 'Check the bot\'s latency',
    aliases: ['latency', 'pong'],
    category: 'utility',
    usage: '',
    examples: [',,ping'],
    cooldown: 3,
    
    async execute(client, message, args, guildSettings) {
        const sent = await message.reply({
            embeds: [new EmbedBuilder()
                .setColor(config.colors.primary)
                .setDescription('🏓 Pinging...')
            ]
        });
        
        const roundtrip = sent.createdTimestamp - message.createdTimestamp;
        const wsLatency = client.ws.ping;
        
        let color = config.colors.success;
        let status = 'Excellent';
        
        if (roundtrip > 200 || wsLatency > 200) {
            color = config.colors.warning;
            status = 'Good';
        }
        if (roundtrip > 500 || wsLatency > 500) {
            color = config.colors.error;
            status = 'Poor';
        }
        
        const embed = new EmbedBuilder()
            .setColor(color)
            .setTitle('🏓 Pong!')
            .addFields(
                { name: '📡 Roundtrip', value: `\`${roundtrip}ms\``, inline: true },
                { name: '💓 WebSocket', value: `\`${wsLatency}ms\``, inline: true },
                { name: '📊 Status', value: status, inline: true }
            )
            .setTimestamp();
        
        sent.edit({ embeds: [embed] });
    }
};
