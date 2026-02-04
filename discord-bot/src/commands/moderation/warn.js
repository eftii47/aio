const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const Member = require('../../models/Member');
const ModLog = require('../../models/ModLog');
const { v4: uuidv4 } = require('uuid');
const config = require('../../config/config');

module.exports = {
    name: 'warn',
    description: 'Warn a member',
    aliases: ['w'],
    category: 'moderation',
    usage: '<user> [reason]',
    examples: [',,warn @user Breaking rule #3'],
    userPermissions: [PermissionFlagsBits.ModerateMembers],
    cooldown: 5,
    
    async execute(client, message, args, guildSettings) {
        if (!args[0]) {
            return message.reply({
                embeds: [createErrorEmbed('Please specify a user to warn.')]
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
                embeds: [createErrorEmbed('You cannot warn yourself.')]
            });
        }
        
        if (target.id === client.user.id) {
            return message.reply({
                embeds: [createErrorEmbed('I cannot be warned.')]
            });
        }
        
        if (target.roles.highest.position >= message.member.roles.highest.position && 
            message.author.id !== message.guild.ownerId) {
            return message.reply({
                embeds: [createErrorEmbed('You cannot warn someone with equal or higher role.')]
            });
        }
        
        const reason = args.slice(1).join(' ') || 'No reason provided';
        const warnId = uuidv4().slice(0, 8);
        const caseCount = await ModLog.countDocuments({ guildId: message.guild.id });
        const caseId = caseCount + 1;
        
        // Update member warnings
        const memberData = await Member.findOneAndUpdate(
            { odId: target.id, guildId: message.guild.id },
            { 
                $push: { 
                    warnings: {
                        id: warnId,
                        reason: reason,
                        moderator: message.author.id,
                        timestamp: new Date()
                    }
                }
            },
            { upsert: true, new: true }
        );
        
        const warningCount = memberData.warnings.length;
        
        await ModLog.create({
            guildId: message.guild.id,
            caseId: caseId,
            action: 'warn',
            targetId: target.id,
            targetTag: target.user.tag,
            moderatorId: message.author.id,
            moderatorTag: message.author.tag,
            reason: reason
        });
        
        // DM the user
        target.send({
            embeds: [new EmbedBuilder()
                .setColor(config.colors.warning)
                .setTitle(`Warning in ${message.guild.name}`)
                .addFields(
                    { name: 'Reason', value: reason },
                    { name: 'Moderator', value: message.author.tag },
                    { name: 'Total Warnings', value: `${warningCount}` }
                )
                .setTimestamp()
            ]
        }).catch(() => {});
        
        const embed = new EmbedBuilder()
            .setColor(config.colors.warning)
            .setTitle(`${config.emojis.warning} Member Warned`)
            .addFields(
                { name: 'User', value: `${target.user.tag} (${target.id})`, inline: true },
                { name: 'Moderator', value: message.author.tag, inline: true },
                { name: 'Total Warnings', value: `${warningCount}`, inline: true },
                { name: 'Reason', value: reason },
                { name: 'Warning ID', value: warnId, inline: true },
                { name: 'Case', value: `#${caseId}`, inline: true }
            )
            .setThumbnail(target.user.displayAvatarURL({ dynamic: true }))
            .setTimestamp();
        
        message.reply({ embeds: [embed] });
        
        // Check warn threshold
        const threshold = guildSettings?.moderation?.warnThreshold || 3;
        const warnAction = guildSettings?.moderation?.warnAction || 'mute';
        
        if (warningCount >= threshold) {
            await handleWarnThreshold(client, message, target, warningCount, warnAction, guildSettings);
        }
        
        if (guildSettings?.logging?.modLog) {
            const logChannel = message.guild.channels.cache.get(guildSettings.logging.modLog);
            if (logChannel) logChannel.send({ embeds: [embed] }).catch(() => {});
        }
    }
};

async function handleWarnThreshold(client, message, target, warningCount, action, guildSettings) {
    let actionEmbed;
    
    switch (action) {
        case 'mute':
            if (target.moderatable) {
                const duration = 24 * 60 * 60 * 1000; // 24 hours
                await target.timeout(duration, `Reached ${warningCount} warnings`);
                
                actionEmbed = new EmbedBuilder()
                    .setColor(config.colors.error)
                    .setTitle('⚠️ Automatic Mute')
                    .setDescription(`${target} has been muted for 24 hours for reaching ${warningCount} warnings.`)
                    .setTimestamp();
            }
            break;
            
        case 'kick':
            if (target.kickable) {
                await target.kick(`Reached ${warningCount} warnings`);
                
                actionEmbed = new EmbedBuilder()
                    .setColor(config.colors.error)
                    .setTitle('⚠️ Automatic Kick')
                    .setDescription(`${target.user.tag} has been kicked for reaching ${warningCount} warnings.`)
                    .setTimestamp();
            }
            break;
            
        case 'ban':
            if (target.bannable) {
                await target.ban({ reason: `Reached ${warningCount} warnings` });
                
                actionEmbed = new EmbedBuilder()
                    .setColor(config.colors.error)
                    .setTitle('⚠️ Automatic Ban')
                    .setDescription(`${target.user.tag} has been banned for reaching ${warningCount} warnings.`)
                    .setTimestamp();
            }
            break;
    }
    
    if (actionEmbed) {
        message.channel.send({ embeds: [actionEmbed] });
    }
}

function createErrorEmbed(description) {
    return new EmbedBuilder()
        .setColor(config.colors.error)
        .setDescription(`${config.emojis.error} ${description}`);
}
