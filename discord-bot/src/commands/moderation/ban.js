const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const ModLog = require('../../models/ModLog');
const Member = require('../../models/Member');
const config = require('../../config/config');

module.exports = {
    name: 'ban',
    description: 'Ban a member from the server',
    aliases: ['b'],
    category: 'moderation',
    usage: '<user> [reason] [--days=<1-7>]',
    examples: [',,ban @user Spamming', ',,ban @user Breaking rules --days=7'],
    userPermissions: [PermissionFlagsBits.BanMembers],
    botPermissions: [PermissionFlagsBits.BanMembers],
    cooldown: 5,
    
    async execute(client, message, args, guildSettings) {
        if (!args[0]) {
            return message.reply({
                embeds: [createErrorEmbed('Please specify a user to ban.')]
            });
        }
        
        // Parse user
        const target = message.mentions.members.first() || 
                       await message.guild.members.fetch(args[0]).catch(() => null);
        
        if (!target) {
            return message.reply({
                embeds: [createErrorEmbed('User not found.')]
            });
        }
        
        // Check if user can be banned
        if (target.id === message.author.id) {
            return message.reply({
                embeds: [createErrorEmbed('You cannot ban yourself.')]
            });
        }
        
        if (target.id === client.user.id) {
            return message.reply({
                embeds: [createErrorEmbed('I cannot ban myself.')]
            });
        }
        
        if (target.id === message.guild.ownerId) {
            return message.reply({
                embeds: [createErrorEmbed('You cannot ban the server owner.')]
            });
        }
        
        if (target.roles.highest.position >= message.member.roles.highest.position && 
            message.author.id !== message.guild.ownerId) {
            return message.reply({
                embeds: [createErrorEmbed('You cannot ban someone with equal or higher role.')]
            });
        }
        
        if (!target.bannable) {
            return message.reply({
                embeds: [createErrorEmbed('I cannot ban this user. They may have a higher role than me.')]
            });
        }
        
        // Parse reason and delete days
        let deleteDays = 0;
        let reason = args.slice(1).join(' ');
        
        const daysMatch = reason.match(/--days=(\d+)/i);
        if (daysMatch) {
            deleteDays = Math.min(7, Math.max(0, parseInt(daysMatch[1])));
            reason = reason.replace(/--days=\d+/i, '').trim();
        }
        
        if (!reason) reason = 'No reason provided';
        
        // Get next case ID
        const caseCount = await ModLog.countDocuments({ guildId: message.guild.id });
        const caseId = caseCount + 1;
        
        // DM the user
        const dmEmbed = new EmbedBuilder()
            .setColor(config.colors.error)
            .setTitle(`Banned from ${message.guild.name}`)
            .addFields(
                { name: 'Reason', value: reason },
                { name: 'Moderator', value: message.author.tag }
            )
            .setTimestamp();
        
        await target.send({ embeds: [dmEmbed] }).catch(() => {});
        
        // Ban the user
        try {
            await target.ban({ 
                deleteMessageDays: deleteDays, 
                reason: `${reason} | Banned by ${message.author.tag}` 
            });
            
            // Log to database
            await ModLog.create({
                guildId: message.guild.id,
                caseId: caseId,
                action: 'ban',
                targetId: target.id,
                targetTag: target.user.tag,
                moderatorId: message.author.id,
                moderatorTag: message.author.tag,
                reason: reason
            });
            
            // Update member record
            await Member.findOneAndUpdate(
                { odId: target.id, guildId: message.guild.id },
                { 
                    $push: { 
                        bans: {
                            reason: reason,
                            moderator: message.author.id,
                            timestamp: new Date()
                        }
                    }
                },
                { upsert: true }
            );
            
            // Success embed
            const embed = new EmbedBuilder()
                .setColor(config.colors.success)
                .setTitle(`${config.emojis.success} Member Banned`)
                .addFields(
                    { name: 'User', value: `${target.user.tag} (${target.id})`, inline: true },
                    { name: 'Moderator', value: message.author.tag, inline: true },
                    { name: 'Reason', value: reason },
                    { name: 'Case', value: `#${caseId}`, inline: true }
                )
                .setThumbnail(target.user.displayAvatarURL({ dynamic: true }))
                .setTimestamp();
            
            if (deleteDays > 0) {
                embed.addFields({ name: 'Messages Deleted', value: `Last ${deleteDays} days`, inline: true });
            }
            
            message.reply({ embeds: [embed] });
            
            // Log to mod log channel
            await logToModChannel(message.guild, guildSettings, embed);
            
        } catch (error) {
            console.error('Ban error:', error);
            message.reply({
                embeds: [createErrorEmbed('Failed to ban the user.')]
            });
        }
    }
};

function createErrorEmbed(description) {
    return new EmbedBuilder()
        .setColor(config.colors.error)
        .setDescription(`${config.emojis.error} ${description}`);
}

async function logToModChannel(guild, guildSettings, embed) {
    if (guildSettings?.logging?.modLog || guildSettings?.moderation?.modLogChannel) {
        const logChannel = guild.channels.cache.get(
            guildSettings.logging?.modLog || guildSettings.moderation?.modLogChannel
        );
        if (logChannel) {
            logChannel.send({ embeds: [embed] }).catch(() => {});
        }
    }
}
