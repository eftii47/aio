const { EmbedBuilder } = require('discord.js');
const config = require('../../config/config');

module.exports = {
    name: 'roll',
    description: 'Roll dice',
    aliases: ['dice', 'r'],
    category: 'fun',
    usage: '[dice notation: NdS]',
    examples: [',,roll', ',,roll 2d6', ',,roll 1d20'],
    cooldown: 3,
    
    async execute(client, message, args, guildSettings) {
        let notation = args[0] || '1d6';
        
        // Parse dice notation (NdS format)
        const match = notation.match(/^(\d+)?d(\d+)$/i);
        
        if (!match) {
            notation = '1d6';
        }
        
        const parsed = notation.match(/^(\d+)?d(\d+)$/i);
        const count = Math.min(parseInt(parsed?.[1]) || 1, 100);
        const sides = Math.min(parseInt(parsed?.[2]) || 6, 1000);
        
        const rolls = [];
        let total = 0;
        
        for (let i = 0; i < count; i++) {
            const roll = Math.floor(Math.random() * sides) + 1;
            rolls.push(roll);
            total += roll;
        }
        
        const embed = new EmbedBuilder()
            .setColor(config.colors.primary)
            .setTitle('🎲 Dice Roll')
            .addFields(
                { name: 'Dice', value: `${count}d${sides}`, inline: true },
                { name: 'Total', value: `**${total}**`, inline: true }
            )
            .setFooter({ text: `Rolled by ${message.author.tag}`, iconURL: message.author.displayAvatarURL() })
            .setTimestamp();
        
        if (count <= 20) {
            embed.addFields({ 
                name: 'Rolls', 
                value: rolls.map((r, i) => `Die ${i + 1}: **${r}**`).join('\n') 
            });
        } else {
            embed.addFields({ 
                name: 'Rolls', 
                value: `[${rolls.join(', ')}]`.slice(0, 1024) 
            });
        }
        
        message.reply({ embeds: [embed] });
    }
};
