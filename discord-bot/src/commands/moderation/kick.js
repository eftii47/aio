const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const ModLog = require('../../models/ModLog');
const Member = require('../../models/Member');
const config = require('../../config/config');

module.exports = {
    name: 'kick',
    description: 'Kick a member from the server',
    aliases: ['k'],
    category: 'moderation',
    usage: '<user> [reason]',
    examples: [',,kick @user Breaking rules'],
    userPermissions: [PermissionFlagsBits.KickMembers],
    botPermissions: [PermissionFlagsBits.KickMembers],
    cooldown: 5,
    
    async execute(client, message, args, guildSettings) {
        if (!args[0]) {
            return message.reply({
                embeds: [createErrorEmbed('Please specify a user to kick.')]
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
                embeds: [createErrorEmbed('You cannot kick yourself.')]
            });
        }
        
        if (target.id === client.user.id) {
            return message.reply({
                embeds: [createErrorEmbed('I cannot kick myself.')]
            });
        }
        
        if (target.roles.highest.position >= message.member.roles.highest.position && 
            message.author.id !== message.guild.ownerId) {
            return message.reply({
                embeds: [createErrorEmbed('You cannot kick someone with equal or higher role.')]
            });
        }
        
        if (!target.kickable) {
            return message.reply({
                embeds: [createErrorEmbed('I cannot kick this user.')]
            });
        }
        
        const reason = args.slice(1).join(' ') || 'No reason provided';
        const caseCount = await ModLog.countDocuments({ guildId: message.guild.id });
        const caseId = caseCount + 1;
        
        // DM the user
        const dmEmbed = new EmbedBuilder()
            .setColor(config.colors.warning)
            .setTitle(`Kicked from ${message.guild.name}`)
            .addFields(
                { name: 'Reason', value: reason },
                { name: 'Moderator', value: message.author.tag }
            )
            .setTimestamp();
        
        await target.send({ embeds: [dmEmbed] }).catch(() => {});
        
        try {
            await target.kick(`${reason} | Kicked by ${message.author.tag}`);
            
            await ModLog.create({
                guildId: message.guild.id,
                caseId: caseId,
                action: 'kick',
                targetId: target.id,
                targetTag: target.user.tag,
                moderatorId: message.author.id,
                moderatorTag: message.author.tag,
                reason: reason
            });
            
            await Member.findOneAndUpdate(
                { odId: target.id, guildId: message.guild.id },
                { 
                    $push: { 
                        kicks: {
                            reason: reason,
                            moderator: message.author.id,
                            timestamp: new Date()
                        }
                    }
                },
                { upsert: true }
            );
            
            const embed = new EmbedBuilder()
                .setColor(config.colors.success)
                .setTitle(`${config.emojis.success} Member Kicked`)
                .addFields(
                    { name: 'User', value: `${target.user.tag} (${target.id})`, inline: true },
                    { name: 'Moderator', value: message.author.tag, inline: true },
                    { name: 'Reason', value: reason },
                    { name: 'Case', value: `#${caseId}`, inline: true }
                )
                .setThumbnail(target.user.displayAvatarURL({ dynamic: true }))
                .setTimestamp();
            
            message.reply({ embeds: [embed] });
            
            if (guildSettings?.logging?.modLog) {
                const logChannel = message.guild.channels.cache.get(guildSettings.logging.modLog);
                if (logChannel) logChannel.send({ embeds: [embed] }).catch(() => {});
            }
            
        } catch (error) {
            console.error('Kick error:', error);
            message.reply({
                embeds: [createErrorEmbed('Failed to kick the user.')]
            });
        }
    }
};

function createErrorEmbed(description) {
    return new EmbedBuilder()
        .setColor(config.colors.error)
        .setDescription(`${config.emojis.error} ${description}`);
}
