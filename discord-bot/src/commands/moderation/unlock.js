const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const config = require('../../config/config');

module.exports = {
    name: 'unlock',
    description: 'Unlock a channel',
    aliases: [],
    category: 'moderation',
    usage: '[channel]',
    examples: [',,unlock', ',,unlock #general'],
    userPermissions: [PermissionFlagsBits.ManageChannels],
    botPermissions: [PermissionFlagsBits.ManageChannels],
    cooldown: 5,
    
    async execute(client, message, args, guildSettings) {
        const channel = message.mentions.channels.first() || message.channel;
        
        try {
            await channel.permissionOverwrites.edit(message.guild.id, {
                SendMessages: null
            });
            
            const embed = new EmbedBuilder()
                .setColor(config.colors.success)
                .setTitle('🔓 Channel Unlocked')
                .setDescription(`${channel} has been unlocked.`)
                .addFields(
                    { name: 'Moderator', value: message.author.tag, inline: true }
                )
                .setTimestamp();
            
            message.reply({ embeds: [embed] });
            
            if (channel.id !== message.channel.id) {
                channel.send({ embeds: [embed] });
            }
            
        } catch (error) {
            console.error('Unlock error:', error);
            message.reply({
                embeds: [createErrorEmbed('Failed to unlock the channel.')]
            });
        }
    }
};

function createErrorEmbed(description) {
    return new EmbedBuilder()
        .setColor(config.colors.error)
        .setDescription(`${config.emojis.error} ${description}`);
}
