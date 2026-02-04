const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const ModLog = require('../../models/ModLog');
const config = require('../../config/config');

module.exports = {
    name: 'softban',
    description: 'Softban a user (ban and immediately unban to delete messages)',
    aliases: ['sb'],
    category: 'moderation',
    usage: '<user> [reason]',
    examples: [',,softban @user Spamming'],
    userPermissions: [PermissionFlagsBits.BanMembers],
    botPermissions: [PermissionFlagsBits.BanMembers],
    cooldown: 5,
    
    async execute(client, message, args, guildSettings) {
        if (!args[0]) {
            return message.reply({
                embeds: [createErrorEmbed('Please specify a user to softban.')]
            });
        }
        
        const target = message.mentions.members.first() || 
                       await message.guild.members.fetch(args[0]).catch(() => null);
        
        if (!target) {
            return message.reply({
                embeds: [createErrorEmbed('User not found.')]
            });
        }
        
        if (target.id === message.author.id) {
            return message.reply({
                embeds: [createErrorEmbed('You cannot softban yourself.')]
            });
        }
        
        if (!target.bannable) {
            return message.reply({
                embeds: [createErrorEmbed('I cannot softban this user.')]
            });
        }
        
        const reason = args.slice(1).join(' ') || 'No reason provided';
        const caseCount = await ModLog.countDocuments({ guildId: message.guild.id });
        const caseId = caseCount + 1;
        
        // DM user
        await target.send({
            embeds: [new EmbedBuilder()
                .setColor(config.colors.warning)
                .setTitle(`Softbanned from ${message.guild.name}`)
                .setDescription('You have been softbanned. You can rejoin immediately.')
                .addFields(
                    { name: 'Reason', value: reason },
                    { name: 'Moderator', value: message.author.tag }
                )
                .setTimestamp()
            ]
        }).catch(() => {});
        
        try {
            await target.ban({ deleteMessageDays: 7, reason: `Softban: ${reason}` });
            await message.guild.members.unban(target.id, 'Softban complete');
            
            await ModLog.create({
                guildId: message.guild.id,
                caseId: caseId,
                action: 'softban',
                targetId: target.id,
                targetTag: target.user.tag,
                moderatorId: message.author.id,
                moderatorTag: message.author.tag,
                reason: reason
            });
            
            const embed = new EmbedBuilder()
                .setColor(config.colors.success)
                .setTitle(`${config.emojis.success} Member Softbanned`)
                .addFields(
                    { name: 'User', value: `${target.user.tag} (${target.id})`, inline: true },
                    { name: 'Moderator', value: message.author.tag, inline: true },
                    { name: 'Reason', value: reason },
                    { name: 'Case', value: `#${caseId}`, inline: true }
                )
                .setDescription('User was banned and immediately unbanned to delete their messages.')
                .setThumbnail(target.user.displayAvatarURL({ dynamic: true }))
                .setTimestamp();
            
            message.reply({ embeds: [embed] });
            
        } catch (error) {
            console.error('Softban error:', error);
            message.reply({
                embeds: [createErrorEmbed('Failed to softban the user.')]
            });
        }
    }
};

function createErrorEmbed(description) {
    return new EmbedBuilder()
        .setColor(config.colors.error)
        .setDescription(`${config.emojis.error} ${description}`);
}
