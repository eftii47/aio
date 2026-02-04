const { EmbedBuilder, PermissionFlagsBits, ActionRowBuilder, StringSelectMenuBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const Guild = require('../../models/Guild');
const config = require('../../config/config');

module.exports = {
    name: 'automod',
    description: 'Configure auto-moderation settings',
    aliases: ['automoderation', 'am'],
    category: 'settings',
    usage: '<setting> <value>',
    examples: [
        ',,automod',
        ',,automod enable',
        ',,automod antilinks on',
        ',,automod antispam on',
        ',,automod badwords add f**k',
        ',,automod whitelist #general'
    ],
    userPermissions: [PermissionFlagsBits.ManageGuild],
    cooldown: 5,
    
    async execute(client, message, args, guildSettings) {
        if (!args[0]) {
            return showAutoModPanel(message, guildSettings);
        }
        
        const setting = args[0].toLowerCase();
        const value = args[1]?.toLowerCase();
        
        switch (setting) {
            case 'enable':
            case 'on':
                await updateAutoMod(message.guild.id, { 'automod.enabled': true });
                return message.reply({ embeds: [successEmbed('Auto-moderation enabled!')] });
                
            case 'disable':
            case 'off':
                await updateAutoMod(message.guild.id, { 'automod.enabled': false });
                return message.reply({ embeds: [successEmbed('Auto-moderation disabled!')] });
                
            case 'antilinks':
            case 'links':
                return handleToggle(message, 'antiLinks', value);
                
            case 'antispam':
            case 'spam':
                return handleToggle(message, 'antiSpam', value);
                
            case 'anticaps':
            case 'caps':
                return handleToggle(message, 'antiCaps', value);
                
            case 'antimention':
            case 'mentions':
                return handleToggle(message, 'antiMassMention', value);
                
            case 'antiinvite':
            case 'invites':
                return handleToggle(message, 'antiInvite', value);
                
            case 'badwords':
            case 'words':
                return handleBadWords(message, args.slice(1), guildSettings);
                
            case 'whitelist':
            case 'wl':
                return handleWhitelist(message, args.slice(1), guildSettings);
                
            case 'warnthreshold':
            case 'warns':
                return handleWarnThreshold(message, value);
                
            case 'action':
            case 'punishment':
                return handleAction(message, value);
                
            default:
                return message.reply({
                    embeds: [errorEmbed(
                        'Invalid setting! Use `,,automod` to see all settings.'
                    )]
                });
        }
    }
};

async function showAutoModPanel(message, guildSettings) {
    const am = guildSettings?.automod || {};
    
    const statusEmoji = (enabled) => enabled ? '✅' : '❌';
    
    const embed = new EmbedBuilder()
        .setColor(config.colors.primary)
        .setTitle('🛡️ Auto-Moderation Settings')
        .setDescription(`Status: ${am.enabled ? '✅ **Enabled**' : '❌ **Disabled**'}`)
        .addFields(
            { 
                name: '🔗 Anti-Links', 
                value: `${statusEmoji(am.antiLinks)} ${am.antiLinks ? 'Enabled' : 'Disabled'}`, 
                inline: true 
            },
            { 
                name: '📨 Anti-Spam', 
                value: `${statusEmoji(am.antiSpam)} ${am.antiSpam ? 'Enabled' : 'Disabled'}`, 
                inline: true 
            },
            { 
                name: '🔠 Anti-Caps', 
                value: `${statusEmoji(am.antiCaps)} ${am.antiCaps ? 'Enabled' : 'Disabled'}`, 
                inline: true 
            },
            { 
                name: '📢 Anti-Mentions', 
                value: `${statusEmoji(am.antiMassMention)} ${am.antiMassMention ? 'Enabled' : 'Disabled'}`, 
                inline: true 
            },
            { 
                name: '📩 Anti-Invite', 
                value: `${statusEmoji(am.antiInvite)} ${am.antiInvite ? 'Enabled' : 'Disabled'}`, 
                inline: true 
            },
            { 
                name: '⚠️ Warn Threshold', 
                value: `\`${am.warnThreshold || 3}\` warns`, 
                inline: true 
            },
            { 
                name: '🔨 Action', 
                value: `\`${am.action || 'mute'}\``, 
                inline: true 
            },
            { 
                name: '🚫 Bad Words', 
                value: `\`${am.badWords?.length || 0}\` words`, 
                inline: true 
            },
            { 
                name: '✅ Whitelisted', 
                value: `\`${am.whitelistedChannels?.length || 0}\` channels\n\`${am.whitelistedRoles?.length || 0}\` roles`, 
                inline: true 
            }
        )
        .addFields({
            name: '📝 Commands',
            value: 
                '`,,automod enable/disable` - Toggle automod\n' +
                '`,,automod antilinks on/off` - Toggle anti-links\n' +
                '`,,automod antispam on/off` - Toggle anti-spam\n' +
                '`,,automod anticaps on/off` - Toggle anti-caps\n' +
                '`,,automod antimention on/off` - Toggle anti-mentions\n' +
                '`,,automod antiinvite on/off` - Toggle anti-invite\n' +
                '`,,automod badwords add/remove/list <word>` - Manage bad words\n' +
                '`,,automod whitelist add/remove #channel/@role` - Manage whitelist\n' +
                '`,,automod warnthreshold <number>` - Set warn threshold\n' +
                '`,,automod action <mute/kick/ban>` - Set punishment'
        })
        .setFooter({ text: message.guild.name, iconURL: message.guild.iconURL() })
        .setTimestamp();
    
    const row = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('automod_toggle')
                .setLabel(am.enabled ? 'Disable' : 'Enable')
                .setStyle(am.enabled ? ButtonStyle.Danger : ButtonStyle.Success)
                .setEmoji(am.enabled ? '❌' : '✅')
        );
    
    message.reply({ embeds: [embed], components: [row] });
}

async function handleToggle(message, setting, value) {
    if (!value || !['on', 'off', 'enable', 'disable'].includes(value)) {
        return message.reply({
            embeds: [errorEmbed('Please specify `on` or `off`.')]
        });
    }
    
    const enabled = value === 'on' || value === 'enable';
    
    await updateAutoMod(message.guild.id, { [`automod.${setting}`]: enabled });
    
    const settingNames = {
        antiLinks: 'Anti-Links',
        antiSpam: 'Anti-Spam',
        antiCaps: 'Anti-Caps',
        antiMassMention: 'Anti-Mass Mention',
        antiInvite: 'Anti-Invite'
    };
    
    message.reply({
        embeds: [successEmbed(`${settingNames[setting]} ${enabled ? 'enabled' : 'disabled'}!`)]
    });
}

async function handleBadWords(message, args, guildSettings) {
    const action = args[0]?.toLowerCase();
    const word = args.slice(1).join(' ').toLowerCase();
    
    if (!action || !['add', 'remove', 'list', 'clear'].includes(action)) {
        return message.reply({
            embeds: [errorEmbed('Please specify `add`, `remove`, `list`, or `clear`.')]
        });
    }
    
    const currentWords = guildSettings?.automod?.badWords || [];
    
    switch (action) {
        case 'list':
            if (currentWords.length === 0) {
                return message.reply({ embeds: [errorEmbed('No bad words configured.')] });
            }
            const wordList = currentWords.map(w => `\`${w}\``).join(', ');
            return message.reply({
                embeds: [new EmbedBuilder()
                    .setColor(config.colors.primary)
                    .setTitle('🚫 Bad Words List')
                    .setDescription(wordList.length > 4000 ? wordList.substring(0, 4000) + '...' : wordList)
                ]
            });
            
        case 'add':
            if (!word) {
                return message.reply({ embeds: [errorEmbed('Please specify a word to add.')] });
            }
            if (currentWords.includes(word)) {
                return message.reply({ embeds: [errorEmbed('That word is already in the list.')] });
            }
            await updateAutoMod(message.guild.id, { 
                $push: { 'automod.badWords': word }
            });
            return message.reply({ embeds: [successEmbed(`Added \`${word}\` to bad words list.`)] });
            
        case 'remove':
            if (!word) {
                return message.reply({ embeds: [errorEmbed('Please specify a word to remove.')] });
            }
            if (!currentWords.includes(word)) {
                return message.reply({ embeds: [errorEmbed('That word is not in the list.')] });
            }
            await updateAutoMod(message.guild.id, { 
                $pull: { 'automod.badWords': word }
            });
            return message.reply({ embeds: [successEmbed(`Removed \`${word}\` from bad words list.`)] });
            
        case 'clear':
            await updateAutoMod(message.guild.id, { 'automod.badWords': [] });
            return message.reply({ embeds: [successEmbed('Cleared all bad words.')] });
    }
}

async function handleWhitelist(message, args, guildSettings) {
    const action = args[0]?.toLowerCase();
    
    if (!action || !['add', 'remove', 'list', 'clear'].includes(action)) {
        return message.reply({
            embeds: [errorEmbed('Please specify `add`, `remove`, `list`, or `clear`.')]
        });
    }
    
    const channel = message.mentions.channels.first();
    const role = message.mentions.roles.first();
    
    const whitelistedChannels = guildSettings?.automod?.whitelistedChannels || [];
    const whitelistedRoles = guildSettings?.automod?.whitelistedRoles || [];
    
    switch (action) {
        case 'list':
            const channels = whitelistedChannels.map(id => {
                const ch = message.guild.channels.cache.get(id);
                return ch ? `${ch}` : `Unknown (${id})`;
            }).join('\n') || 'None';
            
            const roles = whitelistedRoles.map(id => {
                const r = message.guild.roles.cache.get(id);
                return r ? `${r}` : `Unknown (${id})`;
            }).join('\n') || 'None';
            
            return message.reply({
                embeds: [new EmbedBuilder()
                    .setColor(config.colors.primary)
                    .setTitle('✅ Whitelist')
                    .addFields(
                        { name: '📁 Channels', value: channels, inline: true },
                        { name: '🎭 Roles', value: roles, inline: true }
                    )
                ]
            });
            
        case 'add':
            if (channel) {
                if (whitelistedChannels.includes(channel.id)) {
                    return message.reply({ embeds: [errorEmbed('Channel already whitelisted.')] });
                }
                await updateAutoMod(message.guild.id, {
                    $push: { 'automod.whitelistedChannels': channel.id }
                });
                return message.reply({ embeds: [successEmbed(`Whitelisted ${channel}`)] });
            }
            if (role) {
                if (whitelistedRoles.includes(role.id)) {
                    return message.reply({ embeds: [errorEmbed('Role already whitelisted.')] });
                }
                await updateAutoMod(message.guild.id, {
                    $push: { 'automod.whitelistedRoles': role.id }
                });
                return message.reply({ embeds: [successEmbed(`Whitelisted ${role}`)] });
            }
            return message.reply({ embeds: [errorEmbed('Please mention a channel or role.')] });
            
        case 'remove':
            if (channel) {
                if (!whitelistedChannels.includes(channel.id)) {
                    return message.reply({ embeds: [errorEmbed('Channel not in whitelist.')] });
                }
                await updateAutoMod(message.guild.id, {
                    $pull: { 'automod.whitelistedChannels': channel.id }
                });
                return message.reply({ embeds: [successEmbed(`Removed ${channel} from whitelist`)] });
            }
            if (role) {
                if (!whitelistedRoles.includes(role.id)) {
                    return message.reply({ embeds: [errorEmbed('Role not in whitelist.')] });
                }
                await updateAutoMod(message.guild.id, {
                    $pull: { 'automod.whitelistedRoles': role.id }
                });
                return message.reply({ embeds: [successEmbed(`Removed ${role} from whitelist`)] });
            }
            return message.reply({ embeds: [errorEmbed('Please mention a channel or role.')] });
            
        case 'clear':
            await updateAutoMod(message.guild.id, {
                'automod.whitelistedChannels': [],
                'automod.whitelistedRoles': []
            });
            return message.reply({ embeds: [successEmbed('Cleared whitelist.')] });
    }
}

async function handleWarnThreshold(message, value) {
    const num = parseInt(value);
    if (isNaN(num) || num < 1 || num > 10) {
        return message.reply({
            embeds: [errorEmbed('Please specify a number between 1 and 10.')]
        });
    }
    
    await updateAutoMod(message.guild.id, { 'automod.warnThreshold': num });
    message.reply({ embeds: [successEmbed(`Warn threshold set to ${num}.`)] });
}

async function handleAction(message, value) {
    if (!value || !['mute', 'kick', 'ban'].includes(value)) {
        return message.reply({
            embeds: [errorEmbed('Please specify `mute`, `kick`, or `ban`.')]
        });
    }
    
    await updateAutoMod(message.guild.id, { 'automod.action': value });
    message.reply({ embeds: [successEmbed(`Punishment action set to ${value}.`)] });
}

async function updateAutoMod(guildId, update) {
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
