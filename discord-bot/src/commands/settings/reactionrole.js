const { 
    EmbedBuilder, 
    PermissionFlagsBits, 
    ActionRowBuilder, 
    ButtonBuilder, 
    ButtonStyle,
    StringSelectMenuBuilder,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle 
} = require('discord.js');
const ReactionRole = require('../../models/ReactionRole');
const config = require('../../config/config');

module.exports = {
    name: 'reactionrole',
    description: 'Create and manage reaction roles',
    aliases: ['rr', 'rolemenu'],
    category: 'settings',
    usage: '<create/add/remove/list/delete>',
    examples: [
        ',,reactionrole create',
        ',,reactionrole add <messageId> <emoji> @role',
        ',,reactionrole remove <messageId> <emoji>',
        ',,reactionrole list',
        ',,reactionrole delete <messageId>'
    ],
    userPermissions: [PermissionFlagsBits.ManageGuild, PermissionFlagsBits.ManageRoles],
    cooldown: 5,
    
    async execute(client, message, args, guildSettings) {
        if (!args[0]) {
            return showReactionRoleHelp(message);
        }
        
        const action = args[0].toLowerCase();
        
        switch (action) {
            case 'create':
                return createReactionRole(client, message, args.slice(1));
                
            case 'add':
                return addReaction(client, message, args.slice(1));
                
            case 'remove':
                return removeReaction(client, message, args.slice(1));
                
            case 'list':
                return listReactionRoles(message);
                
            case 'delete':
                return deleteReactionRole(message, args.slice(1));
                
            case 'edit':
                return editReactionRole(message, args.slice(1));
                
            default:
                return showReactionRoleHelp(message);
        }
    }
};

function showReactionRoleHelp(message) {
    const embed = new EmbedBuilder()
        .setColor(config.colors.primary)
        .setTitle('🎭 Reaction Roles')
        .setDescription('Create self-assignable roles using reactions or buttons!')
        .addFields(
            {
                name: '📝 Commands',
                value: 
                    '`,,rr create` - Interactive reaction role creator\n' +
                    '`,,rr add <msgId> <emoji> @role` - Add reaction to existing message\n' +
                    '`,,rr remove <msgId> <emoji>` - Remove a reaction role\n' +
                    '`,,rr list` - List all reaction role setups\n' +
                    '`,,rr delete <msgId>` - Delete entire reaction role setup\n' +
                    '`,,rr edit <msgId>` - Edit reaction role message'
            },
            {
                name: '💡 Tips',
                value: 
                    '• You can use custom emojis from this server\n' +
                    '• Roles must be lower than the bot\'s highest role\n' +
                    '• Use the interactive creator for easier setup'
            }
        )
        .setFooter({ text: message.guild.name, iconURL: message.guild.iconURL() })
        .setTimestamp();
    
    return message.reply({ embeds: [embed] });
}

async function createReactionRole(client, message, args) {
    const embed = new EmbedBuilder()
        .setColor(config.colors.primary)
        .setTitle('🎭 Reaction Role Setup')
        .setDescription('Let\'s create a reaction role message!\n\nFirst, what type of reaction role do you want?')
        .setFooter({ text: 'This will timeout in 60 seconds' });
    
    const typeRow = new ActionRowBuilder()
        .addComponents(
            new StringSelectMenuBuilder()
                .setCustomId('rr_type_select')
                .setPlaceholder('Select reaction role type')
                .addOptions([
                    {
                        label: 'Reaction Based',
                        description: 'Users click reactions to get roles',
                        value: 'reaction',
                        emoji: '👍'
                    },
                    {
                        label: 'Button Based',
                        description: 'Users click buttons to get roles',
                        value: 'button',
                        emoji: '🔘'
                    },
                    {
                        label: 'Select Menu',
                        description: 'Users select from dropdown menu',
                        value: 'select',
                        emoji: '📋'
                    }
                ])
        );
    
    const response = await message.reply({ embeds: [embed], components: [typeRow] });
    
    const collector = response.createMessageComponentCollector({ 
        filter: i => i.user.id === message.author.id,
        time: 300000 // 5 minutes
    });
    
    let rrData = {
        guildId: message.guild.id,
        channelId: message.channel.id,
        type: 'reaction',
        roles: [],
        title: 'Role Menu',
        description: 'React to get your roles!',
        color: config.colors.primary
    };
    
    collector.on('collect', async (interaction) => {
        if (interaction.customId === 'rr_type_select') {
            rrData.type = interaction.values[0];
            
            const configEmbed = new EmbedBuilder()
                .setColor(config.colors.primary)
                .setTitle('🎭 Reaction Role Setup')
                .setDescription(
                    `Type: **${rrData.type}**\n\n` +
                    'Now let\'s configure the message. Click the buttons below:'
                );
            
            const configRow = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('rr_set_title')
                        .setLabel('Set Title')
                        .setStyle(ButtonStyle.Primary)
                        .setEmoji('📝'),
                    new ButtonBuilder()
                        .setCustomId('rr_set_desc')
                        .setLabel('Set Description')
                        .setStyle(ButtonStyle.Primary)
                        .setEmoji('📄'),
                    new ButtonBuilder()
                        .setCustomId('rr_add_role')
                        .setLabel('Add Role')
                        .setStyle(ButtonStyle.Success)
                        .setEmoji('➕'),
                    new ButtonBuilder()
                        .setCustomId('rr_preview')
                        .setLabel('Preview')
                        .setStyle(ButtonStyle.Secondary)
                        .setEmoji('👁️')
                );
            
            const actionRow = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('rr_send')
                        .setLabel('Send Message')
                        .setStyle(ButtonStyle.Success)
                        .setEmoji('✅')
                        .setDisabled(true),
                    new ButtonBuilder()
                        .setCustomId('rr_cancel')
                        .setLabel('Cancel')
                        .setStyle(ButtonStyle.Danger)
                        .setEmoji('❌')
                );
            
            await interaction.update({ embeds: [configEmbed], components: [configRow, actionRow] });
        }
        
        if (interaction.customId === 'rr_set_title') {
            const modal = new ModalBuilder()
                .setCustomId('rr_title_modal')
                .setTitle('Set Title');
            
            const titleInput = new TextInputBuilder()
                .setCustomId('title_input')
                .setLabel('Title')
                .setStyle(TextInputStyle.Short)
                .setPlaceholder('Role Menu')
                .setValue(rrData.title)
                .setMaxLength(256)
                .setRequired(true);
            
            modal.addComponents(new ActionRowBuilder().addComponents(titleInput));
            await interaction.showModal(modal);
        }
        
        if (interaction.customId === 'rr_set_desc') {
            const modal = new ModalBuilder()
                .setCustomId('rr_desc_modal')
                .setTitle('Set Description');
            
            const descInput = new TextInputBuilder()
                .setCustomId('desc_input')
                .setLabel('Description')
                .setStyle(TextInputStyle.Paragraph)
                .setPlaceholder('React to get your roles!')
                .setValue(rrData.description)
                .setMaxLength(4000)
                .setRequired(true);
            
            modal.addComponents(new ActionRowBuilder().addComponents(descInput));
            await interaction.showModal(modal);
        }
        
        if (interaction.customId === 'rr_add_role') {
            const modal = new ModalBuilder()
                .setCustomId('rr_role_modal')
                .setTitle('Add Role');
            
            const emojiInput = new TextInputBuilder()
                .setCustomId('emoji_input')
                .setLabel('Emoji')
                .setStyle(TextInputStyle.Short)
                .setPlaceholder('🎮 or custom emoji ID')
                .setMaxLength(100)
                .setRequired(true);
            
            const roleInput = new TextInputBuilder()
                .setCustomId('role_input')
                .setLabel('Role ID or Name')
                .setStyle(TextInputStyle.Short)
                .setPlaceholder('123456789 or Gamer')
                .setMaxLength(100)
                .setRequired(true);
            
            const labelInput = new TextInputBuilder()
                .setCustomId('label_input')
                .setLabel('Button Label (optional)')
                .setStyle(TextInputStyle.Short)
                .setPlaceholder('Gamer')
                .setMaxLength(80)
                .setRequired(false);
            
            modal.addComponents(
                new ActionRowBuilder().addComponents(emojiInput),
                new ActionRowBuilder().addComponents(roleInput),
                new ActionRowBuilder().addComponents(labelInput)
            );
            await interaction.showModal(modal);
        }
        
        if (interaction.customId === 'rr_preview') {
            const previewEmbed = createRREmbed(rrData);
            await interaction.reply({ 
                content: '**Preview:**', 
                embeds: [previewEmbed], 
                ephemeral: true 
            });
        }
        
        if (interaction.customId === 'rr_send') {
            if (rrData.roles.length === 0) {
                return interaction.reply({ 
                    content: 'Please add at least one role first!', 
                    ephemeral: true 
                });
            }
            
            const finalEmbed = createRREmbed(rrData);
            let components = [];
            
            if (rrData.type === 'button') {
                const buttons = rrData.roles.slice(0, 25).map(r => {
                    return new ButtonBuilder()
                        .setCustomId(`rr_${r.roleId}`)
                        .setLabel(r.label || message.guild.roles.cache.get(r.roleId)?.name || 'Role')
                        .setStyle(ButtonStyle.Secondary)
                        .setEmoji(r.emoji);
                });
                
                // Split into rows of 5
                for (let i = 0; i < buttons.length; i += 5) {
                    components.push(new ActionRowBuilder().addComponents(buttons.slice(i, i + 5)));
                }
            }
            
            if (rrData.type === 'select') {
                const options = rrData.roles.slice(0, 25).map(r => ({
                    label: r.label || message.guild.roles.cache.get(r.roleId)?.name || 'Role',
                    value: r.roleId,
                    emoji: r.emoji
                }));
                
                components.push(new ActionRowBuilder().addComponents(
                    new StringSelectMenuBuilder()
                        .setCustomId('rr_select')
                        .setPlaceholder('Select roles...')
                        .setMinValues(0)
                        .setMaxValues(options.length)
                        .addOptions(options)
                ));
            }
            
            const rrMessage = await message.channel.send({ 
                embeds: [finalEmbed], 
                components 
            });
            
            // Add reactions if reaction type
            if (rrData.type === 'reaction') {
                for (const role of rrData.roles) {
                    try {
                        await rrMessage.react(role.emoji);
                    } catch (e) {
                        // Ignore if emoji is invalid
                    }
                }
            }
            
            // Save to database
            await ReactionRole.create({
                guildId: message.guild.id,
                channelId: message.channel.id,
                messageId: rrMessage.id,
                type: rrData.type,
                roles: rrData.roles.map(r => ({
                    roleId: r.roleId,
                    emoji: r.emoji,
                    label: r.label
                }))
            });
            
            await interaction.update({
                embeds: [new EmbedBuilder()
                    .setColor(config.colors.success)
                    .setDescription(`${config.emojis.success} Reaction role message created!`)
                ],
                components: []
            });
            
            collector.stop();
        }
        
        if (interaction.customId === 'rr_cancel') {
            await interaction.update({
                embeds: [new EmbedBuilder()
                    .setColor(config.colors.error)
                    .setDescription(`${config.emojis.error} Reaction role setup cancelled.`)
                ],
                components: []
            });
            collector.stop();
        }
    });
    
    // Handle modal submissions
    const modalFilter = i => i.user.id === message.author.id && i.customId.startsWith('rr_');
    const modalCollector = message.channel.createMessageComponentCollector({ 
        filter: modalFilter,
        time: 300000
    });
    
    client.on('interactionCreate', async (interaction) => {
        if (!interaction.isModalSubmit()) return;
        if (interaction.user.id !== message.author.id) return;
        
        if (interaction.customId === 'rr_title_modal') {
            rrData.title = interaction.fields.getTextInputValue('title_input');
            await interaction.reply({ content: `Title set to: **${rrData.title}**`, ephemeral: true });
        }
        
        if (interaction.customId === 'rr_desc_modal') {
            rrData.description = interaction.fields.getTextInputValue('desc_input');
            await interaction.reply({ content: 'Description updated!', ephemeral: true });
        }
        
        if (interaction.customId === 'rr_role_modal') {
            const emoji = interaction.fields.getTextInputValue('emoji_input');
            const roleInput = interaction.fields.getTextInputValue('role_input');
            const label = interaction.fields.getTextInputValue('label_input') || null;
            
            // Find role
            const role = message.guild.roles.cache.get(roleInput) || 
                        message.guild.roles.cache.find(r => r.name.toLowerCase() === roleInput.toLowerCase());
            
            if (!role) {
                return interaction.reply({ content: 'Role not found!', ephemeral: true });
            }
            
            if (role.position >= message.guild.members.me.roles.highest.position) {
                return interaction.reply({ 
                    content: 'I cannot assign this role as it\'s higher than my highest role.', 
                    ephemeral: true 
                });
            }
            
            rrData.roles.push({ roleId: role.id, emoji, label });
            
            // Enable send button if we have roles
            const configRow = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('rr_set_title')
                        .setLabel('Set Title')
                        .setStyle(ButtonStyle.Primary)
                        .setEmoji('📝'),
                    new ButtonBuilder()
                        .setCustomId('rr_set_desc')
                        .setLabel('Set Description')
                        .setStyle(ButtonStyle.Primary)
                        .setEmoji('📄'),
                    new ButtonBuilder()
                        .setCustomId('rr_add_role')
                        .setLabel(`Add Role (${rrData.roles.length})`)
                        .setStyle(ButtonStyle.Success)
                        .setEmoji('➕'),
                    new ButtonBuilder()
                        .setCustomId('rr_preview')
                        .setLabel('Preview')
                        .setStyle(ButtonStyle.Secondary)
                        .setEmoji('👁️')
                );
            
            const actionRow = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('rr_send')
                        .setLabel('Send Message')
                        .setStyle(ButtonStyle.Success)
                        .setEmoji('✅')
                        .setDisabled(false),
                    new ButtonBuilder()
                        .setCustomId('rr_cancel')
                        .setLabel('Cancel')
                        .setStyle(ButtonStyle.Danger)
                        .setEmoji('❌')
                );
            
            await response.edit({ components: [configRow, actionRow] });
            await interaction.reply({ content: `Added ${role} with ${emoji}!`, ephemeral: true });
        }
    });
    
    collector.on('end', (collected, reason) => {
        if (reason === 'time') {
            response.edit({
                embeds: [new EmbedBuilder()
                    .setColor(config.colors.error)
                    .setDescription(`${config.emojis.error} Setup timed out.`)
                ],
                components: []
            }).catch(() => {});
        }
    });
}

function createRREmbed(data) {
    const embed = new EmbedBuilder()
        .setColor(data.color || config.colors.primary)
        .setTitle(data.title || 'Role Menu')
        .setDescription(data.description || 'React to get your roles!');
    
    if (data.roles.length > 0 && data.type === 'reaction') {
        const roleList = data.roles.map(r => {
            const role = r.roleId;
            return `${r.emoji} - <@&${role}>`;
        }).join('\n');
        embed.addFields({ name: 'Available Roles', value: roleList });
    }
    
    return embed;
}

async function addReaction(client, message, args) {
    const messageId = args[0];
    const emoji = args[1];
    const role = message.mentions.roles.first() || message.guild.roles.cache.get(args[2]);
    
    if (!messageId || !emoji || !role) {
        return message.reply({
            embeds: [errorEmbed('Usage: `,,rr add <messageId> <emoji> @role`')]
        });
    }
    
    // Find the message
    let targetMessage;
    try {
        targetMessage = await message.channel.messages.fetch(messageId);
    } catch {
        return message.reply({ embeds: [errorEmbed('Message not found in this channel.')] });
    }
    
    // Find or create reaction role entry
    let rrEntry = await ReactionRole.findOne({ 
        guildId: message.guild.id, 
        messageId 
    });
    
    if (!rrEntry) {
        rrEntry = await ReactionRole.create({
            guildId: message.guild.id,
            channelId: message.channel.id,
            messageId,
            type: 'reaction',
            roles: []
        });
    }
    
    // Check if role already exists
    if (rrEntry.roles.some(r => r.roleId === role.id)) {
        return message.reply({ embeds: [errorEmbed('This role is already assigned to this message.')] });
    }
    
    // Add reaction
    try {
        await targetMessage.react(emoji);
    } catch {
        return message.reply({ embeds: [errorEmbed('Failed to add reaction. Make sure the emoji is valid.')] });
    }
    
    // Save to database
    rrEntry.roles.push({ roleId: role.id, emoji });
    await rrEntry.save();
    
    message.reply({ embeds: [successEmbed(`Added ${emoji} → ${role} reaction role!`)] });
}

async function removeReaction(client, message, args) {
    const messageId = args[0];
    const emoji = args[1];
    
    if (!messageId || !emoji) {
        return message.reply({
            embeds: [errorEmbed('Usage: `,,rr remove <messageId> <emoji>`')]
        });
    }
    
    const rrEntry = await ReactionRole.findOne({ 
        guildId: message.guild.id, 
        messageId 
    });
    
    if (!rrEntry) {
        return message.reply({ embeds: [errorEmbed('No reaction role setup found for this message.')] });
    }
    
    const roleIndex = rrEntry.roles.findIndex(r => r.emoji === emoji);
    if (roleIndex === -1) {
        return message.reply({ embeds: [errorEmbed('No role found for this emoji.')] });
    }
    
    rrEntry.roles.splice(roleIndex, 1);
    await rrEntry.save();
    
    // Remove reaction from message if possible
    try {
        const targetMessage = await message.channel.messages.fetch(messageId);
        const reaction = targetMessage.reactions.cache.find(r => r.emoji.toString() === emoji);
        if (reaction) await reaction.remove();
    } catch {
        // Ignore
    }
    
    message.reply({ embeds: [successEmbed(`Removed ${emoji} reaction role!`)] });
}

async function listReactionRoles(message) {
    const rrEntries = await ReactionRole.find({ guildId: message.guild.id });
    
    if (rrEntries.length === 0) {
        return message.reply({ embeds: [errorEmbed('No reaction roles configured in this server.')] });
    }
    
    const embed = new EmbedBuilder()
        .setColor(config.colors.primary)
        .setTitle('🎭 Reaction Roles')
        .setDescription(`Found ${rrEntries.length} reaction role setup(s)`);
    
    for (const entry of rrEntries.slice(0, 10)) {
        const channel = message.guild.channels.cache.get(entry.channelId);
        const rolesList = entry.roles.map(r => {
            const role = message.guild.roles.cache.get(r.roleId);
            return `${r.emoji} → ${role || 'Unknown'}`;
        }).join('\n') || 'No roles';
        
        embed.addFields({
            name: `Message ID: ${entry.messageId}`,
            value: `Channel: ${channel || 'Unknown'}\nType: ${entry.type}\n${rolesList}`,
            inline: false
        });
    }
    
    message.reply({ embeds: [embed] });
}

async function deleteReactionRole(message, args) {
    const messageId = args[0];
    
    if (!messageId) {
        return message.reply({ embeds: [errorEmbed('Please provide a message ID.')] });
    }
    
    const result = await ReactionRole.findOneAndDelete({ 
        guildId: message.guild.id, 
        messageId 
    });
    
    if (!result) {
        return message.reply({ embeds: [errorEmbed('No reaction role setup found for this message.')] });
    }
    
    // Try to delete the original message
    try {
        const channel = message.guild.channels.cache.get(result.channelId);
        if (channel) {
            const msg = await channel.messages.fetch(messageId);
            await msg.delete();
        }
    } catch {
        // Message might be already deleted
    }
    
    message.reply({ embeds: [successEmbed('Reaction role setup deleted!')] });
}

async function editReactionRole(message, args) {
    // TODO: Implement edit functionality
    return message.reply({ embeds: [errorEmbed('Edit functionality coming soon!')] });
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
