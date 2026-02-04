const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const Member = require('../../models/Member');
const config = require('../../config/config');

module.exports = {
    name: 'warnings',
    description: 'View warnings for a user',
    aliases: ['warns', 'warnlist', 'warninfo'],
    category: 'moderation',
    usage: '[user]',
    examples: [',,warnings @user', ',,warnings'],
    userPermissions: [PermissionFlagsBits.ModerateMembers],
    cooldown: 5,
    
    async execute(client, message, args, guildSettings) {
        const target = message.mentions.members.first() || 
                       (args[0] ? await message.guild.members.fetch(args[0]).catch(() => null) : null) ||
                       message.member;
        
        const memberData = await Member.findOne({ 
            odId: target.id, 
            guildId: message.guild.id 
        });
        
        if (!memberData || memberData.warnings.length === 0) {
            return message.reply({
                embeds: [new EmbedBuilder()
                    .setColor(config.colors.success)
                    .setDescription(`${config.emojis.success} **${target.user.tag}** has no warnings.`)
                ]
            });
        }
        
        const warnings = memberData.warnings.slice(-10).reverse(); // Last 10 warnings
        
        const embed = new EmbedBuilder()
            .setColor(config.colors.warning)
            .setTitle(`${config.emojis.warning} Warnings for ${target.user.tag}`)
            .setThumbnail(target.user.displayAvatarURL({ dynamic: true }))
            .setDescription(`Total Warnings: **${memberData.warnings.length}**`)
            .setFooter({ text: `Showing last ${warnings.length} warnings` })
            .setTimestamp();
        
        for (const warn of warnings) {
            const moderator = await client.users.fetch(warn.moderator).catch(() => null);
            embed.addFields({
                name: `ID: ${warn.id}`,
                value: `**Reason:** ${warn.reason}\n**Moderator:** ${moderator?.tag || 'Unknown'}\n**Date:** <t:${Math.floor(warn.timestamp.getTime() / 1000)}:R>`
            });
        }
        
        message.reply({ embeds: [embed] });
    }
};
