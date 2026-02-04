const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const Guild = require('../../models/Guild');
const config = require('../../config/config');

module.exports = {
    name: 'autorole',
    description: 'Configure auto role on join',
    aliases: ['autojoirole', 'joinrole'],
    category: 'settings',
    usage: '<add/remove/list/enable/disable> [@role]',
    examples: [
        ',,autorole',
        ',,autorole add @Member',
        ',,autorole remove @Member',
        ',,autorole list',
        ',,autorole enable',
        ',,autorole disable'
    ],
    userPermissions: [PermissionFlagsBits.ManageGuild, PermissionFlagsBits.ManageRoles],
    cooldown: 5,
    
    async execute(client, message, args, guildSettings) {
        if (!args[0]) {
            return showAutoRoleSettings(message, guildSettings);
        }
        
        const action = args[0].toLowerCase();
        const role = message.mentions.roles.first() || message.guild.roles.cache.get(args[1]);
        
        switch (action) {
            case 'enable':
            case 'on':
                await updateGuild(message.guild.id, { 'autorole.enabled': true });
                return message.reply({ embeds: [successEmbed('Auto role enabled!')] });
                
            case 'disable':
            case 'off':
                await updateGuild(message.guild.id, { 'autorole.enabled': false });
                return message.reply({ embeds: [successEmbed('Auto role disabled!')] });
                
            case 'add':
                if (!role) {
                    return message.reply({ embeds: [errorEmbed('Please mention a role to add.')] });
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
                
                const currentRoles = guildSettings?.autorole?.roles || [];
                if (currentRoles.includes(role.id)) {
                    return message.reply({ embeds: [errorEmbed('This role is already in the auto role list.')] });
                }
                
                await updateGuild(message.guild.id, { 
                    $push: { 'autorole.roles': role.id },
                    'autorole.enabled': true
                });
                return message.reply({ embeds: [successEmbed(`Added ${role} to auto roles!`)] });
                
            case 'remove':
                if (!role) {
                    return message.reply({ embeds: [errorEmbed('Please mention a role to remove.')] });
                }
                
                const existingRoles = guildSettings?.autorole?.roles || [];
                if (!existingRoles.includes(role.id)) {
                    return message.reply({ embeds: [errorEmbed('This role is not in the auto role list.')] });
                }
                
                await updateGuild(message.guild.id, { 
                    $pull: { 'autorole.roles': role.id }
                });
                return message.reply({ embeds: [successEmbed(`Removed ${role} from auto roles!`)] });
                
            case 'list':
                return showAutoRoleSettings(message, guildSettings);
                
            case 'clear':
                await updateGuild(message.guild.id, { 'autorole.roles': [] });
                return message.reply({ embeds: [successEmbed('Cleared all auto roles!')] });
                
            default:
                return message.reply({
                    embeds: [errorEmbed('Invalid action! Use `add`, `remove`, `list`, `enable`, or `disable`.')]
                });
        }
    }
};

function showAutoRoleSettings(message, guildSettings) {
    const autorole = guildSettings?.autorole || {};
    
    const roles = (autorole.roles || []).map(roleId => {
        const role = message.guild.roles.cache.get(roleId);
        return role ? `${role}` : `Unknown (${roleId})`;
    });
    
    const embed = new EmbedBuilder()
        .setColor(config.colors.primary)
        .setTitle('🎭 Auto Role Settings')
        .addFields(
            { name: 'Status', value: autorole.enabled ? '✅ Enabled' : '❌ Disabled', inline: true },
            { name: 'Roles Count', value: `\`${roles.length}\` roles`, inline: true },
            { name: '\u200b', value: '\u200b', inline: true }
        )
        .addFields({
            name: '🎭 Auto Roles',
            value: roles.length > 0 ? roles.join('\n') : 'No roles configured'
        })
        .addFields({
            name: '📝 Commands',
            value: 
                '`,,autorole enable/disable` - Toggle auto role\n' +
                '`,,autorole add @role` - Add a role\n' +
                '`,,autorole remove @role` - Remove a role\n' +
                '`,,autorole list` - Show all roles\n' +
                '`,,autorole clear` - Remove all roles'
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
