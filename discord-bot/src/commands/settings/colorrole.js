const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const Guild = require('../../models/Guild');

module.exports = {
    name: 'colorrole',
    description: 'Manage color roles for users',
    aliases: ['color', 'rolecolor'],
    usage: '<create/delete/set/remove/list> [color/role]',
    category: 'settings',
    permissions: [PermissionFlagsBits.ManageRoles],
    cooldown: 3,
    
    async execute(client, message, args) {
        if (!args[0]) {
            return message.reply({
                embeds: [
                    new EmbedBuilder()
                        .setColor('#5865F2')
                        .setTitle('🎨 Color Roles')
                        .setDescription('Allow members to pick custom color roles.')
                        .addFields(
                            { name: 'Create Color', value: `\`${client.prefix}colorrole create <hex> [name]\``, inline: false },
                            { name: 'Delete Color', value: `\`${client.prefix}colorrole delete <role>\``, inline: false },
                            { name: 'Set Your Color', value: `\`${client.prefix}colorrole set <role/hex>\``, inline: false },
                            { name: 'Remove Your Color', value: `\`${client.prefix}colorrole remove\``, inline: false },
                            { name: 'List Colors', value: `\`${client.prefix}colorrole list\``, inline: false },
                            { name: 'Enable/Disable', value: `\`${client.prefix}colorrole toggle\``, inline: false }
                        )
                ]
            });
        }
        
        const subcommand = args[0].toLowerCase();
        const settings = await Guild.findOne({ guildId: message.guild.id });
        
        switch (subcommand) {
            case 'create': {
                if (!message.member.permissions.has(PermissionFlagsBits.ManageRoles)) {
                    return message.reply('❌ You need the `Manage Roles` permission.');
                }
                
                if (!args[1]) {
                    return message.reply('❌ Please provide a hex color code (e.g., #FF5733)');
                }
                
                const hexColor = args[1].replace('#', '').toUpperCase();
                
                if (!/^[0-9A-F]{6}$/i.test(hexColor)) {
                    return message.reply('❌ Invalid hex color code. Use format: #FF5733 or FF5733');
                }
                
                const colorInt = parseInt(hexColor, 16);
                const roleName = args.slice(2).join(' ') || `🎨 #${hexColor}`;
                
                // Check if color role already exists
                const existingRole = message.guild.roles.cache.find(r => 
                    r.name.toLowerCase() === roleName.toLowerCase() && r.color === colorInt
                );
                
                if (existingRole) {
                    return message.reply('❌ A color role with this name/color already exists.');
                }
                
                // Create the role
                const newRole = await message.guild.roles.create({
                    name: roleName,
                    color: colorInt,
                    permissions: [],
                    reason: `Color role created by ${message.author.tag}`
                });
                
                // Save to database
                await Guild.findOneAndUpdate(
                    { guildId: message.guild.id },
                    { 
                        $addToSet: { 
                            'colorRoles.roles': {
                                roleId: newRole.id,
                                hex: hexColor,
                                name: roleName
                            }
                        }
                    },
                    { upsert: true }
                );
                
                return message.reply({
                    embeds: [
                        new EmbedBuilder()
                            .setColor(colorInt)
                            .setDescription(`✅ Created color role: ${newRole}\n**Hex:** #${hexColor}`)
                    ]
                });
            }
            
            case 'delete': {
                if (!message.member.permissions.has(PermissionFlagsBits.ManageRoles)) {
                    return message.reply('❌ You need the `Manage Roles` permission.');
                }
                
                const role = message.mentions.roles.first() || 
                    message.guild.roles.cache.get(args[1]) ||
                    message.guild.roles.cache.find(r => r.name.toLowerCase() === args.slice(1).join(' ').toLowerCase());
                
                if (!role) {
                    return message.reply('❌ Please mention or provide a valid role.');
                }
                
                // Check if it's a registered color role
                const isColorRole = settings?.colorRoles?.roles?.some(r => r.roleId === role.id);
                
                if (!isColorRole) {
                    return message.reply('❌ This is not a registered color role.');
                }
                
                await role.delete(`Color role deleted by ${message.author.tag}`);
                
                await Guild.findOneAndUpdate(
                    { guildId: message.guild.id },
                    { $pull: { 'colorRoles.roles': { roleId: role.id } } }
                );
                
                return message.reply({
                    embeds: [
                        new EmbedBuilder()
                            .setColor('#00FF00')
                            .setDescription(`✅ Deleted color role: **${role.name}**`)
                    ]
                });
            }
            
            case 'set': {
                if (!settings?.colorRoles?.enabled) {
                    return message.reply('❌ Color roles are not enabled on this server.');
                }
                
                if (!args[1]) {
                    return message.reply('❌ Please mention a color role or provide a hex code.');
                }
                
                // Find by role mention/id/name or hex
                let targetRole = message.mentions.roles.first() || 
                    message.guild.roles.cache.get(args[1]) ||
                    message.guild.roles.cache.find(r => r.name.toLowerCase() === args.slice(1).join(' ').toLowerCase());
                
                // If not found by name, try to find by hex
                if (!targetRole) {
                    const hexColor = args[1].replace('#', '').toUpperCase();
                    if (/^[0-9A-F]{6}$/i.test(hexColor)) {
                        const colorRole = settings?.colorRoles?.roles?.find(r => r.hex === hexColor);
                        if (colorRole) {
                            targetRole = message.guild.roles.cache.get(colorRole.roleId);
                        }
                    }
                }
                
                if (!targetRole) {
                    return message.reply('❌ Color role not found.');
                }
                
                // Check if it's a registered color role
                const isColorRole = settings?.colorRoles?.roles?.some(r => r.roleId === targetRole.id);
                
                if (!isColorRole) {
                    return message.reply('❌ This is not a registered color role. Use available color roles from `colorrole list`.');
                }
                
                // Remove existing color roles from user
                const userColorRoles = settings?.colorRoles?.roles
                    ?.map(r => r.roleId)
                    ?.filter(id => message.member.roles.cache.has(id)) || [];
                
                for (const roleId of userColorRoles) {
                    await message.member.roles.remove(roleId).catch(() => {});
                }
                
                // Add new color role
                await message.member.roles.add(targetRole);
                
                return message.reply({
                    embeds: [
                        new EmbedBuilder()
                            .setColor(targetRole.color)
                            .setDescription(`✅ Your color is now ${targetRole}!`)
                    ]
                });
            }
            
            case 'remove': {
                // Remove all color roles from user
                const userColorRoles = settings?.colorRoles?.roles
                    ?.map(r => r.roleId)
                    ?.filter(id => message.member.roles.cache.has(id)) || [];
                
                if (userColorRoles.length === 0) {
                    return message.reply('❌ You don\'t have any color roles.');
                }
                
                for (const roleId of userColorRoles) {
                    await message.member.roles.remove(roleId).catch(() => {});
                }
                
                return message.reply({
                    embeds: [
                        new EmbedBuilder()
                            .setColor('#00FF00')
                            .setDescription('✅ Removed your color role.')
                    ]
                });
            }
            
            case 'list': {
                const colorRoles = settings?.colorRoles?.roles || [];
                
                if (colorRoles.length === 0) {
                    return message.reply('🎨 No color roles configured.');
                }
                
                const embed = new EmbedBuilder()
                    .setColor('#5865F2')
                    .setTitle(`🎨 Color Roles (${colorRoles.length})`)
                    .setDescription(
                        colorRoles.map(r => {
                            const role = message.guild.roles.cache.get(r.roleId);
                            return role ? `${role} - \`#${r.hex}\`` : `~~${r.name}~~ (deleted)`;
                        }).join('\n').substring(0, 4000)
                    );
                
                if (!settings?.colorRoles?.enabled) {
                    embed.setFooter({ text: '⚠️ Color roles are currently disabled' });
                }
                
                return message.reply({ embeds: [embed] });
            }
            
            case 'toggle': {
                if (!message.member.permissions.has(PermissionFlagsBits.ManageGuild)) {
                    return message.reply('❌ You need the `Manage Server` permission.');
                }
                
                const enabled = !settings?.colorRoles?.enabled;
                
                await Guild.findOneAndUpdate(
                    { guildId: message.guild.id },
                    { $set: { 'colorRoles.enabled': enabled } },
                    { upsert: true }
                );
                
                return message.reply({
                    embeds: [
                        new EmbedBuilder()
                            .setColor(enabled ? '#00FF00' : '#FF0000')
                            .setDescription(`${enabled ? '✅' : '❌'} Color roles are now **${enabled ? 'enabled' : 'disabled'}**`)
                    ]
                });
            }
            
            default:
                return message.reply('❌ Invalid subcommand. Use `create`, `delete`, `set`, `remove`, `list`, or `toggle`.');
        }
    }
};
