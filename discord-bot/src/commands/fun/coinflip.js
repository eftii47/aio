const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const config = require('../../config/config');

module.exports = {
    name: 'coinflip',
    description: 'Flip a coin',
    aliases: ['coin', 'flip', 'cf'],
    category: 'fun',
    usage: '[heads/tails]',
    examples: [',,coinflip', ',,coinflip heads'],
    cooldown: 3,
    
    async execute(client, message, args, guildSettings) {
        const choice = args[0]?.toLowerCase();
        const result = Math.random() < 0.5 ? 'heads' : 'tails';
        const emoji = result === 'heads' ? '🪙' : '💿';
        
        let description = `The coin landed on **${result}**! ${emoji}`;
        let color = config.colors.primary;
        
        if (choice === 'heads' || choice === 'tails') {
            if (choice === result) {
                description = `${emoji} The coin landed on **${result}**!\n\n🎉 You guessed correctly!`;
                color = config.colors.success;
            } else {
                description = `${emoji} The coin landed on **${result}**!\n\n😢 You guessed wrong!`;
                color = config.colors.error;
            }
        }
        
        const embed = new EmbedBuilder()
            .setColor(color)
            .setTitle('🪙 Coin Flip')
            .setDescription(description)
            .setFooter({ text: `Flipped by ${message.author.tag}`, iconURL: message.author.displayAvatarURL() })
            .setTimestamp();
        
        message.reply({ embeds: [embed] });
    }
};
