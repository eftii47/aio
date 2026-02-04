const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const config = require('../../config/config');

module.exports = {
    name: 'slowmode',
    description: 'Set slowmode for a channel',
    aliases: ['slow'],
    category: 'moderation',
    usage: '<seconds> [channel]',
    examples: [',,slowmode 5', ',,slowmode 0 #general'],
    userPermissions: [PermissionFlagsBits.ManageChannels],
    botPermissions: [PermissionFlagsBits.ManageChannels],
    cooldown: 5,
    
    async execute(client, message, args, guildSettings) {
        if (!args[0]) {
            return message.reply({
                embeds: [createErrorEmbed('Please specify slowmode duration in seconds (0-21600).')]
            });
        }
        
        const duration = parseInt(args[0]);
        
        if (isNaN(duration) || duration < 0 || duration > 21600) {
            return message.reply({
                embeds: [createErrorEmbed('Duration must be between 0 and 21600 seconds (6 hours).')]
            });
        }
        
        const channel = message.mentions.channels.first() || message.channel;
        
        try {
            await channel.setRateLimitPerUser(duration);
            
            let description;
            if (duration === 0) {
                description = `Slowmode has been disabled in ${channel}.`;
            } else {
                description = `Slowmode set to **${duration}** seconds in ${channel}.`;
            }
            
            const embed = new EmbedBuilder()
                .setColor(config.colors.success)
                .setDescription(`${config.emojis.success} ${description}`)
                .setTimestamp();
            
            message.reply({ embeds: [embed] });
            
        } catch (error) {
            console.error('Slowmode error:', error);
            message.reply({
                embeds: [createErrorEmbed('Failed to set slowmode.')]
            });
        }
    }
};

function createErrorEmbed(description) {
    return new EmbedBuilder()
        .setColor(config.colors.error)
        .setDescription(`${config.emojis.error} ${description}`);
}
