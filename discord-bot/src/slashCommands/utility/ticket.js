const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType } = require('discord.js');
const Guild = require('../../models/Guild');
const Ticket = require('../../models/Ticket');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('ticket')
        .setDescription('Ticket system commands')
        .addSubcommand(subcommand =>
            subcommand
                .setName('setup')
                .setDescription('Setup the ticket system')
                .addChannelOption(option =>
                    option.setName('channel')
                        .setDescription('Channel where the ticket panel will be sent')
                        .addChannelTypes(ChannelType.GuildText)
                        .setRequired(true))
                .addChannelOption(option =>
                    option.setName('category')
                        .setDescription('Category where tickets will be created')
                        .addChannelTypes(ChannelType.GuildCategory)
                        .setRequired(true))
                .addRoleOption(option =>
                    option.setName('support_role')
                        .setDescription('Role that can see and manage tickets')
                        .setRequired(true)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('panel')
                .setDescription('Send a ticket panel to a channel')
                .addChannelOption(option =>
                    option.setName('channel')
                        .setDescription('Channel to send the panel to')
                        .addChannelTypes(ChannelType.GuildText)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('close')
                .setDescription('Close the current ticket'))
        .addSubcommand(subcommand =>
            subcommand
                .setName('add')
                .setDescription('Add a user to the current ticket')
                .addUserOption(option =>
                    option.setName('user')
                        .setDescription('User to add to the ticket')
                        .setRequired(true)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('remove')
                .setDescription('Remove a user from the current ticket')
                .addUserOption(option =>
                    option.setName('user')
                        .setDescription('User to remove from the ticket')
                        .setRequired(true)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('rename')
                .setDescription('Rename the current ticket')
                .addStringOption(option =>
                    option.setName('name')
                        .setDescription('New name for the ticket')
                        .setRequired(true))),
    
    async execute(interaction, client) {
        const subcommand = interaction.options.getSubcommand();
        
        switch (subcommand) {
            case 'setup':
                await setupTickets(interaction, client);
                break;
            case 'panel':
                await sendPanel(interaction, client);
                break;
            case 'close':
                await closeTicket(interaction, client);
                break;
            case 'add':
                await addUser(interaction, client);
                break;
            case 'remove':
                await removeUser(interaction, client);
                break;
            case 'rename':
                await renameTicket(interaction, client);
                break;
        }
    }
};

async function setupTickets(interaction, client) {
    if (!interaction.member.permissions.has(PermissionFlagsBits.ManageGuild)) {
        return interaction.reply({
            content: '❌ You need the `Manage Server` permission to use this command.',
            ephemeral: true
        });
    }
    
    const channel = interaction.options.getChannel('channel');
    const category = interaction.options.getChannel('category');
    const supportRole = interaction.options.getRole('support_role');
    
    // Update settings
    await Guild.findOneAndUpdate(
        { guildId: interaction.guild.id },
        {
            $set: {
                'tickets.enabled': true,
                'tickets.categoryId': category.id,
                'tickets.supportRoles': [supportRole.id],
                'tickets.panelChannelId': channel.id
            }
        },
        { upsert: true }
    );
    
    // Send panel
    const panelEmbed = new EmbedBuilder()
        .setColor('#5865F2')
        .setTitle('🎫 Support Tickets')
        .setDescription('Click the button below to create a support ticket.\n\nOur support team will assist you as soon as possible.')
        .setFooter({ text: interaction.guild.name, iconURL: interaction.guild.iconURL() })
        .setTimestamp();
    
    const button = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('ticket_create')
            .setLabel('Create Ticket')
            .setEmoji('🎫')
            .setStyle(ButtonStyle.Primary)
    );
    
    await channel.send({ embeds: [panelEmbed], components: [button] });
    
    await interaction.reply({
        embeds: [
            new EmbedBuilder()
                .setColor('#00FF00')
                .setDescription(`✅ Ticket system has been set up!\n\n**Panel Channel:** ${channel}\n**Category:** ${category.name}\n**Support Role:** ${supportRole}`)
        ],
        ephemeral: true
    });
}

async function sendPanel(interaction, client) {
    if (!interaction.member.permissions.has(PermissionFlagsBits.ManageGuild)) {
        return interaction.reply({
            content: '❌ You need the `Manage Server` permission to use this command.',
            ephemeral: true
        });
    }
    
    const settings = await Guild.findOne({ guildId: interaction.guild.id });
    
    if (!settings?.tickets?.enabled) {
        return interaction.reply({
            content: '❌ Ticket system is not set up. Use `/ticket setup` first.',
            ephemeral: true
        });
    }
    
    const channel = interaction.options.getChannel('channel') || interaction.channel;
    
    const panelEmbed = new EmbedBuilder()
        .setColor('#5865F2')
        .setTitle('🎫 Support Tickets')
        .setDescription(settings.tickets.panelDescription || 'Click the button below to create a support ticket.\n\nOur support team will assist you as soon as possible.')
        .setFooter({ text: interaction.guild.name, iconURL: interaction.guild.iconURL() })
        .setTimestamp();
    
    const button = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('ticket_create')
            .setLabel(settings.tickets.buttonText || 'Create Ticket')
            .setEmoji(settings.tickets.buttonEmoji || '🎫')
            .setStyle(ButtonStyle.Primary)
    );
    
    await channel.send({ embeds: [panelEmbed], components: [button] });
    
    await interaction.reply({
        content: `✅ Panel sent to ${channel}!`,
        ephemeral: true
    });
}

async function closeTicket(interaction, client) {
    const ticket = await Ticket.findOne({
        guildId: interaction.guild.id,
        channelId: interaction.channel.id,
        closed: false
    });
    
    if (!ticket) {
        return interaction.reply({
            content: '❌ This is not a ticket channel.',
            ephemeral: true
        });
    }
    
    // Confirm close
    const confirmEmbed = new EmbedBuilder()
        .setColor('#FFA500')
        .setTitle('🎫 Close Ticket')
        .setDescription('Are you sure you want to close this ticket?');
    
    const buttons = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('ticket_confirm_close')
            .setLabel('Close')
            .setStyle(ButtonStyle.Danger),
        new ButtonBuilder()
            .setCustomId('ticket_cancel_close')
            .setLabel('Cancel')
            .setStyle(ButtonStyle.Secondary)
    );
    
    await interaction.reply({ embeds: [confirmEmbed], components: [buttons] });
}

async function addUser(interaction, client) {
    const ticket = await Ticket.findOne({
        guildId: interaction.guild.id,
        channelId: interaction.channel.id,
        closed: false
    });
    
    if (!ticket) {
        return interaction.reply({
            content: '❌ This is not a ticket channel.',
            ephemeral: true
        });
    }
    
    const user = interaction.options.getUser('user');
    
    // Check if user is already in ticket
    if (ticket.participants.includes(user.id)) {
        return interaction.reply({
            content: '❌ This user is already in the ticket.',
            ephemeral: true
        });
    }
    
    // Add permissions
    await interaction.channel.permissionOverwrites.edit(user.id, {
        ViewChannel: true,
        SendMessages: true,
        ReadMessageHistory: true
    });
    
    // Update database
    await Ticket.findOneAndUpdate(
        { _id: ticket._id },
        { $push: { participants: user.id } }
    );
    
    await interaction.reply({
        embeds: [
            new EmbedBuilder()
                .setColor('#00FF00')
                .setDescription(`✅ Added ${user} to the ticket.`)
        ]
    });
}

async function removeUser(interaction, client) {
    const ticket = await Ticket.findOne({
        guildId: interaction.guild.id,
        channelId: interaction.channel.id,
        closed: false
    });
    
    if (!ticket) {
        return interaction.reply({
            content: '❌ This is not a ticket channel.',
            ephemeral: true
        });
    }
    
    const user = interaction.options.getUser('user');
    
    // Can't remove ticket creator
    if (user.id === ticket.userId) {
        return interaction.reply({
            content: '❌ You cannot remove the ticket creator.',
            ephemeral: true
        });
    }
    
    // Remove permissions
    await interaction.channel.permissionOverwrites.delete(user.id);
    
    // Update database
    await Ticket.findOneAndUpdate(
        { _id: ticket._id },
        { $pull: { participants: user.id } }
    );
    
    await interaction.reply({
        embeds: [
            new EmbedBuilder()
                .setColor('#00FF00')
                .setDescription(`✅ Removed ${user} from the ticket.`)
        ]
    });
}

async function renameTicket(interaction, client) {
    const ticket = await Ticket.findOne({
        guildId: interaction.guild.id,
        channelId: interaction.channel.id,
        closed: false
    });
    
    if (!ticket) {
        return interaction.reply({
            content: '❌ This is not a ticket channel.',
            ephemeral: true
        });
    }
    
    const name = interaction.options.getString('name');
    const sanitizedName = name.toLowerCase().replace(/[^a-z0-9-]/g, '-');
    
    await interaction.channel.setName(`ticket-${sanitizedName}`);
    
    await interaction.reply({
        embeds: [
            new EmbedBuilder()
                .setColor('#00FF00')
                .setDescription(`✅ Ticket renamed to \`ticket-${sanitizedName}\`.`)
        ]
    });
}
