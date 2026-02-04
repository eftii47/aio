const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType, PermissionFlagsBits } = require('discord.js');
const Guild = require('../models/Guild');
const Ticket = require('../models/Ticket');

module.exports = {
    async handleButton(client, interaction, args) {
        const action = args[0];
        
        switch (action) {
            case 'create':
                await createTicket(client, interaction);
                break;
            case 'close':
            case 'confirm':
                if (args[1] === 'close') {
                    await confirmClose(client, interaction);
                }
                break;
            case 'cancel':
                if (args[1] === 'close') {
                    await interaction.message.delete().catch(() => {});
                }
                break;
            case 'reopen':
                await reopenTicket(client, interaction);
                break;
            case 'delete':
                await deleteTicket(client, interaction);
                break;
            case 'claim':
                await claimTicket(client, interaction);
                break;
            case 'transcript':
                await createTranscript(client, interaction);
                break;
        }
    },
    
    async handleModal(client, interaction) {
        const [, , action] = interaction.customId.split('_');
        
        if (action === 'reason') {
            const reason = interaction.fields.getTextInputValue('reason');
            await createTicketWithReason(client, interaction, reason);
        }
    }
};

async function createTicket(client, interaction) {
    const settings = await Guild.findOne({ guildId: interaction.guild.id });
    
    if (!settings?.tickets?.enabled) {
        return interaction.reply({
            content: '❌ Ticket system is not configured.',
            ephemeral: true
        });
    }
    
    // Check for existing open ticket
    const existingTicket = await Ticket.findOne({
        guildId: interaction.guild.id,
        oduserId: interaction.user.id,
        closed: false
    });
    
    if (existingTicket) {
        return interaction.reply({
            content: `❌ You already have an open ticket: <#${existingTicket.channelId}>`,
            ephemeral: true
        });
    }
    
    // Check ticket limit
    const userTickets = await Ticket.countDocuments({
        guildId: interaction.guild.id,
        userId: interaction.user.id
    });
    
    const maxTickets = settings.tickets.maxTicketsPerUser || 5;
    if (userTickets >= maxTickets) {
        return interaction.reply({
            content: `❌ You have reached the maximum number of tickets (${maxTickets}).`,
            ephemeral: true
        });
    }
    
    await interaction.deferReply({ ephemeral: true });
    
    // Get ticket number
    const ticketCount = await Ticket.countDocuments({ guildId: interaction.guild.id }) + 1;
    
    // Create ticket channel
    const category = interaction.guild.channels.cache.get(settings.tickets.categoryId);
    
    const permissionOverwrites = [
        {
            id: interaction.guild.id,
            deny: [PermissionFlagsBits.ViewChannel]
        },
        {
            id: interaction.user.id,
            allow: [
                PermissionFlagsBits.ViewChannel,
                PermissionFlagsBits.SendMessages,
                PermissionFlagsBits.ReadMessageHistory,
                PermissionFlagsBits.AttachFiles
            ]
        },
        {
            id: client.user.id,
            allow: [
                PermissionFlagsBits.ViewChannel,
                PermissionFlagsBits.SendMessages,
                PermissionFlagsBits.ManageChannels,
                PermissionFlagsBits.ManageMessages
            ]
        }
    ];
    
    // Add support roles
    if (settings.tickets.supportRoles) {
        for (const roleId of settings.tickets.supportRoles) {
            permissionOverwrites.push({
                id: roleId,
                allow: [
                    PermissionFlagsBits.ViewChannel,
                    PermissionFlagsBits.SendMessages,
                    PermissionFlagsBits.ReadMessageHistory,
                    PermissionFlagsBits.ManageMessages
                ]
            });
        }
    }
    
    const ticketChannel = await interaction.guild.channels.create({
        name: `ticket-${ticketCount.toString().padStart(4, '0')}`,
        type: ChannelType.GuildText,
        parent: category,
        permissionOverwrites
    });
    
    // Create ticket embed
    const ticketEmbed = new EmbedBuilder()
        .setColor('#5865F2')
        .setTitle(`Ticket #${ticketCount.toString().padStart(4, '0')}`)
        .setDescription(settings.tickets.welcomeMessage || 'Thank you for creating a ticket! Our support team will be with you shortly.')
        .addFields(
            { name: '👤 Created by', value: `${interaction.user}`, inline: true },
            { name: '📅 Created at', value: `<t:${Math.floor(Date.now() / 1000)}:F>`, inline: true }
        )
        .setFooter({ text: interaction.guild.name, iconURL: interaction.guild.iconURL() })
        .setTimestamp();
    
    // Create action buttons
    const buttons = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('ticket_close')
            .setLabel('Close')
            .setEmoji('🔒')
            .setStyle(ButtonStyle.Danger),
        new ButtonBuilder()
            .setCustomId('ticket_claim')
            .setLabel('Claim')
            .setEmoji('✋')
            .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId('ticket_transcript')
            .setLabel('Transcript')
            .setEmoji('📝')
            .setStyle(ButtonStyle.Secondary)
    );
    
    await ticketChannel.send({
        content: `${interaction.user} ${settings.tickets.supportRoles?.map(r => `<@&${r}>`).join(' ') || ''}`,
        embeds: [ticketEmbed],
        components: [buttons]
    });
    
    // Save ticket to database
    await Ticket.create({
        guildId: interaction.guild.id,
        channelId: ticketChannel.id,
        oduserId: interaction.user.id,
        ticketNumber: ticketCount,
        participants: [interaction.user.id]
    });
    
    await interaction.editReply({
        content: `✅ Ticket created! ${ticketChannel}`
    });
}

async function confirmClose(client, interaction) {
    const ticket = await Ticket.findOne({
        guildId: interaction.guild.id,
        channelId: interaction.channel.id,
        closed: false
    });
    
    if (!ticket) return;
    
    // Update ticket
    await Ticket.findOneAndUpdate(
        { _id: ticket._id },
        { 
            closed: true, 
            closedAt: new Date(),
            closedBy: interaction.user.id
        }
    );
    
    // Update channel
    await interaction.channel.setName(`closed-${interaction.channel.name.replace('ticket-', '')}`);
    
    // Remove user access
    await interaction.channel.permissionOverwrites.edit(ticket.userId, {
        SendMessages: false
    });
    
    // Send close message
    const closeEmbed = new EmbedBuilder()
        .setColor('#FF0000')
        .setTitle('🔒 Ticket Closed')
        .setDescription(`This ticket has been closed by ${interaction.user}.`)
        .addFields(
            { name: 'Closed at', value: `<t:${Math.floor(Date.now() / 1000)}:F>` }
        )
        .setTimestamp();
    
    const buttons = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('ticket_reopen')
            .setLabel('Reopen')
            .setEmoji('🔓')
            .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
            .setCustomId('ticket_delete')
            .setLabel('Delete')
            .setEmoji('🗑️')
            .setStyle(ButtonStyle.Danger),
        new ButtonBuilder()
            .setCustomId('ticket_transcript')
            .setLabel('Transcript')
            .setEmoji('📝')
            .setStyle(ButtonStyle.Secondary)
    );
    
    await interaction.update({ embeds: [closeEmbed], components: [buttons] });
}

async function reopenTicket(client, interaction) {
    const ticket = await Ticket.findOne({
        guildId: interaction.guild.id,
        channelId: interaction.channel.id,
        closed: true
    });
    
    if (!ticket) {
        return interaction.reply({
            content: '❌ This ticket cannot be reopened.',
            ephemeral: true
        });
    }
    
    // Update ticket
    await Ticket.findOneAndUpdate(
        { _id: ticket._id },
        { closed: false, closedAt: null, closedBy: null }
    );
    
    // Update channel
    await interaction.channel.setName(`ticket-${ticket.ticketNumber.toString().padStart(4, '0')}`);
    
    // Restore user access
    await interaction.channel.permissionOverwrites.edit(ticket.userId, {
        SendMessages: true
    });
    
    const embed = new EmbedBuilder()
        .setColor('#00FF00')
        .setDescription(`🔓 Ticket reopened by ${interaction.user}.`)
        .setTimestamp();
    
    await interaction.reply({ embeds: [embed] });
}

async function deleteTicket(client, interaction) {
    const ticket = await Ticket.findOne({
        guildId: interaction.guild.id,
        channelId: interaction.channel.id
    });
    
    if (!ticket) {
        return interaction.reply({
            content: '❌ This is not a ticket channel.',
            ephemeral: true
        });
    }
    
    await interaction.reply({
        embeds: [
            new EmbedBuilder()
                .setColor('#FF0000')
                .setDescription('🗑️ This ticket will be deleted in 5 seconds...')
        ]
    });
    
    setTimeout(async () => {
        await interaction.channel.delete().catch(() => {});
    }, 5000);
}

async function claimTicket(client, interaction) {
    const ticket = await Ticket.findOne({
        guildId: interaction.guild.id,
        channelId: interaction.channel.id,
        closed: false
    });
    
    if (!ticket) {
        return interaction.reply({
            content: '❌ This ticket cannot be claimed.',
            ephemeral: true
        });
    }
    
    if (ticket.claimedBy) {
        return interaction.reply({
            content: `❌ This ticket is already claimed by <@${ticket.claimedBy}>.`,
            ephemeral: true
        });
    }
    
    // Update ticket
    await Ticket.findOneAndUpdate(
        { _id: ticket._id },
        { claimedBy: interaction.user.id }
    );
    
    const embed = new EmbedBuilder()
        .setColor('#00FF00')
        .setDescription(`✋ This ticket has been claimed by ${interaction.user}.`)
        .setTimestamp();
    
    await interaction.reply({ embeds: [embed] });
}

async function createTranscript(client, interaction) {
    await interaction.deferReply({ ephemeral: true });
    
    try {
        // Fetch all messages
        const messages = await interaction.channel.messages.fetch({ limit: 100 });
        const sortedMessages = messages.sort((a, b) => a.createdTimestamp - b.createdTimestamp);
        
        // Create transcript
        let transcript = `Ticket Transcript - ${interaction.channel.name}\n`;
        transcript += `Server: ${interaction.guild.name}\n`;
        transcript += `Created: ${new Date().toISOString()}\n`;
        transcript += '='.repeat(50) + '\n\n';
        
        sortedMessages.forEach(msg => {
            const time = msg.createdAt.toISOString();
            transcript += `[${time}] ${msg.author.tag}:\n`;
            transcript += msg.content || '[No text content]';
            
            if (msg.attachments.size > 0) {
                transcript += '\nAttachments: ' + msg.attachments.map(a => a.url).join(', ');
            }
            
            if (msg.embeds.length > 0) {
                transcript += '\n[Contains embed]';
            }
            
            transcript += '\n\n';
        });
        
        // Send as file
        const buffer = Buffer.from(transcript, 'utf-8');
        
        await interaction.editReply({
            content: '📝 Here is the ticket transcript:',
            files: [{
                attachment: buffer,
                name: `transcript-${interaction.channel.name}.txt`
            }]
        });
        
    } catch (error) {
        console.error('Transcript error:', error);
        await interaction.editReply({
            content: '❌ Failed to create transcript.'
        });
    }
}
