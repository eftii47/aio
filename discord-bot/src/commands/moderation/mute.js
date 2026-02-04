const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const ModLog = require('../../models/ModLog');
const Member = require('../../models/Member');
const Guild = require('../../models/Guild');
const ms = require('ms');
const config = require('../../config/config');

module.exports = {
    name: 'mute',
    description: 'Mute a member (timeout)',
    aliases: ['m', 'timeout'],
    category: 'moderation',
    usage: '<user> <duration> [reason]',
    examples: [',,mute @user 1h Spamming', ',,mute @user 30m Being annoying'],
    userPermissions: [PermissionFlagsBits.ModerateMembers],
    botPermissions: [PermissionFlagsBits.ModerateMembers],
    cooldown: 5,
    
    async execute(client, message, args, guildSettings) {
        if (!args[0]) {
            return message.reply({
                embeds: [createErrorEmbed('Please specify a user to mute.')]
            });
        }
        
        const target = message.mentions.members.first() || 
                       await message.guild.members.fetch(args[0]).catch(() => null);
        
        if (!target) {
            return message.reply({
                embeds: [createErrorEmbed('User not found.')]
            });
        }
        
        if (!args[1]) {
            return message.reply({
                embeds: [createErrorEmbed('Please specify a duration (e.g., 1h, 30m, 1d).')]
            });
        }
        
        const duration = ms(args[1]);
        if (!duration || duration < 1000 || duration > 28 * 24 * 60 * 60 * 1000) {
            return message.reply({
                embeds: [createErrorEmbed('Invalid duration. Use formats like: 10s, 5m, 1h, 1d. Max: 28 days.')]
            });
        }
        
        if (target.id === message.author.id) {
            return message.reply({
                embeds: [createErrorEmbed('You cannot mute yourself.')]
            });
        }
        
        if (target.roles.highest.position >= message.member.roles.highest.position && 
            message.author.id !== message.guild.ownerId) {
            return message.reply({
                embeds: [createErrorEmbed('You cannot mute someone with equal or higher role.')]
            });
        }
        
        if (!target.moderatable) {
            return message.reply({
                embeds: [createErrorEmbed('I cannot mute this user.')]
            });
        }
        
        const reason = args.slice(2).join(' ') || 'No reason provided';
        const caseCount = await ModLog.countDocuments({ guildId: message.guild.id });
        const caseId = caseCount + 1;
        
        // DM the user
        const dmEmbed = new EmbedBuilder()
            .setColor(config.colors.warning)
            .setTitle(`Muted in ${message.guild.name}`)
            .addFields(
                { name: 'Duration', value: ms(duration, { long: true }) },
                { name: 'Reason', value: reason },
                { name: 'Moderator', value: message.author.tag }
            )
            .setTimestamp();
        
        await target.send({ embeds: [dmEmbed] }).catch(() => {});
        
        try {
            await target.timeout(duration, `${reason} | Muted by ${message.author.tag}`);
            
            await ModLog.create({
                guildId: message.guild.id,
                caseId: caseId,
                action: 'mute',
                targetId: target.id,
                targetTag: target.user.tag,
                moderatorId: message.author.id,
                moderatorTag: message.author.tag,
                reason: reason,
                duration: duration
            });
            
            await Member.findOneAndUpdate(
                { odId: target.id, guildId: message.guild.id },
                { 
                    $push: { 
                        mutes: {
                            reason: reason,
                            moderator: message.author.id,
                            duration: duration,
                            expiresAt: new Date(Date.now() + duration),
                            timestamp: new Date()
                        }
                    },
                    $set: {
                        'currentMute.active': true,
                        'currentMute.reason': reason,
                        'currentMute.moderator': message.author.id,
                        'currentMute.expiresAt': new Date(Date.now() + duration)
                    }
                },
                { upsert: true }
            );
            
            const embed = new EmbedBuilder()
                .setColor(config.colors.success)
                .setTitle(`${config.emojis.success} Member Muted`)
                .addFields(
                    { name: 'User', value: `${target.user.tag} (${target.id})`, inline: true },
                    { name: 'Moderator', value: message.author.tag, inline: true },
                    { name: 'Duration', value: ms(duration, { long: true }), inline: true },
                    { name: 'Reason', value: reason },
                    { name: 'Case', value: `#${caseId}`, inline: true },
                    { name: 'Expires', value: `<t:${Math.floor((Date.now() + duration) / 1000)}:R>`, inline: true }
                )
                .setThumbnail(target.user.displayAvatarURL({ dynamic: true }))
                .setTimestamp();
            
            message.reply({ embeds: [embed] });
            
            if (guildSettings?.logging?.modLog) {
                const logChannel = message.guild.channels.cache.get(guildSettings.logging.modLog);
                if (logChannel) logChannel.send({ embeds: [embed] }).catch(() => {});
            }
            
        } catch (error) {
            console.error('Mute error:', error);
            message.reply({
                embeds: [createErrorEmbed('Failed to mute the user.')]
            });
        }
    }
};

function createErrorEmbed(description) {
    return new EmbedBuilder()
        .setColor(config.colors.error)
        .setDescription(`${config.emojis.error} ${description}`);
}
