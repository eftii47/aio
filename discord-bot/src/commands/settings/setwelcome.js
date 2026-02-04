const { EmbedBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const Guild = require('../../models/Guild');
const config = require('../../config/config');

module.exports = {
    name: 'setwelcome',
    description: 'Configure welcome messages',
    aliases: ['welcome'],
    category: 'settings',
    usage: '<enable/disable/channel/message/embed>',
    examples: [
        ',,setwelcome enable',
        ',,setwelcome channel #welcome',
        ',,setwelcome message Welcome {user} to {server}!'
    ],
    userPermissions: [PermissionFlagsBits.ManageGuild],
    cooldown: 5,
    
    async execute(client, message, args, guildSettings) {
        if (!args[0]) {
            return showCurrentSettings(message, guildSettings);
        }
        
        const action = args[0].toLowerCase();
        
        switch (action) {
            case 'enable':
            case 'on':
                await Guild.findOneAndUpdate(
                    { guildId: message.guild.id },
                    { 'welcome.enabled': true },
                    { upsert: true }
                );
                return message.reply({
                    embeds: [successEmbed('Welcome messages enabled!')]
                });
                
            case 'disable':
            case 'off':
                await Guild.findOneAndUpdate(
                    { guildId: message.guild.id },
                    { 'welcome.enabled': false },
                    { upsert: true }
                );
                return message.reply({
                    embeds: [successEmbed('Welcome messages disabled!')]
                });
                
            case 'channel':
                const channel = message.mentions.channels.first() || 
                               message.guild.channels.cache.get(args[1]);
                
                if (!channel || channel.type !== ChannelType.GuildText) {
                    return message.reply({
                        embeds: [createErrorEmbed('Please mention a valid text channel.')]
                    });
                }
                
                await Guild.findOneAndUpdate(
                    { guildId: message.guild.id },
                    { 'welcome.channel': channel.id },
                    { upsert: true }
                );
                return message.reply({
                    embeds: [successEmbed(`Welcome channel set to ${channel}`)]
                });
                
            case 'message':
            case 'msg':
                const welcomeMessage = args.slice(1).join(' ');
                
                if (!welcomeMessage) {
                    return message.reply({
                        embeds: [createErrorEmbed('Please provide a welcome message.\n\n**Variables:**\n`{user}` - Mentions the user\n`{username}` - User\'s name\n`{server}` - Server name\n`{membercount}` - Member count')]
                    });
                }
                
                await Guild.findOneAndUpdate(
                    { guildId: message.guild.id },
                    { 'welcome.message': welcomeMessage },
                    { upsert: true }
                );
                return message.reply({
                    embeds: [successEmbed(`Welcome message updated!\n\n**Preview:**\n${parseVariables(welcomeMessage, message)}`)]
                });
                
            case 'embed':
                const embedEnabled = args[1]?.toLowerCase() === 'on' || args[1]?.toLowerCase() === 'enable';
                
                await Guild.findOneAndUpdate(
                    { guildId: message.guild.id },
                    { 'welcome.embedEnabled': embedEnabled },
                    { upsert: true }
                );
                return message.reply({
                    embeds: [successEmbed(`Welcome embed ${embedEnabled ? 'enabled' : 'disabled'}!`)]
                });
                
            case 'title':
                const title = args.slice(1).join(' ');
                
                await Guild.findOneAndUpdate(
                    { guildId: message.guild.id },
                    { 'welcome.embedTitle': title || 'Welcome!' },
                    { upsert: true }
                );
                return message.reply({
                    embeds: [successEmbed(`Welcome embed title set to: ${title || 'Welcome!'}`)]
                });
                
            case 'color':
                const color = args[1];
                
                if (!color || !/^#[0-9A-Fa-f]{6}$/.test(color)) {
                    return message.reply({
                        embeds: [createErrorEmbed('Please provide a valid hex color (e.g., #5865F2).')]
                    });
                }
                
                await Guild.findOneAndUpdate(
                    { guildId: message.guild.id },
                    { 'welcome.embedColor': color },
                    { upsert: true }
                );
                return message.reply({
                    embeds: [new EmbedBuilder()
                        .setColor(color)
                        .setDescription(`${config.emojis.success} Welcome embed color set to ${color}`)
                    ]
                });
                
            case 'dm':
                const dmEnabled = args[1]?.toLowerCase() === 'on' || args[1]?.toLowerCase() === 'enable';
                
                await Guild.findOneAndUpdate(
                    { guildId: message.guild.id },
                    { 'welcome.dmEnabled': dmEnabled },
                    { upsert: true }
                );
                return message.reply({
                    embeds: [successEmbed(`Welcome DM ${dmEnabled ? 'enabled' : 'disabled'}!`)]
                });
                
            case 'test':
                await sendTestWelcome(message, guildSettings);
                break;
                
            default:
                return showCurrentSettings(message, guildSettings);
        }
    }
};

function showCurrentSettings(message, guildSettings) {
    const welcome = guildSettings?.welcome || {};
    
    const embed = new EmbedBuilder()
        .setColor(config.colors.primary)
        .setTitle('👋 Welcome Settings')
        .addFields(
            { name: 'Status', value: welcome.enabled ? '✅ Enabled' : '❌ Disabled', inline: true },
            { name: 'Channel', value: welcome.channel ? `<#${welcome.channel}>` : 'Not set', inline: true },
            { name: 'Embed', value: welcome.embedEnabled ? '✅ Yes' : '❌ No', inline: true },
            { name: 'DM Welcome', value: welcome.dmEnabled ? '✅ Yes' : '❌ No', inline: true },
            { name: 'Message', value: `\`\`\`${welcome.message || 'Welcome {user} to {server}!'}\`\`\`` }
        )
        .addFields({
            name: '📝 Usage',
            value: 
                '`,,setwelcome enable/disable` - Toggle welcome messages\n' +
                '`,,setwelcome channel #channel` - Set welcome channel\n' +
                '`,,setwelcome message <text>` - Set welcome message\n' +
                '`,,setwelcome embed on/off` - Toggle embed mode\n' +
                '`,,setwelcome title <text>` - Set embed title\n' +
                '`,,setwelcome color #hex` - Set embed color\n' +
                '`,,setwelcome dm on/off` - Toggle DM welcomes\n' +
                '`,,setwelcome test` - Send a test welcome'
        })
        .addFields({
            name: '📋 Variables',
            value: '`{user}` - Mention user\n`{username}` - Username\n`{usertag}` - User#0000\n`{userid}` - User ID\n`{server}` - Server name\n`{membercount}` - Member count'
        })
        .setFooter({ text: message.guild.name, iconURL: message.guild.iconURL() })
        .setTimestamp();
    
    return message.reply({ embeds: [embed] });
}

async function sendTestWelcome(message, guildSettings) {
    const welcome = guildSettings?.welcome || {};
    
    if (!welcome.channel) {
        return message.reply({
            embeds: [createErrorEmbed('No welcome channel set! Use `,,setwelcome channel #channel`')]
        });
    }
    
    const channel = message.guild.channels.cache.get(welcome.channel);
    if (!channel) {
        return message.reply({
            embeds: [createErrorEmbed('Welcome channel not found!')]
        });
    }
    
    const welcomeMessage = parseVariables(welcome.message || 'Welcome {user} to {server}!', message);
    
    if (welcome.embedEnabled) {
        const embed = new EmbedBuilder()
            .setColor(welcome.embedColor || config.colors.primary)
            .setTitle(parseVariables(welcome.embedTitle || 'Welcome!', message))
            .setDescription(welcomeMessage)
            .setThumbnail(message.author.displayAvatarURL({ dynamic: true }))
            .setTimestamp();
        
        await channel.send({ content: message.author.toString(), embeds: [embed] });
    } else {
        await channel.send(welcomeMessage);
    }
    
    message.reply({
        embeds: [successEmbed(`Test welcome sent to ${channel}!`)]
    });
}

function parseVariables(text, message) {
    return text
        .replace(/{user}/g, message.author.toString())
        .replace(/{username}/g, message.author.username)
        .replace(/{usertag}/g, message.author.tag)
        .replace(/{userid}/g, message.author.id)
        .replace(/{server}/g, message.guild.name)
        .replace(/{serverid}/g, message.guild.id)
        .replace(/{membercount}/g, message.guild.memberCount.toString());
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
