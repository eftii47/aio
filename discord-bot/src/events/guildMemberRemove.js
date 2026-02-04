const { EmbedBuilder } = require('discord.js');
const Guild = require('../models/Guild');
const Member = require('../models/Member');
const config = require('../config/config');

module.exports = {
    name: 'guildMemberRemove',
    async execute(client, member) {
        // Get guild settings
        const guildSettings = await Guild.findOne({ guildId: member.guild.id });
        if (!guildSettings) return;
        
        // Handle Leave Message
        if (guildSettings.leave?.enabled && guildSettings.leave?.channel) {
            const channel = member.guild.channels.cache.get(guildSettings.leave.channel);
            if (channel) {
                const message = parseVariables(guildSettings.leave.message || '{user} has left the server.', member);
                
                if (guildSettings.leave.embedEnabled) {
                    const embed = new EmbedBuilder()
                        .setColor(config.colors.error)
                        .setDescription(message)
                        .setThumbnail(member.user.displayAvatarURL({ dynamic: true }))
                        .setTimestamp();
                    
                    channel.send({ embeds: [embed] });
                } else {
                    channel.send(message);
                }
            }
        }
        
        // Save sticky roles
        if (guildSettings.stickyRoles?.enabled) {
            const rolesToSave = member.roles.cache
                .filter(role => 
                    role.id !== member.guild.id && 
                    guildSettings.stickyRoles.roles.includes(role.id)
                )
                .map(role => role.id);
            
            if (rolesToSave.length > 0) {
                await Member.findOneAndUpdate(
                    { odId: member.id, guildId: member.guild.id },
                    { savedRoles: rolesToSave },
                    { upsert: true }
                );
            }
        }
        
        // Update inviter stats
        const memberData = await Member.findOne({ 
            odId: member.id, 
            guildId: member.guild.id 
        });
        
        if (memberData?.invitedBy) {
            await Member.findOneAndUpdate(
                { odId: memberData.invitedBy, guildId: member.guild.id },
                { $inc: { 'invites.left': 1 } }
            );
        }
        
        // Log member leave
        if (guildSettings.logging?.memberLog || guildSettings.logging?.joinLeaveLog) {
            const logChannel = member.guild.channels.cache.get(
                guildSettings.logging.joinLeaveLog || guildSettings.logging.memberLog
            );
            
            if (logChannel) {
                const joinDate = member.joinedAt 
                    ? Math.floor(member.joinedTimestamp / 1000) 
                    : 'Unknown';
                
                const roles = member.roles.cache
                    .filter(r => r.id !== member.guild.id)
                    .map(r => r.toString())
                    .join(', ') || 'None';
                
                const embed = new EmbedBuilder()
                    .setColor(config.colors.error)
                    .setTitle('Member Left')
                    .setThumbnail(member.user.displayAvatarURL({ dynamic: true }))
                    .addFields(
                        { name: 'User', value: `${member.user.tag} (${member.id})`, inline: true },
                        { name: 'Joined', value: joinDate !== 'Unknown' ? `<t:${joinDate}:R>` : 'Unknown', inline: true },
                        { name: 'Member Count', value: `${member.guild.memberCount}`, inline: true },
                        { name: 'Roles', value: roles.length > 1024 ? roles.slice(0, 1020) + '...' : roles }
                    )
                    .setFooter({ text: `ID: ${member.id}` })
                    .setTimestamp();
                
                logChannel.send({ embeds: [embed] });
            }
        }
    }
};

function parseVariables(text, member) {
    return text
        .replace(/{user}/g, member.user.tag)
        .replace(/{username}/g, member.user.username)
        .replace(/{usertag}/g, member.user.tag)
        .replace(/{userid}/g, member.id)
        .replace(/{server}/g, member.guild.name)
        .replace(/{serverid}/g, member.guild.id)
        .replace(/{membercount}/g, member.guild.memberCount.toString());
}
