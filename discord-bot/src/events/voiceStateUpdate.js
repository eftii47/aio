const { EmbedBuilder } = require('discord.js');
const Guild = require('../models/Guild');
const config = require('../config/config');

module.exports = {
    name: 'voiceStateUpdate',
    async execute(client, oldState, newState) {
        const guildSettings = await Guild.findOne({ guildId: newState.guild.id });
        if (!guildSettings) return;
        
        const member = newState.member;
        
        // Auto VC Role
        if (guildSettings.autoVcRole?.enabled && guildSettings.autoVcRole?.roles?.length > 0) {
            await handleAutoVcRole(oldState, newState, guildSettings);
        }
        
        // Voice Logging
        if (guildSettings.logging?.enabled && 
            (guildSettings.logging.voiceLog || guildSettings.logging.allLogs)) {
            await logVoiceActivity(client, oldState, newState, guildSettings);
        }
    }
};

async function handleAutoVcRole(oldState, newState, guildSettings) {
    const member = newState.member || oldState.member;
    if (!member) return;
    
    // User joined a voice channel
    if (!oldState.channelId && newState.channelId) {
        const vcRoleConfig = guildSettings.autoVcRole.roles.find(
            r => r.channelId === newState.channelId || !r.channelId
        );
        
        if (vcRoleConfig) {
            const role = newState.guild.roles.cache.get(vcRoleConfig.roleId);
            if (role && role.position < newState.guild.members.me.roles.highest.position) {
                await member.roles.add(role).catch(() => {});
            }
        }
    }
    
    // User left a voice channel
    if (oldState.channelId && !newState.channelId) {
        const vcRoleConfig = guildSettings.autoVcRole.roles.find(
            r => r.channelId === oldState.channelId || !r.channelId
        );
        
        if (vcRoleConfig) {
            const role = oldState.guild.roles.cache.get(vcRoleConfig.roleId);
            if (role && member.roles.cache.has(role.id)) {
                await member.roles.remove(role).catch(() => {});
            }
        }
    }
    
    // User switched channels
    if (oldState.channelId && newState.channelId && oldState.channelId !== newState.channelId) {
        // Remove old role
        const oldConfig = guildSettings.autoVcRole.roles.find(
            r => r.channelId === oldState.channelId
        );
        
        if (oldConfig) {
            const oldRole = oldState.guild.roles.cache.get(oldConfig.roleId);
            if (oldRole && member.roles.cache.has(oldRole.id)) {
                await member.roles.remove(oldRole).catch(() => {});
            }
        }
        
        // Add new role
        const newConfig = guildSettings.autoVcRole.roles.find(
            r => r.channelId === newState.channelId
        );
        
        if (newConfig) {
            const newRole = newState.guild.roles.cache.get(newConfig.roleId);
            if (newRole && newRole.position < newState.guild.members.me.roles.highest.position) {
                await member.roles.add(newRole).catch(() => {});
            }
        }
    }
}

async function logVoiceActivity(client, oldState, newState, guildSettings) {
    const logChannel = newState.guild.channels.cache.get(
        guildSettings.logging.voiceLog || guildSettings.logging.allLogs
    );
    if (!logChannel) return;
    
    const member = newState.member || oldState.member;
    if (!member) return;
    
    let embed = null;
    
    // User joined voice channel
    if (!oldState.channelId && newState.channelId) {
        embed = new EmbedBuilder()
            .setColor(config.colors.success)
            .setTitle('Voice Channel Joined')
            .setThumbnail(member.user.displayAvatarURL({ dynamic: true }))
            .addFields(
                { name: 'User', value: `${member.user.tag} (${member.id})`, inline: true },
                { name: 'Channel', value: `${newState.channel} (${newState.channel.name})`, inline: true }
            )
            .setTimestamp();
    }
    
    // User left voice channel
    else if (oldState.channelId && !newState.channelId) {
        embed = new EmbedBuilder()
            .setColor(config.colors.error)
            .setTitle('Voice Channel Left')
            .setThumbnail(member.user.displayAvatarURL({ dynamic: true }))
            .addFields(
                { name: 'User', value: `${member.user.tag} (${member.id})`, inline: true },
                { name: 'Channel', value: `${oldState.channel?.name || 'Unknown'}`, inline: true }
            )
            .setTimestamp();
    }
    
    // User switched channels
    else if (oldState.channelId && newState.channelId && oldState.channelId !== newState.channelId) {
        embed = new EmbedBuilder()
            .setColor(config.colors.info)
            .setTitle('Voice Channel Switched')
            .setThumbnail(member.user.displayAvatarURL({ dynamic: true }))
            .addFields(
                { name: 'User', value: `${member.user.tag} (${member.id})`, inline: false },
                { name: 'From', value: oldState.channel?.name || 'Unknown', inline: true },
                { name: 'To', value: newState.channel?.name || 'Unknown', inline: true }
            )
            .setTimestamp();
    }
    
    // User muted/deafened
    else if (oldState.channelId === newState.channelId) {
        // Server mute
        if (!oldState.serverMute && newState.serverMute) {
            embed = new EmbedBuilder()
                .setColor(config.colors.warning)
                .setTitle('Member Server Muted')
                .addFields(
                    { name: 'User', value: `${member.user.tag}`, inline: true },
                    { name: 'Channel', value: newState.channel?.name || 'Unknown', inline: true }
                )
                .setTimestamp();
        }
        else if (oldState.serverMute && !newState.serverMute) {
            embed = new EmbedBuilder()
                .setColor(config.colors.success)
                .setTitle('Member Server Unmuted')
                .addFields(
                    { name: 'User', value: `${member.user.tag}`, inline: true },
                    { name: 'Channel', value: newState.channel?.name || 'Unknown', inline: true }
                )
                .setTimestamp();
        }
        // Server deafen
        else if (!oldState.serverDeaf && newState.serverDeaf) {
            embed = new EmbedBuilder()
                .setColor(config.colors.warning)
                .setTitle('Member Server Deafened')
                .addFields(
                    { name: 'User', value: `${member.user.tag}`, inline: true },
                    { name: 'Channel', value: newState.channel?.name || 'Unknown', inline: true }
                )
                .setTimestamp();
        }
        else if (oldState.serverDeaf && !newState.serverDeaf) {
            embed = new EmbedBuilder()
                .setColor(config.colors.success)
                .setTitle('Member Server Undeafened')
                .addFields(
                    { name: 'User', value: `${member.user.tag}`, inline: true },
                    { name: 'Channel', value: newState.channel?.name || 'Unknown', inline: true }
                )
                .setTimestamp();
        }
    }
    
    if (embed) {
        logChannel.send({ embeds: [embed] }).catch(() => {});
    }
}
