const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const ms = require('ms');
const Giveaway = require('../../models/Giveaway');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('giveaway')
        .setDescription('Manage giveaways')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
        .addSubcommand(subcommand =>
            subcommand
                .setName('start')
                .setDescription('Start a new giveaway')
                .addStringOption(option =>
                    option.setName('duration')
                        .setDescription('Giveaway duration (e.g., 1h, 1d, 1w)')
                        .setRequired(true))
                .addIntegerOption(option =>
                    option.setName('winners')
                        .setDescription('Number of winners')
                        .setMinValue(1)
                        .setMaxValue(25)
                        .setRequired(true))
                .addStringOption(option =>
                    option.setName('prize')
                        .setDescription('Prize description')
                        .setRequired(true))
                .addChannelOption(option =>
                    option.setName('channel')
                        .setDescription('Channel to host the giveaway'))
                .addRoleOption(option =>
                    option.setName('required_role')
                        .setDescription('Role required to enter'))
                .addIntegerOption(option =>
                    option.setName('required_messages')
                        .setDescription('Minimum messages required to enter')
                        .setMinValue(1)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('end')
                .setDescription('End a giveaway early')
                .addStringOption(option =>
                    option.setName('message_id')
                        .setDescription('Giveaway message ID')
                        .setRequired(true)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('reroll')
                .setDescription('Reroll giveaway winners')
                .addStringOption(option =>
                    option.setName('message_id')
                        .setDescription('Giveaway message ID')
                        .setRequired(true))
                .addIntegerOption(option =>
                    option.setName('winners')
                        .setDescription('Number of winners to reroll')
                        .setMinValue(1)
                        .setMaxValue(25)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('list')
                .setDescription('List all active giveaways')),
    
    async execute(interaction, client) {
        const subcommand = interaction.options.getSubcommand();
        
        switch (subcommand) {
            case 'start':
                await startGiveaway(interaction, client);
                break;
            case 'end':
                await endGiveaway(interaction, client);
                break;
            case 'reroll':
                await rerollGiveaway(interaction, client);
                break;
            case 'list':
                await listGiveaways(interaction, client);
                break;
        }
    }
};

async function startGiveaway(interaction, client) {
    const durationStr = interaction.options.getString('duration');
    const winnersCount = interaction.options.getInteger('winners');
    const prize = interaction.options.getString('prize');
    const channel = interaction.options.getChannel('channel') || interaction.channel;
    const requiredRole = interaction.options.getRole('required_role');
    const requiredMessages = interaction.options.getInteger('required_messages');
    
    // Parse duration
    const duration = ms(durationStr);
    if (!duration || duration < 10000) {
        return interaction.reply({
            content: '❌ Invalid duration. Minimum is 10 seconds.',
            ephemeral: true
        });
    }
    
    const endTime = Date.now() + duration;
    
    // Create giveaway embed
    const embed = new EmbedBuilder()
        .setColor('#FF69B4')
        .setTitle('🎉 GIVEAWAY 🎉')
        .setDescription(`**Prize:** ${prize}`)
        .addFields(
            { name: '⏰ Ends', value: `<t:${Math.floor(endTime / 1000)}:R>`, inline: true },
            { name: '🏆 Winners', value: `${winnersCount}`, inline: true },
            { name: '🎫 Entries', value: '0', inline: true },
            { name: '👤 Hosted by', value: `${interaction.user}`, inline: false }
        )
        .setTimestamp(endTime)
        .setFooter({ text: 'Click the button below to enter!' });
    
    if (requiredRole) {
        embed.addFields({ name: '🔒 Required Role', value: `${requiredRole}`, inline: true });
    }
    
    if (requiredMessages) {
        embed.addFields({ name: '💬 Required Messages', value: `${requiredMessages}`, inline: true });
    }
    
    // Create button
    const button = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('giveaway_enter')
            .setLabel('🎉 Enter Giveaway')
            .setStyle(ButtonStyle.Primary)
    );
    
    // Send giveaway message
    const giveawayMessage = await channel.send({
        embeds: [embed],
        components: [button]
    });
    
    // Save to database
    await Giveaway.create({
        guildId: interaction.guild.id,
        channelId: channel.id,
        messageId: giveawayMessage.id,
        hostId: interaction.user.id,
        prize,
        winnersCount,
        endTime: new Date(endTime),
        requiredRole: requiredRole?.id,
        requiredMessages,
        entries: [],
        ended: false
    });
    
    await interaction.reply({
        embeds: [
            new EmbedBuilder()
                .setColor('#00FF00')
                .setDescription(`✅ Giveaway started in ${channel}!`)
        ],
        ephemeral: true
    });
    
    // Schedule giveaway end
    setTimeout(() => endGiveawayById(client, giveawayMessage.id), duration);
}

async function endGiveaway(interaction, client) {
    const messageId = interaction.options.getString('message_id');
    
    const giveaway = await Giveaway.findOne({
        guildId: interaction.guild.id,
        messageId,
        ended: false
    });
    
    if (!giveaway) {
        return interaction.reply({
            content: '❌ Giveaway not found or already ended.',
            ephemeral: true
        });
    }
    
    await interaction.deferReply({ ephemeral: true });
    await endGiveawayById(client, messageId);
    
    await interaction.editReply({
        embeds: [
            new EmbedBuilder()
                .setColor('#00FF00')
                .setDescription('✅ Giveaway ended!')
        ]
    });
}

async function endGiveawayById(client, messageId) {
    const giveaway = await Giveaway.findOne({ messageId, ended: false });
    if (!giveaway) return;
    
    const guild = client.guilds.cache.get(giveaway.guildId);
    if (!guild) return;
    
    const channel = guild.channels.cache.get(giveaway.channelId);
    if (!channel) return;
    
    const message = await channel.messages.fetch(messageId).catch(() => null);
    if (!message) return;
    
    // Select winners
    const entries = giveaway.entries;
    const winnersCount = Math.min(giveaway.winnersCount, entries.length);
    
    let winners = [];
    if (entries.length > 0) {
        const shuffled = entries.sort(() => Math.random() - 0.5);
        winners = shuffled.slice(0, winnersCount);
    }
    
    // Update embed
    const embed = EmbedBuilder.from(message.embeds[0])
        .setColor('#808080')
        .setTitle('🎉 GIVEAWAY ENDED 🎉')
        .setFields(
            { name: '🏆 Prize', value: giveaway.prize, inline: false },
            { name: '👑 Winners', value: winners.length > 0 ? winners.map(id => `<@${id}>`).join('\n') : 'No valid entries', inline: false },
            { name: '🎫 Total Entries', value: `${entries.length}`, inline: true },
            { name: '👤 Hosted by', value: `<@${giveaway.hostId}>`, inline: true }
        )
        .setFooter({ text: 'Giveaway ended' });
    
    // Disable button
    const disabledButton = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('giveaway_ended')
            .setLabel('Giveaway Ended')
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(true)
    );
    
    await message.edit({ embeds: [embed], components: [disabledButton] });
    
    // Announce winners
    if (winners.length > 0) {
        await channel.send({
            content: `🎉 Congratulations ${winners.map(id => `<@${id}>`).join(', ')}! You won **${giveaway.prize}**!`
        });
    } else {
        await channel.send({
            content: `😢 No one entered the giveaway for **${giveaway.prize}**.`
        });
    }
    
    // Update database
    await Giveaway.findOneAndUpdate(
        { messageId },
        { ended: true, winners }
    );
}

async function rerollGiveaway(interaction, client) {
    const messageId = interaction.options.getString('message_id');
    const winnersCount = interaction.options.getInteger('winners') || 1;
    
    const giveaway = await Giveaway.findOne({
        guildId: interaction.guild.id,
        messageId,
        ended: true
    });
    
    if (!giveaway) {
        return interaction.reply({
            content: '❌ Giveaway not found or not ended yet.',
            ephemeral: true
        });
    }
    
    const entries = giveaway.entries.filter(id => !giveaway.winners.includes(id));
    const count = Math.min(winnersCount, entries.length);
    
    if (count === 0) {
        return interaction.reply({
            content: '❌ No valid entries to reroll.',
            ephemeral: true
        });
    }
    
    const shuffled = entries.sort(() => Math.random() - 0.5);
    const newWinners = shuffled.slice(0, count);
    
    // Get channel
    const channel = interaction.guild.channels.cache.get(giveaway.channelId);
    if (channel) {
        await channel.send({
            content: `🎉 New winner${count > 1 ? 's' : ''}: ${newWinners.map(id => `<@${id}>`).join(', ')}! Congratulations on winning **${giveaway.prize}**!`
        });
    }
    
    // Update database
    await Giveaway.findOneAndUpdate(
        { messageId },
        { $push: { winners: { $each: newWinners } } }
    );
    
    await interaction.reply({
        embeds: [
            new EmbedBuilder()
                .setColor('#00FF00')
                .setDescription(`✅ Rerolled ${count} new winner${count > 1 ? 's' : ''}!`)
        ],
        ephemeral: true
    });
}

async function listGiveaways(interaction, client) {
    const giveaways = await Giveaway.find({
        guildId: interaction.guild.id,
        ended: false
    });
    
    if (giveaways.length === 0) {
        return interaction.reply({
            embeds: [
                new EmbedBuilder()
                    .setColor('#5865F2')
                    .setDescription('🎉 No active giveaways.')
            ],
            ephemeral: true
        });
    }
    
    const embed = new EmbedBuilder()
        .setColor('#5865F2')
        .setTitle(`🎉 Active Giveaways (${giveaways.length})`)
        .setDescription(
            giveaways.map(g => 
                `**${g.prize}**\n` +
                `Channel: <#${g.channelId}>\n` +
                `Ends: <t:${Math.floor(g.endTime.getTime() / 1000)}:R>\n` +
                `Entries: ${g.entries.length}`
            ).join('\n\n')
        )
        .setTimestamp();
    
    await interaction.reply({ embeds: [embed], ephemeral: true });
}

// Export for external use
module.exports.endGiveawayById = endGiveawayById;
