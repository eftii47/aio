const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const ModLog = require('../../models/ModLog');
const Member = require('../../models/Member');
const config = require('../../config/config');

module.exports = {
    name: 'unmute',
    description: 'Unmute a member (remove timeout)',
    aliases: ['um', 'untimeout'],
    category: 'moderation',
    usage: '<user> [reason]',
    examples: [',,unmute @user'],
    userPermissions: [PermissionFlagsBits.ModerateMembers],
    botPermissions: [PermissionFlagsBits.ModerateMembers],
    cooldown: 5,
    
    async execute(client, message, args, guildSettings) {
        if (!args[0]) {
            return message.reply({
                embeds: [createErrorEmbed('Please specify a user to unmute.')]
            });
        }
        
        const target = message.mentions.members.first() || 
                       await message.guild.members.fetch(args[0]).catch(() => null);
        
        if (!target) {
            return message.reply({
                embeds: [createErrorEmbed('User not found.')]
            });
        }
        
        if (!target.isCommunicationDisabled()) {
            return message.reply({
                embeds: [createErrorEmbed('This user is not muted.')]
            });
        }
        
        const reason = args.slice(1).join(' ') || 'No reason provided';
        const caseCount = await ModLog.countDocuments({ guildId: message.guild.id });
        const caseId = caseCount + 1;
        
        try {
            await target.timeout(null, `${reason} | Unmuted by ${message.author.tag}`);
            
            await ModLog.create({
                guildId: message.guild.id,
                caseId: caseId,
                action: 'unmute',
                targetId: target.id,
                targetTag: target.user.tag,
                moderatorId: message.author.id,
                moderatorTag: message.author.tag,
                reason: reason
            });
            
            await Member.findOneAndUpdate(
                { odId: target.id, guildId: message.guild.id },
                { 
                    $set: {
                        'currentMute.active': false,
                        'currentMute.reason': null,
                        'currentMute.moderator': null,
                        'currentMute.expiresAt': null
                    }
                }
            );
            
            const embed = new EmbedBuilder()
                .setColor(config.colors.success)
                .setTitle(`${config.emojis.success} Member Unmuted`)
                .addFields(
                    { name: 'User', value: `${target.user.tag} (${target.id})`, inline: true },
                    { name: 'Moderator', value: message.author.tag, inline: true },
                    { name: 'Reason', value: reason },
                    { name: 'Case', value: `#${caseId}`, inline: true }
                )
                .setThumbnail(target.user.displayAvatarURL({ dynamic: true }))
                .setTimestamp();
            
            message.reply({ embeds: [embed] });
            
            // DM user
            target.send({
                embeds: [new EmbedBuilder()
                    .setColor(config.colors.success)
                    .setTitle(`Unmuted in ${message.guild.name}`)
                    .setDescription('You have been unmuted!')
                    .addFields({ name: 'Reason', value: reason })
                    .setTimestamp()
                ]
            }).catch(() => {});
            
            if (guildSettings?.logging?.modLog) {
                const logChannel = message.guild.channels.cache.get(guildSettings.logging.modLog);
                if (logChannel) logChannel.send({ embeds: [embed] }).catch(() => {});
            }
            
        } catch (error) {
            console.error('Unmute error:', error);
            message.reply({
                embeds: [createErrorEmbed('Failed to unmute the user.')]
            });
        }
    }
};

function createErrorEmbed(description) {
    return new EmbedBuilder()
        .setColor(config.colors.error)
        .setDescription(`${config.emojis.error} ${description}`);
}
