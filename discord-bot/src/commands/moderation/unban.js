const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const ModLog = require('../../models/ModLog');
const config = require('../../config/config');

module.exports = {
    name: 'unban',
    description: 'Unban a user from the server',
    aliases: ['ub'],
    category: 'moderation',
    usage: '<userId> [reason]',
    examples: [',,unban 123456789 Appeal accepted'],
    userPermissions: [PermissionFlagsBits.BanMembers],
    botPermissions: [PermissionFlagsBits.BanMembers],
    cooldown: 5,
    
    async execute(client, message, args, guildSettings) {
        if (!args[0]) {
            return message.reply({
                embeds: [createErrorEmbed('Please provide a user ID to unban.')]
            });
        }
        
        const userId = args[0].replace(/[<@!>]/g, '');
        const reason = args.slice(1).join(' ') || 'No reason provided';
        
        // Check if user is banned
        const bans = await message.guild.bans.fetch();
        const bannedUser = bans.get(userId);
        
        if (!bannedUser) {
            return message.reply({
                embeds: [createErrorEmbed('This user is not banned.')]
            });
        }
        
        // Get next case ID
        const caseCount = await ModLog.countDocuments({ guildId: message.guild.id });
        const caseId = caseCount + 1;
        
        try {
            await message.guild.members.unban(userId, `${reason} | Unbanned by ${message.author.tag}`);
            
            // Log to database
            await ModLog.create({
                guildId: message.guild.id,
                caseId: caseId,
                action: 'unban',
                targetId: bannedUser.user.id,
                targetTag: bannedUser.user.tag,
                moderatorId: message.author.id,
                moderatorTag: message.author.tag,
                reason: reason
            });
            
            const embed = new EmbedBuilder()
                .setColor(config.colors.success)
                .setTitle(`${config.emojis.success} User Unbanned`)
                .addFields(
                    { name: 'User', value: `${bannedUser.user.tag} (${bannedUser.user.id})`, inline: true },
                    { name: 'Moderator', value: message.author.tag, inline: true },
                    { name: 'Reason', value: reason },
                    { name: 'Case', value: `#${caseId}`, inline: true }
                )
                .setThumbnail(bannedUser.user.displayAvatarURL({ dynamic: true }))
                .setTimestamp();
            
            message.reply({ embeds: [embed] });
            
            // Log to mod channel
            if (guildSettings?.logging?.modLog) {
                const logChannel = message.guild.channels.cache.get(guildSettings.logging.modLog);
                if (logChannel) logChannel.send({ embeds: [embed] }).catch(() => {});
            }
            
        } catch (error) {
            console.error('Unban error:', error);
            message.reply({
                embeds: [createErrorEmbed('Failed to unban the user.')]
            });
        }
    }
};

function createErrorEmbed(description) {
    return new EmbedBuilder()
        .setColor(config.colors.error)
        .setDescription(`${config.emojis.error} ${description}`);
}
