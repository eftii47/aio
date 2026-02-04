const { 
    EmbedBuilder, 
    PermissionFlagsBits, 
    ActionRowBuilder, 
    ButtonBuilder, 
    ButtonStyle,
    StringSelectMenuBuilder,
    ChannelType,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle
} = require('discord.js');
const Guild = require('../../models/Guild');
const Ticket = require('../../models/Ticket');
const config = require('../../config/config');

module.exports = {
    name: 'ticket',
    description: 'Ticket system management',
    aliases: ['tickets', 'ticketsystem'],
    category: 'tickets',
    usage: '<setup/panel/settings/close/add/remove>',
    examples: [
        ',,ticket setup',
        ',,ticket panel',
        ',,ticket settings',
        ',,ticket close',
        ',,ticket add @user',
        ',,ticket remove @user'
    ],
    userPermissions: [PermissionFlagsBits.ManageGuild],
    cooldown: 5,
    
    async execute(client, message, args, guildSettings) {
        if (!args[0]) {
            return showTicketHelp(message);
        }
        
        const action = args[0].toLowerCase();
        
        switch (action) {
            case 'setup':
                return setupTicketSystem(client, message, guildSettings);
                
            case 'panel':
            case 'send':
                return sendTicketPanel(message, guildSettings);
                
            case 'settings':
            case 'config':
                return showTicketSettings(message, guildSettings);
                
            case 'close':
                return closeTicket(client, message, guildSettings);
                
            case 'add':
                return addToTicket(message, args.slice(1));
                
            case 'remove':
                return removeFromTicket(message, args.slice(1));
                
            case 'claim':
                return claimTicket(message);
                
            case 'unclaim':
                return unclaimTicket(message);
                
            case 'rename':
                return renameTicket(message, args.slice(1));
                
            case 'transcript':
                return createTranscript(client, message);
                
            case 'category':
                return setCategoryChannel(message, args.slice(1), guildSettings);
                
            case 'logs':
                return setLogChannel(message, args.slice(1), guildSettings);
                
            case 'supportrole':
            case 'role':
                return setSupportRole(message, args.slice(1), guildSettings);
                
            default:
                return showTicketHelp(message);
        }
    }
};

function showTicketHelp(message) {
    const embed = new EmbedBuilder()
        .setColor(config.colors.primary)
        .setTitle('🎫 Ticket System')
        .setDescription('Create and manage support tickets!')
        .addFields(
            {
                name: '⚙️ Setup Commands',
                value: 
                    '`,,ticket setup` - Interactive ticket setup\n' +
                    '`,,ticket panel` - Send ticket panel to current channel\n' +
                    '`,,ticket settings` - View current settings\n' +
                    '`,,ticket category <categoryId>` - Set ticket category\n' +
                    '`,,ticket logs #channel` - Set log channel\n' +
                    '`,,ticket supportrole @role` - Set support role'
            },
            {
                name: '🎫 Ticket Commands',
                value: 
                    '`,,ticket close [reason]` - Close current ticket\n' +
                    '`,,ticket add @user` - Add user to ticket\n' +
                    '`,,ticket remove @user` - Remove user from ticket\n' +
                    '`,,ticket claim` - Claim ticket (staff)\n' +
                    '`,,ticket unclaim` - Unclaim ticket\n' +
                    '`,,ticket rename <name>` - Rename ticket\n' +
                    '`,,ticket transcript` - Create transcript'
            }
        )
        .setFooter({ text: message.guild.name, iconURL: message.guild.iconURL() })
        .setTimestamp();
    
    return message.reply({ embeds: [embed] });
}

async function setupTicketSystem(client, message, guildSettings) {
    const embed = new EmbedBuilder()
        .setColor(config.colors.primary)
        .setTitle('🎫 Ticket System Setup')
        .setDescription('Let\'s set up your ticket system! Click the buttons below to configure each setting.')
        .addFields(
            { name: '📁 Category', value: guildSettings?.tickets?.categoryId ? `<#${guildSettings.tickets.categoryId}>` : '❌ Not set', inline: true },
            { name: '📝 Log Channel', value: guildSettings?.tickets?.logChannelId ? `<#${guildSettings.tickets.logChannelId}>` : '❌ Not set', inline: true },
            { name: '👥 Support Role', value: guildSettings?.tickets?.supportRoleId ? `<@&${guildSettings.tickets.supportRoleId}>` : '❌ Not set', inline: true }
        );
    
    const row1 = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('ticket_set_category')
                .setLabel('Set Category')
                .setStyle(ButtonStyle.Primary)
                .setEmoji('📁'),
            new ButtonBuilder()
                .setCustomId('ticket_set_logs')
                .setLabel('Set Log Channel')
                .setStyle(ButtonStyle.Primary)
                .setEmoji('📝'),
            new ButtonBuilder()
                .setCustomId('ticket_set_role')
                .setLabel('Set Support Role')
                .setStyle(ButtonStyle.Primary)
                .setEmoji('👥')
        );
    
    const row2 = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('ticket_customize')
                .setLabel('Customize Panel')
                .setStyle(ButtonStyle.Secondary)
                .setEmoji('🎨'),
            new ButtonBuilder()
                .setCustomId('ticket_send_panel')
                .setLabel('Send Panel')
                .setStyle(ButtonStyle.Success)
                .setEmoji('✅'),
            new ButtonBuilder()
                .setCustomId('ticket_cancel')
                .setLabel('Cancel')
                .setStyle(ButtonStyle.Danger)
                .setEmoji('❌')
        );
    
    const response = await message.reply({ embeds: [embed], components: [row1, row2] });
    
    const collector = response.createMessageComponentCollector({
        filter: i => i.user.id === message.author.id,
        time: 300000
    });
    
    collector.on('collect', async (interaction) => {
        if (interaction.customId === 'ticket_set_category') {
            const modal = new ModalBuilder()
                .setCustomId('ticket_category_modal')
                .setTitle('Set Ticket Category');
            
            const input = new TextInputBuilder()
                .setCustomId('category_input')
                .setLabel('Category ID')
                .setStyle(TextInputStyle.Short)
                .setPlaceholder('Enter category channel ID')
                .setRequired(true);
            
            modal.addComponents(new ActionRowBuilder().addComponents(input));
            await interaction.showModal(modal);
        }
        
        if (interaction.customId === 'ticket_set_logs') {
            const modal = new ModalBuilder()
                .setCustomId('ticket_logs_modal')
                .setTitle('Set Log Channel');
            
            const input = new TextInputBuilder()
                .setCustomId('logs_input')
                .setLabel('Channel ID')
                .setStyle(TextInputStyle.Short)
                .setPlaceholder('Enter log channel ID')
                .setRequired(true);
            
            modal.addComponents(new ActionRowBuilder().addComponents(input));
            await interaction.showModal(modal);
        }
        
        if (interaction.customId === 'ticket_set_role') {
            const modal = new ModalBuilder()
                .setCustomId('ticket_role_modal')
                .setTitle('Set Support Role');
            
            const input = new TextInputBuilder()
                .setCustomId('role_input')
                .setLabel('Role ID')
                .setStyle(TextInputStyle.Short)
                .setPlaceholder('Enter support role ID')
                .setRequired(true);
            
            modal.addComponents(new ActionRowBuilder().addComponents(input));
            await interaction.showModal(modal);
        }
        
        if (interaction.customId === 'ticket_send_panel') {
            await sendTicketPanel(message, guildSettings, interaction);
            collector.stop();
        }
        
        if (interaction.customId === 'ticket_cancel') {
            await interaction.update({
                embeds: [new EmbedBuilder()
                    .setColor(config.colors.error)
                    .setDescription(`${config.emojis.error} Setup cancelled.`)
                ],
                components: []
            });
            collector.stop();
        }
    });
    
    // Modal handler
    client.on('interactionCreate', async (interaction) => {
        if (!interaction.isModalSubmit()) return;
        if (interaction.user.id !== message.author.id) return;
        
        if (interaction.customId === 'ticket_category_modal') {
            const categoryId = interaction.fields.getTextInputValue('category_input');
            const category = message.guild.channels.cache.get(categoryId);
            
            if (!category || category.type !== ChannelType.GuildCategory) {
                return interaction.reply({ content: 'Invalid category ID!', ephemeral: true });
            }
            
            await Guild.findOneAndUpdate(
                { guildId: message.guild.id },
                { 'tickets.categoryId': categoryId },
                { upsert: true }
            );
            
            await interaction.reply({ content: `Category set to ${category.name}!`, ephemeral: true });
        }
        
        if (interaction.customId === 'ticket_logs_modal') {
            const channelId = interaction.fields.getTextInputValue('logs_input');
            const channel = message.guild.channels.cache.get(channelId);
            
            if (!channel || channel.type !== ChannelType.GuildText) {
                return interaction.reply({ content: 'Invalid channel ID!', ephemeral: true });
            }
            
            await Guild.findOneAndUpdate(
                { guildId: message.guild.id },
                { 'tickets.logChannelId': channelId },
                { upsert: true }
            );
            
            await interaction.reply({ content: `Log channel set to ${channel}!`, ephemeral: true });
        }
        
        if (interaction.customId === 'ticket_role_modal') {
            const roleId = interaction.fields.getTextInputValue('role_input');
            const role = message.guild.roles.cache.get(roleId);
            
            if (!role) {
                return interaction.reply({ content: 'Invalid role ID!', ephemeral: true });
            }
            
            await Guild.findOneAndUpdate(
                { guildId: message.guild.id },
                { 'tickets.supportRoleId': roleId },
                { upsert: true }
            );
            
            await interaction.reply({ content: `Support role set to ${role}!`, ephemeral: true });
        }
    });
}

async function sendTicketPanel(message, guildSettings, interaction = null) {
    const ticketSettings = guildSettings?.tickets || {};
    
    const panelEmbed = new EmbedBuilder()
        .setColor(ticketSettings.panelColor || config.colors.primary)
        .setTitle(ticketSettings.panelTitle || '🎫 Support Tickets')
        .setDescription(ticketSettings.panelDescription || 
            'Need help? Click the button below to create a support ticket!\n\n' +
            '**Before creating a ticket:**\n' +
            '• Check if your question is answered in FAQ\n' +
            '• Be patient, staff will respond as soon as possible\n' +
            '• Provide detailed information about your issue')
        .setFooter({ text: message.guild.name, iconURL: message.guild.iconURL() })
        .setTimestamp();
    
    if (ticketSettings.panelImage) {
        panelEmbed.setImage(ticketSettings.panelImage);
    }
    
    const row = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('create_ticket')
                .setLabel(ticketSettings.buttonLabel || 'Create Ticket')
                .setStyle(ButtonStyle.Primary)
                .setEmoji(ticketSettings.buttonEmoji || '🎫')
        );
    
    await message.channel.send({ embeds: [panelEmbed], components: [row] });
    
    if (interaction) {
        await interaction.update({
            embeds: [new EmbedBuilder()
                .setColor(config.colors.success)
                .setDescription(`${config.emojis.success} Ticket panel sent!`)
            ],
            components: []
        });
    } else {
        message.reply({ embeds: [successEmbed('Ticket panel sent!')] });
    }
}

async function showTicketSettings(message, guildSettings) {
    const ts = guildSettings?.tickets || {};
    
    const embed = new EmbedBuilder()
        .setColor(config.colors.primary)
        .setTitle('🎫 Ticket Settings')
        .addFields(
            { name: '📁 Category', value: ts.categoryId ? `<#${ts.categoryId}>` : 'Not set', inline: true },
            { name: '📝 Log Channel', value: ts.logChannelId ? `<#${ts.logChannelId}>` : 'Not set', inline: true },
            { name: '👥 Support Role', value: ts.supportRoleId ? `<@&${ts.supportRoleId}>` : 'Not set', inline: true },
            { name: '🎨 Panel Title', value: ts.panelTitle || 'Support Tickets', inline: true },
            { name: '🔘 Button Label', value: ts.buttonLabel || 'Create Ticket', inline: true },
            { name: '📊 Total Tickets', value: `${ts.ticketCount || 0}`, inline: true }
        )
        .setFooter({ text: message.guild.name, iconURL: message.guild.iconURL() })
        .setTimestamp();
    
    message.reply({ embeds: [embed] });
}

async function closeTicket(client, message, guildSettings) {
    // Check if current channel is a ticket
    const ticket = await Ticket.findOne({ 
        guildId: message.guild.id, 
        channelId: message.channel.id,
        status: 'open'
    });
    
    if (!ticket) {
        return message.reply({ embeds: [errorEmbed('This is not a ticket channel!')] });
    }
    
    const reason = message.content.split(' ').slice(2).join(' ') || 'No reason provided';
    
    const embed = new EmbedBuilder()
        .setColor(config.colors.warning)
        .setTitle('🎫 Close Ticket')
        .setDescription(`Are you sure you want to close this ticket?\n\n**Reason:** ${reason}`)
        .setFooter({ text: 'This ticket will be deleted in 5 seconds after confirmation' });
    
    const row = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('confirm_close_ticket')
                .setLabel('Close')
                .setStyle(ButtonStyle.Danger)
                .setEmoji('🔒'),
            new ButtonBuilder()
                .setCustomId('cancel_close_ticket')
                .setLabel('Cancel')
                .setStyle(ButtonStyle.Secondary)
        );
    
    const response = await message.reply({ embeds: [embed], components: [row] });
    
    const collector = response.createMessageComponentCollector({
        filter: i => i.user.id === message.author.id,
        time: 30000,
        max: 1
    });
    
    collector.on('collect', async (interaction) => {
        if (interaction.customId === 'confirm_close_ticket') {
            // Update ticket status
            ticket.status = 'closed';
            ticket.closedAt = new Date();
            ticket.closedBy = message.author.id;
            ticket.closeReason = reason;
            await ticket.save();
            
            // Log closure
            const logChannelId = guildSettings?.tickets?.logChannelId;
            if (logChannelId) {
                const logChannel = message.guild.channels.cache.get(logChannelId);
                if (logChannel) {
                    const logEmbed = new EmbedBuilder()
                        .setColor(config.colors.error)
                        .setTitle('🎫 Ticket Closed')
                        .addFields(
                            { name: 'Ticket', value: `#${ticket.ticketNumber}`, inline: true },
                            { name: 'Opened By', value: `<@${ticket.userId}>`, inline: true },
                            { name: 'Closed By', value: `${message.author}`, inline: true },
                            { name: 'Reason', value: reason, inline: false }
                        )
                        .setTimestamp();
                    
                    logChannel.send({ embeds: [logEmbed] });
                }
            }
            
            await interaction.update({
                embeds: [new EmbedBuilder()
                    .setColor(config.colors.error)
                    .setDescription('🔒 Ticket closing in 5 seconds...')
                ],
                components: []
            });
            
            setTimeout(() => {
                message.channel.delete().catch(() => {});
            }, 5000);
        } else {
            await interaction.update({
                embeds: [new EmbedBuilder()
                    .setColor(config.colors.primary)
                    .setDescription('Ticket close cancelled.')
                ],
                components: []
            });
        }
    });
}

async function addToTicket(message, args) {
    const ticket = await Ticket.findOne({ 
        guildId: message.guild.id, 
        channelId: message.channel.id,
        status: 'open'
    });
    
    if (!ticket) {
        return message.reply({ embeds: [errorEmbed('This is not a ticket channel!')] });
    }
    
    const user = message.mentions.members.first() || message.guild.members.cache.get(args[0]);
    
    if (!user) {
        return message.reply({ embeds: [errorEmbed('Please mention a user to add.')] });
    }
    
    await message.channel.permissionOverwrites.edit(user.id, {
        ViewChannel: true,
        SendMessages: true,
        ReadMessageHistory: true
    });
    
    message.reply({ embeds: [successEmbed(`Added ${user} to the ticket!`)] });
}

async function removeFromTicket(message, args) {
    const ticket = await Ticket.findOne({ 
        guildId: message.guild.id, 
        channelId: message.channel.id,
        status: 'open'
    });
    
    if (!ticket) {
        return message.reply({ embeds: [errorEmbed('This is not a ticket channel!')] });
    }
    
    const user = message.mentions.members.first() || message.guild.members.cache.get(args[0]);
    
    if (!user) {
        return message.reply({ embeds: [errorEmbed('Please mention a user to remove.')] });
    }
    
    if (user.id === ticket.userId) {
        return message.reply({ embeds: [errorEmbed('Cannot remove the ticket creator!')] });
    }
    
    await message.channel.permissionOverwrites.delete(user.id);
    
    message.reply({ embeds: [successEmbed(`Removed ${user} from the ticket!`)] });
}

async function claimTicket(message) {
    const ticket = await Ticket.findOne({ 
        guildId: message.guild.id, 
        channelId: message.channel.id,
        status: 'open'
    });
    
    if (!ticket) {
        return message.reply({ embeds: [errorEmbed('This is not a ticket channel!')] });
    }
    
    if (ticket.claimedBy) {
        return message.reply({ embeds: [errorEmbed(`This ticket is already claimed by <@${ticket.claimedBy}>!`)] });
    }
    
    ticket.claimedBy = message.author.id;
    ticket.claimedAt = new Date();
    await ticket.save();
    
    message.reply({ embeds: [successEmbed(`${message.author} claimed this ticket!`)] });
}

async function unclaimTicket(message) {
    const ticket = await Ticket.findOne({ 
        guildId: message.guild.id, 
        channelId: message.channel.id,
        status: 'open'
    });
    
    if (!ticket) {
        return message.reply({ embeds: [errorEmbed('This is not a ticket channel!')] });
    }
    
    if (!ticket.claimedBy) {
        return message.reply({ embeds: [errorEmbed('This ticket is not claimed!')] });
    }
    
    ticket.claimedBy = null;
    ticket.claimedAt = null;
    await ticket.save();
    
    message.reply({ embeds: [successEmbed('Ticket unclaimed!')] });
}

async function renameTicket(message, args) {
    const ticket = await Ticket.findOne({ 
        guildId: message.guild.id, 
        channelId: message.channel.id,
        status: 'open'
    });
    
    if (!ticket) {
        return message.reply({ embeds: [errorEmbed('This is not a ticket channel!')] });
    }
    
    const newName = args.join('-');
    if (!newName) {
        return message.reply({ embeds: [errorEmbed('Please provide a new name.')] });
    }
    
    await message.channel.setName(`ticket-${newName}`);
    message.reply({ embeds: [successEmbed(`Ticket renamed to ticket-${newName}!`)] });
}

async function createTranscript(client, message) {
    const ticket = await Ticket.findOne({ 
        guildId: message.guild.id, 
        channelId: message.channel.id
    });
    
    if (!ticket) {
        return message.reply({ embeds: [errorEmbed('This is not a ticket channel!')] });
    }
    
    const statusMsg = await message.reply({
        embeds: [new EmbedBuilder()
            .setColor(config.colors.warning)
            .setDescription('⏳ Creating transcript...')
        ]
    });
    
    // Fetch all messages
    let messages = [];
    let lastId;
    
    while (true) {
        const fetched = await message.channel.messages.fetch({
            limit: 100,
            ...(lastId && { before: lastId })
        });
        
        if (fetched.size === 0) break;
        
        messages.push(...fetched.values());
        lastId = fetched.last().id;
        
        if (fetched.size < 100) break;
    }
    
    messages = messages.reverse();
    
    // Create HTML transcript
    let html = `<!DOCTYPE html>
<html>
<head>
    <title>Ticket #${ticket.ticketNumber} Transcript</title>
    <style>
        body { font-family: 'Segoe UI', sans-serif; background: #36393f; color: #dcddde; padding: 20px; }
        .message { display: flex; padding: 10px; margin: 5px 0; }
        .message:hover { background: #32353b; }
        .avatar { width: 40px; height: 40px; border-radius: 50%; margin-right: 15px; }
        .content { flex: 1; }
        .author { font-weight: 600; color: #fff; }
        .timestamp { color: #72767d; font-size: 12px; margin-left: 8px; }
        .text { margin-top: 5px; }
        .header { background: #202225; padding: 20px; border-radius: 8px; margin-bottom: 20px; }
        .embed { background: #2f3136; border-left: 4px solid #5865f2; padding: 10px; margin: 10px 0; border-radius: 4px; }
    </style>
</head>
<body>
    <div class="header">
        <h1>Ticket #${ticket.ticketNumber}</h1>
        <p>Created: ${ticket.createdAt.toLocaleString()}</p>
        <p>User: ${ticket.userId}</p>
        <p>Messages: ${messages.length}</p>
    </div>`;
    
    for (const msg of messages) {
        const timestamp = new Date(msg.createdTimestamp).toLocaleString();
        html += `
    <div class="message">
        <img class="avatar" src="${msg.author.displayAvatarURL({ format: 'png', size: 64 })}" alt="avatar">
        <div class="content">
            <span class="author">${msg.author.tag}</span>
            <span class="timestamp">${timestamp}</span>
            <div class="text">${msg.content || '[No content]'}</div>
            ${msg.embeds.length ? '<div class="embed">[Embed]</div>' : ''}
            ${msg.attachments.size ? `<div>[${msg.attachments.size} attachment(s)]</div>` : ''}
        </div>
    </div>`;
    }
    
    html += `
</body>
</html>`;
    
    const buffer = Buffer.from(html, 'utf-8');
    
    await statusMsg.edit({
        embeds: [new EmbedBuilder()
            .setColor(config.colors.success)
            .setDescription(`${config.emojis.success} Transcript created!`)
        ],
        files: [{
            attachment: buffer,
            name: `transcript-${ticket.ticketNumber}.html`
        }]
    });
}

async function setCategoryChannel(message, args, guildSettings) {
    const categoryId = args[0];
    if (!categoryId) {
        return message.reply({ embeds: [errorEmbed('Please provide a category ID.')] });
    }
    
    const category = message.guild.channels.cache.get(categoryId);
    if (!category || category.type !== ChannelType.GuildCategory) {
        return message.reply({ embeds: [errorEmbed('Invalid category ID.')] });
    }
    
    await Guild.findOneAndUpdate(
        { guildId: message.guild.id },
        { 'tickets.categoryId': categoryId },
        { upsert: true }
    );
    
    message.reply({ embeds: [successEmbed(`Ticket category set to ${category.name}!`)] });
}

async function setLogChannel(message, args, guildSettings) {
    const channel = message.mentions.channels.first() || message.guild.channels.cache.get(args[0]);
    
    if (!channel || channel.type !== ChannelType.GuildText) {
        return message.reply({ embeds: [errorEmbed('Please mention a valid text channel.')] });
    }
    
    await Guild.findOneAndUpdate(
        { guildId: message.guild.id },
        { 'tickets.logChannelId': channel.id },
        { upsert: true }
    );
    
    message.reply({ embeds: [successEmbed(`Ticket log channel set to ${channel}!`)] });
}

async function setSupportRole(message, args, guildSettings) {
    const role = message.mentions.roles.first() || message.guild.roles.cache.get(args[0]);
    
    if (!role) {
        return message.reply({ embeds: [errorEmbed('Please mention a valid role.')] });
    }
    
    await Guild.findOneAndUpdate(
        { guildId: message.guild.id },
        { 'tickets.supportRoleId': role.id },
        { upsert: true }
    );
    
    message.reply({ embeds: [successEmbed(`Support role set to ${role}!`)] });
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
