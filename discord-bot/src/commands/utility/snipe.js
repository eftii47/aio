const { EmbedBuilder } = require('discord.js');
const config = require('../../config/config');

module.exports = {
    name: 'snipe',
    description: 'Snipe the last deleted message in this channel',
    aliases: ['s'],
    category: 'utility',
    usage: '[index]',
    examples: [',,snipe', ',,snipe 2'],
    cooldown: 5,
    
    async execute(client, message, args, guildSettings) {
        const snipes = client.snipes.get(message.channel.id);
        
        if (!snipes || snipes.length === 0) {
            return message.reply({
                embeds: [createErrorEmbed('Nothing to snipe!')]
            });
        }
        
        const index = parseInt(args[0]) - 1 || 0;
        
        if (index < 0 || index >= snipes.length) {
            return message.reply({
                embeds: [createErrorEmbed(`Index must be between 1 and ${snipes.length}.`)]
            });
        }
        
        const snipe = snipes[index];
        
        const embed = new EmbedBuilder()
            .setColor(config.colors.primary)
            .setAuthor({ 
                name: snipe.author?.tag || 'Unknown User', 
                iconURL: snipe.author?.displayAvatarURL({ dynamic: true }) 
            })
            .setDescription(snipe.content || '*No text content*')
            .setFooter({ text: `${index + 1}/${snipes.length} • Deleted` })
            .setTimestamp(snipe.timestamp);
        
        if (snipe.attachments?.length > 0) {
            embed.setImage(snipe.attachments[0]);
            if (snipe.attachments.length > 1) {
                embed.addFields({
                    name: 'Attachments',
                    value: snipe.attachments.slice(1).join('\n').slice(0, 1024)
                });
            }
        }
        
        message.reply({ embeds: [embed] });
    }
};

function createErrorEmbed(description) {
    return new EmbedBuilder()
        .setColor(config.colors.error)
        .setDescription(`${config.emojis.error} ${description}`);
}
