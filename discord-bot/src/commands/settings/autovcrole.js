const { EmbedBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const Guild = require('../../models/Guild');
const config = require('../../config/config');

module.exports = {
    name: 'autovcrole',
    description: 'Configure auto voice channel role',
    aliases: ['autovc', 'vcrole'],
    category: 'settings',
    usage: '<set/remove/enable/disable> [@role]',
    examples: [
        ',,autovcrole',
        ',,autovcrole set @Voice',
        ',,autovcrole remove',
        ',,autovcrole enable',
        ',,autovcrole disable'
    ],
    userPermissions: [PermissionFlagsBits.ManageGuild, PermissionFlagsBits.ManageRoles],
    cooldown: 5,
    
    async execute(client, message, args, guildSettings) {
        if (!args[0]) {
            return showAutoVCSettings(message, guildSettings);
        }
        
        const action = args[0].toLowerCase();
        const role = message.mentions.roles.first() || message.guild.roles.cache.get(args[1]);
        
        switch (action) {
            case 'enable':
            case 'on':
                if (!guildSettings?.autoVCRole?.roleId) {
                    return message.reply({ embeds: [errorEmbed('Please set a role first using `,,autovcrole set @role`')] });
                }
                await updateGuild(message.guild.id, { 'autoVCRole.enabled': true });
                return message.reply({ embeds: [successEmbed('Auto VC role enabled!')] });
                
            case 'disable':
            case 'off':
                await updateGuild(message.guild.id, { 'autoVCRole.enabled': false });
                return message.reply({ embeds: [successEmbed('Auto VC role disabled!')] });
                
            case 'set':
            case 'role':
                if (!role) {
                    return message.reply({ embeds: [errorEmbed('Please mention a role to set.')] });
                }
                
                // Check if role is manageable
                if (role.position >= message.guild.members.me.roles.highest.position) {
                    return message.reply({ 
                        embeds: [errorEmbed('I cannot assign this role as it\'s higher than my highest role.')] 
                    });
                }
                
                if (role.managed) {
                    return message.reply({ 
                        embeds: [errorEmbed('This role is managed by an integration and cannot be assigned.')] 
                    });
                }
                
                await updateGuild(message.guild.id, { 
                    'autoVCRole.roleId': role.id,
                    'autoVCRole.enabled': true
                });
                return message.reply({ embeds: [successEmbed(`Auto VC role set to ${role}!`)] });
                
            case 'remove':
            case 'clear':
                await updateGuild(message.guild.id, { 
                    'autoVCRole.roleId': null,
                    'autoVCRole.enabled': false
                });
                return message.reply({ embeds: [successEmbed('Auto VC role removed!')] });
                
            default:
                return message.reply({
                    embeds: [errorEmbed('Invalid action! Use `set`, `remove`, `enable`, or `disable`.')]
                });
        }
    }
};

function showAutoVCSettings(message, guildSettings) {
    const autoVC = guildSettings?.autoVCRole || {};
    
    const roleDisplay = autoVC.roleId 
        ? message.guild.roles.cache.get(autoVC.roleId)?.toString() || 'Unknown role'
        : 'Not set';
    
    const embed = new EmbedBuilder()
        .setColor(config.colors.primary)
        .setTitle('🔊 Auto VC Role Settings')
        .setDescription('Automatically assign a role when users join a voice channel, and remove it when they leave.')
        .addFields(
            { name: 'Status', value: autoVC.enabled ? '✅ Enabled' : '❌ Disabled', inline: true },
            { name: 'Role', value: roleDisplay, inline: true }
        )
        .addFields({
            name: '📝 Commands',
            value: 
                '`,,autovcrole enable/disable` - Toggle auto VC role\n' +
                '`,,autovcrole set @role` - Set the voice role\n' +
                '`,,autovcrole remove` - Remove the voice role'
        })
        .setFooter({ text: message.guild.name, iconURL: message.guild.iconURL() })
        .setTimestamp();
    
    return message.reply({ embeds: [embed] });
}

async function updateGuild(guildId, update) {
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
