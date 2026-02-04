const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const Guild = require('../../models/Guild');
const config = require('../../config/config');

module.exports = {
    name: 'muterole',
    description: 'Configure the mute role',
    aliases: ['setmute', 'setmuterole'],
    category: 'settings',
    usage: '<set/create/remove> [@role]',
    examples: [
        ',,muterole',
        ',,muterole set @Muted',
        ',,muterole create',
        ',,muterole remove'
    ],
    userPermissions: [PermissionFlagsBits.ManageGuild, PermissionFlagsBits.ManageRoles],
    cooldown: 5,
    
    async execute(client, message, args, guildSettings) {
        if (!args[0]) {
            return showMuteRoleSettings(message, guildSettings);
        }
        
        const action = args[0].toLowerCase();
        const role = message.mentions.roles.first() || message.guild.roles.cache.get(args[1]);
        
        switch (action) {
            case 'set':
                if (!role) {
                    return message.reply({ embeds: [errorEmbed('Please mention a role to set.')] });
                }
                
                // Check if role is manageable
                if (role.position >= message.guild.members.me.roles.highest.position) {
                    return message.reply({ 
                        embeds: [errorEmbed('I cannot manage this role as it\'s higher than my highest role.')] 
                    });
                }
                
                await updateGuild(message.guild.id, { 'moderation.muteRole': role.id });
                return message.reply({ embeds: [successEmbed(`Mute role set to ${role}!`)] });
                
            case 'create':
                // Check for existing mute role
                const existingRole = message.guild.roles.cache.find(r => r.name.toLowerCase() === 'muted');
                if (existingRole) {
                    await updateGuild(message.guild.id, { 'moderation.muteRole': existingRole.id });
                    return message.reply({ 
                        embeds: [successEmbed(`Found existing mute role ${existingRole}! Set as mute role.`)] 
                    });
                }
                
                // Create new mute role
                const statusMsg = await message.reply({
                    embeds: [new EmbedBuilder()
                        .setColor(config.colors.warning)
                        .setDescription('⏳ Creating mute role and updating channel permissions...')
                    ]
                });
                
                try {
                    const muteRole = await message.guild.roles.create({
                        name: 'Muted',
                        color: '#808080',
                        permissions: [],
                        reason: `Mute role created by ${message.author.tag}`
                    });
                    
                    // Update channel permissions
                    let updated = 0;
                    let failed = 0;
                    
                    for (const channel of message.guild.channels.cache.values()) {
                        try {
                            await channel.permissionOverwrites.edit(muteRole, {
                                SendMessages: false,
                                AddReactions: false,
                                Speak: false,
                                Stream: false
                            });
                            updated++;
                        } catch {
                            failed++;
                        }
                    }
                    
                    await updateGuild(message.guild.id, { 'moderation.muteRole': muteRole.id });
                    
                    await statusMsg.edit({
                        embeds: [new EmbedBuilder()
                            .setColor(config.colors.success)
                            .setDescription(
                                `${config.emojis.success} Mute role ${muteRole} created!\n\n` +
                                `✅ Updated ${updated} channels\n` +
                                (failed > 0 ? `❌ Failed to update ${failed} channels` : '')
                            )
                        ]
                    });
                } catch (error) {
                    return statusMsg.edit({
                        embeds: [errorEmbed(`Failed to create mute role: ${error.message}`)]
                    });
                }
                break;
                
            case 'remove':
            case 'clear':
                await updateGuild(message.guild.id, { 'moderation.muteRole': null });
                return message.reply({ embeds: [successEmbed('Mute role removed from settings!')] });
                
            case 'update':
            case 'sync':
                // Update permissions for existing mute role
                const currentMuteRoleId = guildSettings?.moderation?.muteRole;
                if (!currentMuteRoleId) {
                    return message.reply({ embeds: [errorEmbed('No mute role set!')] });
                }
                
                const currentMuteRole = message.guild.roles.cache.get(currentMuteRoleId);
                if (!currentMuteRole) {
                    return message.reply({ embeds: [errorEmbed('Mute role not found!')] });
                }
                
                const syncMsg = await message.reply({
                    embeds: [new EmbedBuilder()
                        .setColor(config.colors.warning)
                        .setDescription('⏳ Syncing mute role permissions...')
                    ]
                });
                
                let syncUpdated = 0;
                let syncFailed = 0;
                
                for (const channel of message.guild.channels.cache.values()) {
                    try {
                        await channel.permissionOverwrites.edit(currentMuteRole, {
                            SendMessages: false,
                            AddReactions: false,
                            Speak: false,
                            Stream: false
                        });
                        syncUpdated++;
                    } catch {
                        syncFailed++;
                    }
                }
                
                await syncMsg.edit({
                    embeds: [new EmbedBuilder()
                        .setColor(config.colors.success)
                        .setDescription(
                            `${config.emojis.success} Mute role permissions synced!\n\n` +
                            `✅ Updated ${syncUpdated} channels\n` +
                            (syncFailed > 0 ? `❌ Failed to update ${syncFailed} channels` : '')
                        )
                    ]
                });
                break;
                
            default:
                return message.reply({
                    embeds: [errorEmbed('Invalid action! Use `set`, `create`, `remove`, or `update`.')]
                });
        }
    }
};

function showMuteRoleSettings(message, guildSettings) {
    const muteRoleId = guildSettings?.moderation?.muteRole;
    
    const roleDisplay = muteRoleId 
        ? message.guild.roles.cache.get(muteRoleId)?.toString() || 'Unknown role (deleted?)'
        : 'Not set';
    
    const embed = new EmbedBuilder()
        .setColor(config.colors.primary)
        .setTitle('🔇 Mute Role Settings')
        .addFields(
            { name: 'Current Mute Role', value: roleDisplay, inline: false }
        )
        .addFields({
            name: '📝 Commands',
            value: 
                '`,,muterole set @role` - Set an existing role as mute role\n' +
                '`,,muterole create` - Create a new mute role with permissions\n' +
                '`,,muterole update` - Sync mute role permissions to all channels\n' +
                '`,,muterole remove` - Remove mute role from settings'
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
