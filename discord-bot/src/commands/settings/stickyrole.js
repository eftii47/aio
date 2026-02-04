const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const Guild = require('../../models/Guild');

module.exports = {
    name: 'stickyrole',
    description: 'Manage sticky roles that persist after rejoin',
    aliases: ['sticky', 'persistrole'],
    usage: '<add/remove/list/clear/toggle> [role]',
    category: 'settings',
    permissions: [PermissionFlagsBits.ManageRoles],
    cooldown: 3,
    
    async execute(client, message, args) {
        if (!args[0]) {
            return message.reply({
                embeds: [
                    new EmbedBuilder()
                        .setColor('#5865F2')
                        .setTitle('📌 Sticky Roles')
                        .setDescription('Configure roles that will be restored when a member rejoins the server.')
                        .addFields(
                            { name: 'Add Role', value: `\`${client.prefix}stickyrole add <role>\``, inline: false },
                            { name: 'Remove Role', value: `\`${client.prefix}stickyrole remove <role>\``, inline: false },
                            { name: 'List Roles', value: `\`${client.prefix}stickyrole list\``, inline: false },
                            { name: 'Clear All', value: `\`${client.prefix}stickyrole clear\``, inline: false },
                            { name: 'Toggle', value: `\`${client.prefix}stickyrole toggle\``, inline: false },
                            { name: 'Restore Mode', value: `\`${client.prefix}stickyrole mode <all/list>\``, inline: false }
                        )
                        .setFooter({ text: 'Sticky roles will be automatically reassigned when a member rejoins' })
                ]
            });
        }
        
        const subcommand = args[0].toLowerCase();
        const settings = await Guild.findOne({ guildId: message.guild.id });
        
        switch (subcommand) {
            case 'add': {
                const role = message.mentions.roles.first() || 
                    message.guild.roles.cache.get(args[1]) ||
                    message.guild.roles.cache.find(r => r.name.toLowerCase() === args.slice(1).join(' ').toLowerCase());
                
                if (!role) {
                    return message.reply('❌ Please mention or provide a valid role.');
                }
                
                // Check if role is manageable
                if (role.managed) {
                    return message.reply('❌ Cannot make bot/integration roles sticky.');
                }
                
                if (role.id === message.guild.id) {
                    return message.reply('❌ Cannot make @everyone sticky.');
                }
                
                if (role.position >= message.guild.members.me.roles.highest.position) {
                    return message.reply('❌ This role is higher than my highest role. I cannot manage it.');
                }
                
                // Check if already sticky
                const stickyRoles = settings?.stickyRoles?.roles || [];
                if (stickyRoles.includes(role.id)) {
                    return message.reply('❌ This role is already sticky.');
                }
                
                // Limit check
                if (stickyRoles.length >= 25) {
                    return message.reply('❌ Maximum 25 sticky roles allowed.');
                }
                
                await Guild.findOneAndUpdate(
                    { guildId: message.guild.id },
                    { $addToSet: { 'stickyRoles.roles': role.id } },
                    { upsert: true }
                );
                
                return message.reply({
                    embeds: [
                        new EmbedBuilder()
                            .setColor('#00FF00')
                            .setDescription(`✅ ${role} is now a sticky role.\nMembers who have this role will get it back when they rejoin.`)
                    ]
                });
            }
            
            case 'remove': {
                const role = message.mentions.roles.first() || 
                    message.guild.roles.cache.get(args[1]) ||
                    message.guild.roles.cache.find(r => r.name.toLowerCase() === args.slice(1).join(' ').toLowerCase());
                
                if (!role) {
                    return message.reply('❌ Please mention or provide a valid role.');
                }
                
                const stickyRoles = settings?.stickyRoles?.roles || [];
                if (!stickyRoles.includes(role.id)) {
                    return message.reply('❌ This role is not sticky.');
                }
                
                await Guild.findOneAndUpdate(
                    { guildId: message.guild.id },
                    { $pull: { 'stickyRoles.roles': role.id } }
                );
                
                return message.reply({
                    embeds: [
                        new EmbedBuilder()
                            .setColor('#00FF00')
                            .setDescription(`✅ ${role} is no longer a sticky role.`)
                    ]
                });
            }
            
            case 'list': {
                const stickyRoles = settings?.stickyRoles?.roles || [];
                
                if (stickyRoles.length === 0) {
                    return message.reply('📌 No sticky roles configured.');
                }
                
                const roleList = stickyRoles.map(id => {
                    const role = message.guild.roles.cache.get(id);
                    return role ? `${role}` : `~~<@&${id}>~~ (deleted)`;
                });
                
                const embed = new EmbedBuilder()
                    .setColor('#5865F2')
                    .setTitle(`📌 Sticky Roles (${stickyRoles.length})`)
                    .setDescription(roleList.join('\n').substring(0, 4000));
                
                if (!settings?.stickyRoles?.enabled) {
                    embed.setFooter({ text: '⚠️ Sticky roles are currently disabled' });
                }
                
                return message.reply({ embeds: [embed] });
            }
            
            case 'clear': {
                const stickyRoles = settings?.stickyRoles?.roles || [];
                
                if (stickyRoles.length === 0) {
                    return message.reply('📌 No sticky roles to clear.');
                }
                
                await Guild.findOneAndUpdate(
                    { guildId: message.guild.id },
                    { $set: { 'stickyRoles.roles': [] } }
                );
                
                return message.reply({
                    embeds: [
                        new EmbedBuilder()
                            .setColor('#00FF00')
                            .setDescription(`✅ Cleared **${stickyRoles.length}** sticky roles.`)
                    ]
                });
            }
            
            case 'toggle': {
                const enabled = !settings?.stickyRoles?.enabled;
                
                await Guild.findOneAndUpdate(
                    { guildId: message.guild.id },
                    { $set: { 'stickyRoles.enabled': enabled } },
                    { upsert: true }
                );
                
                return message.reply({
                    embeds: [
                        new EmbedBuilder()
                            .setColor(enabled ? '#00FF00' : '#FF0000')
                            .setDescription(`${enabled ? '✅' : '❌'} Sticky roles are now **${enabled ? 'enabled' : 'disabled'}**`)
                    ]
                });
            }
            
            case 'mode': {
                const mode = args[1]?.toLowerCase();
                
                if (!['all', 'list'].includes(mode)) {
                    return message.reply({
                        embeds: [
                            new EmbedBuilder()
                                .setColor('#5865F2')
                                .setTitle('📌 Sticky Role Modes')
                                .addFields(
                                    { name: 'All Mode', value: '`stickyrole mode all`\nRestore ALL roles a member had when they left', inline: false },
                                    { name: 'List Mode', value: '`stickyrole mode list`\nOnly restore roles from the sticky roles list', inline: false }
                                )
                                .setFooter({ text: `Current mode: ${settings?.stickyRoles?.mode || 'list'}` })
                        ]
                    });
                }
                
                await Guild.findOneAndUpdate(
                    { guildId: message.guild.id },
                    { $set: { 'stickyRoles.mode': mode } },
                    { upsert: true }
                );
                
                return message.reply({
                    embeds: [
                        new EmbedBuilder()
                            .setColor('#00FF00')
                            .setDescription(`✅ Sticky role mode set to **${mode}**\n\n${
                                mode === 'all' 
                                    ? '🔄 All roles will be restored when members rejoin' 
                                    : '📋 Only roles in the sticky list will be restored'
                            }`)
                    ]
                });
            }
            
            default:
                return message.reply('❌ Invalid subcommand. Use `add`, `remove`, `list`, `clear`, `toggle`, or `mode`.');
        }
    }
};
