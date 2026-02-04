const { EmbedBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const Guild = require('../../models/Guild');
const config = require('../../config/config');

module.exports = {
    name: 'setlogs',
    description: 'Configure server logging',
    aliases: ['logs', 'logging', 'setlog'],
    category: 'settings',
    usage: '<type> <#channel/disable>',
    examples: [
        ',,setlogs all #logs',
        ',,setlogs messages #msg-logs',
        ',,setlogs moderation #mod-logs',
        ',,setlogs messages disable'
    ],
    userPermissions: [PermissionFlagsBits.ManageGuild],
    cooldown: 5,
    
    async execute(client, message, args, guildSettings) {
        if (!args[0]) {
            return showLogSettings(message, guildSettings);
        }
        
        const logType = args[0].toLowerCase();
        const channel = message.mentions.channels.first() || 
                       message.guild.channels.cache.get(args[1]);
        const disable = args[1]?.toLowerCase() === 'disable' || args[1]?.toLowerCase() === 'off';
        
        const logTypes = {
            'all': 'allLogs',
            'messages': 'messageLog',
            'message': 'messageLog',
            'members': 'memberLog',
            'member': 'memberLog',
            'server': 'serverLog',
            'voice': 'voiceLog',
            'moderation': 'modLog',
            'mod': 'modLog',
            'roles': 'roleLog',
            'role': 'roleLog',
            'channels': 'channelLog',
            'channel': 'channelLog',
            'joinleave': 'joinLeaveLog',
            'join': 'joinLeaveLog'
        };
        
        if (logType === 'enable') {
            await Guild.findOneAndUpdate(
                { guildId: message.guild.id },
                { 'logging.enabled': true },
                { upsert: true }
            );
            return message.reply({
                embeds: [successEmbed('Logging system enabled!')]
            });
        }
        
        if (logType === 'disable') {
            await Guild.findOneAndUpdate(
                { guildId: message.guild.id },
                { 'logging.enabled': false },
                { upsert: true }
            );
            return message.reply({
                embeds: [successEmbed('Logging system disabled!')]
            });
        }
        
        if (!logTypes[logType]) {
            return message.reply({
                embeds: [createErrorEmbed(
                    `Invalid log type! Available types:\n` +
                    `\`all\`, \`messages\`, \`members\`, \`server\`, \`voice\`, \`moderation\`, \`roles\`, \`channels\`, \`joinleave\``
                )]
            });
        }
        
        if (!channel && !disable) {
            return message.reply({
                embeds: [createErrorEmbed('Please mention a channel or use `disable`.')]
            });
        }
        
        if (channel && channel.type !== ChannelType.GuildText) {
            return message.reply({
                embeds: [createErrorEmbed('Please mention a text channel.')]
            });
        }
        
        const updateField = `logging.${logTypes[logType]}`;
        
        await Guild.findOneAndUpdate(
            { guildId: message.guild.id },
            { 
                [updateField]: disable ? null : channel.id,
                'logging.enabled': true
            },
            { upsert: true }
        );
        
        const typeDisplay = logType.charAt(0).toUpperCase() + logType.slice(1);
        
        message.reply({
            embeds: [successEmbed(
                disable 
                    ? `${typeDisplay} logging disabled!`
                    : `${typeDisplay} logs will be sent to ${channel}`
            )]
        });
    }
};

function showLogSettings(message, guildSettings) {
    const logging = guildSettings?.logging || {};
    
    const getChannelDisplay = (channelId) => {
        if (!channelId) return '❌ Not set';
        const channel = message.guild.channels.cache.get(channelId);
        return channel ? `✅ ${channel}` : '❌ Invalid channel';
    };
    
    const embed = new EmbedBuilder()
        .setColor(config.colors.primary)
        .setTitle('📝 Logging Settings')
        .addFields(
            { name: 'Status', value: logging.enabled ? '✅ Enabled' : '❌ Disabled', inline: true },
            { name: '\u200b', value: '\u200b', inline: true },
            { name: '\u200b', value: '\u200b', inline: true },
            { name: '📨 Messages', value: getChannelDisplay(logging.messageLog), inline: true },
            { name: '👥 Members', value: getChannelDisplay(logging.memberLog), inline: true },
            { name: '🏠 Server', value: getChannelDisplay(logging.serverLog), inline: true },
            { name: '🔊 Voice', value: getChannelDisplay(logging.voiceLog), inline: true },
            { name: '🔨 Moderation', value: getChannelDisplay(logging.modLog), inline: true },
            { name: '🎭 Roles', value: getChannelDisplay(logging.roleLog), inline: true },
            { name: '📁 Channels', value: getChannelDisplay(logging.channelLog), inline: true },
            { name: '👋 Join/Leave', value: getChannelDisplay(logging.joinLeaveLog), inline: true },
            { name: '📋 All Logs', value: getChannelDisplay(logging.allLogs), inline: true }
        )
        .addFields({
            name: '📝 Usage',
            value: 
                '`,,setlogs enable` - Enable logging\n' +
                '`,,setlogs disable` - Disable logging\n' +
                '`,,setlogs <type> #channel` - Set log channel\n' +
                '`,,setlogs <type> disable` - Disable specific log\n\n' +
                '**Types:** `all`, `messages`, `members`, `server`, `voice`, `moderation`, `roles`, `channels`, `joinleave`'
        })
        .setFooter({ text: message.guild.name, iconURL: message.guild.iconURL() })
        .setTimestamp();
    
    return message.reply({ embeds: [embed] });
}

function successEmbed(description) {
    return new EmbedBuilder()
        .setColor(config.colors.success)
        .setDescription(`${config.emojis.success} ${description}`);
}

function createErrorEmbed(description) {
    return new EmbedBuilder()
        .setColor(config.colors.error)
        .setDescription(`${config.emojis.error} ${description}`);
}
