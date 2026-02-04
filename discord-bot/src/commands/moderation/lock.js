const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const config = require('../../config/config');

module.exports = {
    name: 'lock',
    description: 'Lock a channel',
    aliases: ['lockdown'],
    category: 'moderation',
    usage: '[channel] [reason]',
    examples: [',,lock', ',,lock #general Raid'],
    userPermissions: [PermissionFlagsBits.ManageChannels],
    botPermissions: [PermissionFlagsBits.ManageChannels],
    cooldown: 5,
    
    async execute(client, message, args, guildSettings) {
        const channel = message.mentions.channels.first() || message.channel;
        const reason = args.filter(a => !a.startsWith('<#')).join(' ') || 'No reason provided';
        
        try {
            await channel.permissionOverwrites.edit(message.guild.id, {
                SendMessages: false
            });
            
            const embed = new EmbedBuilder()
                .setColor(config.colors.error)
                .setTitle('🔒 Channel Locked')
                .setDescription(`${channel} has been locked.`)
                .addFields(
                    { name: 'Moderator', value: message.author.tag, inline: true },
                    { name: 'Reason', value: reason, inline: true }
                )
                .setTimestamp();
            
            message.reply({ embeds: [embed] });
            
            if (channel.id !== message.channel.id) {
                channel.send({ embeds: [embed] });
            }
            
        } catch (error) {
            console.error('Lock error:', error);
            message.reply({
                embeds: [createErrorEmbed('Failed to lock the channel.')]
            });
        }
    }
};

function createErrorEmbed(description) {
    return new EmbedBuilder()
        .setColor(config.colors.error)
        .setDescription(`${config.emojis.error} ${description}`);
}
