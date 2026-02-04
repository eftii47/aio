const { EmbedBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const Guild = require('../../models/Guild');
const config = require('../../config/config');

module.exports = {
    name: 'setleave',
    description: 'Configure leave/goodbye message settings',
    aliases: ['goodbye', 'leavemsg', 'setgoodbye'],
    category: 'settings',
    usage: '<setting> [value]',
    examples: [
        ',,setleave',
        ',,setleave enable',
        ',,setleave channel #goodbye',
        ',,setleave message Goodbye {user}!',
        ',,setleave embed on',
        ',,setleave color #ff0000',
        ',,setleave test'
    ],
    userPermissions: [PermissionFlagsBits.ManageGuild],
    cooldown: 5,
    
    async execute(client, message, args, guildSettings) {
        if (!args[0]) {
            return showLeaveSettings(message, guildSettings);
        }
        
        const setting = args[0].toLowerCase();
        const value = args.slice(1).join(' ');
        
        switch (setting) {
            case 'enable':
            case 'on':
                await updateLeave(message.guild.id, { 'leave.enabled': true });
                return message.reply({ embeds: [successEmbed('Leave messages enabled!')] });
                
            case 'disable':
            case 'off':
                await updateLeave(message.guild.id, { 'leave.enabled': false });
                return message.reply({ embeds: [successEmbed('Leave messages disabled!')] });
                
            case 'channel':
                const channel = message.mentions.channels.first() || 
                               message.guild.channels.cache.get(value);
                if (!channel) {
                    return message.reply({ embeds: [errorEmbed('Please mention a valid channel.')] });
                }
                if (channel.type !== ChannelType.GuildText) {
                    return message.reply({ embeds: [errorEmbed('Please select a text channel.')] });
                }
                await updateLeave(message.guild.id, { 'leave.channelId': channel.id });
                return message.reply({ embeds: [successEmbed(`Leave channel set to ${channel}`)] });
                
            case 'message':
            case 'msg':
                if (!value) {
                    return message.reply({ 
                        embeds: [errorEmbed('Please provide a message.\n\n**Variables:**\n`{user}` - User mention\n`{username}` - Username\n`{server}` - Server name\n`{membercount}` - Member count')] 
                    });
                }
                await updateLeave(message.guild.id, { 'leave.message': value });
                return message.reply({ embeds: [successEmbed('Leave message updated!')] });
                
            case 'embed':
                const embedEnabled = value.toLowerCase() === 'on' || value.toLowerCase() === 'enable' || value.toLowerCase() === 'true';
                await updateLeave(message.guild.id, { 'leave.embed': embedEnabled });
                return message.reply({ embeds: [successEmbed(`Embed mode ${embedEnabled ? 'enabled' : 'disabled'}!`)] });
                
            case 'color':
            case 'colour':
                const colorRegex = /^#?([A-Fa-f0-9]{6})$/;
                if (!colorRegex.test(value)) {
                    return message.reply({ embeds: [errorEmbed('Please provide a valid hex color (e.g., #ff0000).')] });
                }
                const color = value.startsWith('#') ? value : `#${value}`;
                await updateLeave(message.guild.id, { 'leave.embedColor': color });
                return message.reply({ embeds: [successEmbed(`Embed color set to \`${color}\``)] });
                
            case 'title':
                if (!value) {
                    return message.reply({ embeds: [errorEmbed('Please provide a title.')] });
                }
                await updateLeave(message.guild.id, { 'leave.embedTitle': value });
                return message.reply({ embeds: [successEmbed('Embed title updated!')] });
                
            case 'footer':
                if (!value) {
                    return message.reply({ embeds: [errorEmbed('Please provide footer text.')] });
                }
                await updateLeave(message.guild.id, { 'leave.embedFooter': value });
                return message.reply({ embeds: [successEmbed('Embed footer updated!')] });
                
            case 'image':
                await updateLeave(message.guild.id, { 'leave.embedImage': value || null });
                return message.reply({ embeds: [successEmbed(value ? 'Embed image set!' : 'Embed image removed!')] });
                
            case 'thumbnail':
                const thumbEnabled = value.toLowerCase() === 'on' || value.toLowerCase() === 'enable' || value.toLowerCase() === 'true' || value.toLowerCase() === 'user';
                await updateLeave(message.guild.id, { 'leave.embedThumbnail': thumbEnabled });
                return message.reply({ embeds: [successEmbed(`User avatar thumbnail ${thumbEnabled ? 'enabled' : 'disabled'}!`)] });
                
            case 'test':
                return testLeaveMessage(client, message, guildSettings);
                
            case 'reset':
                await updateLeave(message.guild.id, {
                    'leave.enabled': false,
                    'leave.channelId': null,
                    'leave.message': 'Goodbye {user}! We now have {membercount} members.',
                    'leave.embed': true,
                    'leave.embedColor': '#ff6b6b',
                    'leave.embedTitle': 'Member Left',
                    'leave.embedFooter': null,
                    'leave.embedImage': null,
                    'leave.embedThumbnail': true
                });
                return message.reply({ embeds: [successEmbed('Leave settings reset to defaults!')] });
                
            default:
                return message.reply({
                    embeds: [errorEmbed('Invalid setting! Use `,,setleave` to see all options.')]
                });
        }
    }
};

function showLeaveSettings(message, guildSettings) {
    const leave = guildSettings?.leave || {};
    
    const channelDisplay = leave.channelId 
        ? `<#${leave.channelId}>`
        : 'Not set';
    
    const embed = new EmbedBuilder()
        .setColor(config.colors.primary)
        .setTitle('👋 Leave Message Settings')
        .addFields(
            { name: 'Status', value: leave.enabled ? '✅ Enabled' : '❌ Disabled', inline: true },
            { name: 'Channel', value: channelDisplay, inline: true },
            { name: 'Embed Mode', value: leave.embed !== false ? '✅ On' : '❌ Off', inline: true },
            { 
                name: 'Message', 
                value: `\`\`\`${leave.message || 'Goodbye {user}! We now have {membercount} members.'}\`\`\``,
                inline: false
            },
            { name: 'Embed Color', value: `\`${leave.embedColor || '#ff6b6b'}\``, inline: true },
            { name: 'Embed Title', value: `\`${leave.embedTitle || 'Member Left'}\``, inline: true },
            { name: 'User Thumbnail', value: leave.embedThumbnail !== false ? '✅ On' : '❌ Off', inline: true }
        )
        .addFields({
            name: '📝 Commands',
            value: 
                '`,,setleave enable/disable` - Toggle leave messages\n' +
                '`,,setleave channel #channel` - Set leave channel\n' +
                '`,,setleave message <text>` - Set leave message\n' +
                '`,,setleave embed on/off` - Toggle embed mode\n' +
                '`,,setleave color #hex` - Set embed color\n' +
                '`,,setleave title <text>` - Set embed title\n' +
                '`,,setleave footer <text>` - Set embed footer\n' +
                '`,,setleave image <url>` - Set embed image\n' +
                '`,,setleave thumbnail on/off` - Toggle user avatar\n' +
                '`,,setleave test` - Preview leave message\n' +
                '`,,setleave reset` - Reset to defaults'
        })
        .addFields({
            name: '📌 Variables',
            value: '`{user}` - User mention\n`{username}` - Username\n`{tag}` - User tag\n`{server}` - Server name\n`{membercount}` - Member count'
        })
        .setFooter({ text: message.guild.name, iconURL: message.guild.iconURL() })
        .setTimestamp();
    
    return message.reply({ embeds: [embed] });
}

async function testLeaveMessage(client, message, guildSettings) {
    const leave = guildSettings?.leave || {};
    
    if (!leave.channelId) {
        return message.reply({ embeds: [errorEmbed('No leave channel set!')] });
    }
    
    const channel = message.guild.channels.cache.get(leave.channelId);
    if (!channel) {
        return message.reply({ embeds: [errorEmbed('Leave channel not found!')] });
    }
    
    const member = message.member;
    const leaveMessage = formatLeaveMessage(leave.message || 'Goodbye {user}! We now have {membercount} members.', member, message.guild);
    
    if (leave.embed !== false) {
        const embed = new EmbedBuilder()
            .setColor(leave.embedColor || '#ff6b6b')
            .setTitle(formatLeaveMessage(leave.embedTitle || 'Member Left', member, message.guild))
            .setDescription(leaveMessage);
        
        if (leave.embedThumbnail !== false) {
            embed.setThumbnail(member.user.displayAvatarURL({ size: 256 }));
        }
        
        if (leave.embedImage) {
            embed.setImage(leave.embedImage);
        }
        
        if (leave.embedFooter) {
            embed.setFooter({ text: formatLeaveMessage(leave.embedFooter, member, message.guild) });
        }
        
        embed.setTimestamp();
        
        await channel.send({ embeds: [embed] });
    } else {
        await channel.send(leaveMessage);
    }
    
    message.reply({ embeds: [successEmbed(`Test leave message sent to ${channel}!`)] });
}

function formatLeaveMessage(message, member, guild) {
    return message
        .replace(/{user}/gi, `<@${member.id}>`)
        .replace(/{username}/gi, member.user.username)
        .replace(/{tag}/gi, member.user.tag)
        .replace(/{server}/gi, guild.name)
        .replace(/{membercount}/gi, guild.memberCount.toString());
}

async function updateLeave(guildId, update) {
    return Guild.findOneAndUpdate(
        { guildId },
        update,
        { upsert: true, new: true }
    );
}

function successEmbed(description) {
    return new EmbedBuilder()
        .setColor(config.colors.success)
        .setDescription(`${config.emojis.success} ${description}`);
}

function errorEmbed(description) {
    return new EmbedBuilder()
        .setColor(config.colors.error)
        .setDescription(`${config.emojis.error} ${description}`);
}
