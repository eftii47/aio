const { 
    EmbedBuilder, 
    PermissionFlagsBits, 
    ActionRowBuilder, 
    ButtonBuilder, 
    ButtonStyle 
} = require('discord.js');
const Giveaway = require('../../models/Giveaway');
const config = require('../../config/config');
const ms = require('ms');

module.exports = {
    name: 'giveaway',
    description: 'Create and manage giveaways',
    aliases: ['gw', 'gstart', 'gcreate'],
    category: 'giveaway',
    usage: '<start/end/reroll/list/delete> [options]',
    examples: [
        ',,giveaway start 1h 1 Nitro Classic',
        ',,giveaway start 24h 3 Steam Gift Card',
        ',,giveaway end <messageId>',
        ',,giveaway reroll <messageId>',
        ',,giveaway list',
        ',,giveaway delete <messageId>'
    ],
    userPermissions: [PermissionFlagsBits.ManageGuild],
    cooldown: 5,
    
    async execute(client, message, args, guildSettings) {
        if (!args[0]) {
            return showGiveawayHelp(message);
        }
        
        const action = args[0].toLowerCase();
        
        switch (action) {
            case 'start':
            case 'create':
                return startGiveaway(client, message, args.slice(1));
                
            case 'end':
            case 'stop':
                return endGiveaway(client, message, args[1]);
                
            case 'reroll':
                return rerollGiveaway(client, message, args[1], args[2]);
                
            case 'list':
                return listGiveaways(message);
                
            case 'delete':
            case 'cancel':
                return deleteGiveaway(message, args[1]);
                
            case 'pause':
                return pauseGiveaway(message, args[1]);
                
            case 'resume':
            case 'unpause':
                return resumeGiveaway(client, message, args[1]);
                
            case 'edit':
                return editGiveaway(message, args.slice(1));
                
            default:
                return showGiveawayHelp(message);
        }
    }
};

function showGiveawayHelp(message) {
    const embed = new EmbedBuilder()
        .setColor(config.colors.primary)
        .setTitle('🎉 Giveaway System')
        .setDescription('Create and manage giveaways with ease!')
        .addFields(
            {
                name: '🚀 Start Giveaway',
                value: 
                    '`,,giveaway start <duration> <winners> <prize>`\n' +
                    'Example: `,,giveaway start 1d 2 Nitro Classic`'
            },
            {
                name: '🔧 Management',
                value: 
                    '`,,giveaway end <messageId>` - End a giveaway early\n' +
                    '`,,giveaway reroll <messageId> [winners]` - Reroll winners\n' +
                    '`,,giveaway pause <messageId>` - Pause a giveaway\n' +
                    '`,,giveaway resume <messageId>` - Resume a giveaway\n' +
                    '`,,giveaway delete <messageId>` - Delete a giveaway\n' +
                    '`,,giveaway list` - List all active giveaways'
            },
            {
                name: '⏱️ Duration Examples',
                value: '`1m` = 1 minute\n`1h` = 1 hour\n`1d` = 1 day\n`1w` = 1 week'
            }
        )
        .setFooter({ text: message.guild.name, iconURL: message.guild.iconURL() })
        .setTimestamp();
    
    return message.reply({ embeds: [embed] });
}

async function startGiveaway(client, message, args) {
    // Parse arguments: duration, winners, prize
    const duration = args[0];
    const winnersCount = parseInt(args[1]);
    const prize = args.slice(2).join(' ');
    
    if (!duration || !winnersCount || !prize) {
        return message.reply({
            embeds: [errorEmbed(
                'Invalid format!\n' +
                'Usage: `,,giveaway start <duration> <winners> <prize>`\n' +
                'Example: `,,giveaway start 1h 1 Discord Nitro`'
            )]
        });
    }
    
    // Parse duration
    const durationMs = ms(duration);
    if (!durationMs || durationMs < 10000) {
        return message.reply({
            embeds: [errorEmbed('Invalid duration! Minimum is 10 seconds.')]
        });
    }
    
    if (durationMs > 30 * 24 * 60 * 60 * 1000) {
        return message.reply({
            embeds: [errorEmbed('Duration cannot exceed 30 days!')]
        });
    }
    
    if (isNaN(winnersCount) || winnersCount < 1 || winnersCount > 20) {
        return message.reply({
            embeds: [errorEmbed('Winners must be between 1 and 20!')]
        });
    }
    
    const endTime = new Date(Date.now() + durationMs);
    
    // Create giveaway embed
    const giveawayEmbed = new EmbedBuilder()
        .setColor('#ff73fa')
        .setTitle('🎉 GIVEAWAY 🎉')
        .setDescription(
            `**Prize:** ${prize}\n\n` +
            `**Winners:** ${winnersCount}\n` +
            `**Hosted by:** ${message.author}\n\n` +
            `**Ends:** <t:${Math.floor(endTime.getTime() / 1000)}:R>\n\n` +
            `Click the button below to enter!`
        )
        .setFooter({ text: `Ends at` })
        .setTimestamp(endTime);
    
    const row = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('giveaway_enter')
                .setLabel('🎉 Enter (0)')
                .setStyle(ButtonStyle.Primary)
        );
    
    const giveawayMessage = await message.channel.send({ 
        embeds: [giveawayEmbed], 
        components: [row] 
    });
    
    // Save to database
    const giveaway = await Giveaway.create({
        guildId: message.guild.id,
        channelId: message.channel.id,
        messageId: giveawayMessage.id,
        hostId: message.author.id,
        prize,
        winnersCount,
        endTime,
        participants: [],
        status: 'active'
    });
    
    // Schedule end
    scheduleGiveawayEnd(client, giveaway);
    
    message.reply({ 
        embeds: [successEmbed(`Giveaway started! ID: \`${giveawayMessage.id}\``)] 
    }).then(m => setTimeout(() => m.delete().catch(() => {}), 5000));
}

async function endGiveaway(client, message, messageId) {
    if (!messageId) {
        return message.reply({ embeds: [errorEmbed('Please provide a giveaway message ID!')] });
    }
    
    const giveaway = await Giveaway.findOne({
        guildId: message.guild.id,
        messageId,
        status: 'active'
    });
    
    if (!giveaway) {
        return message.reply({ embeds: [errorEmbed('Giveaway not found or already ended!')] });
    }
    
    await endGiveawayById(client, giveaway);
    
    message.reply({ embeds: [successEmbed('Giveaway ended!')] });
}

async function endGiveawayById(client, giveaway) {
    try {
        const guild = client.guilds.cache.get(giveaway.guildId);
        if (!guild) return;
        
        const channel = guild.channels.cache.get(giveaway.channelId);
        if (!channel) return;
        
        const giveawayMessage = await channel.messages.fetch(giveaway.messageId).catch(() => null);
        if (!giveawayMessage) return;
        
        // Select winners
        const participants = giveaway.participants || [];
        const winnersCount = Math.min(giveaway.winnersCount, participants.length);
        
        let winners = [];
        let available = [...participants];
        
        for (let i = 0; i < winnersCount; i++) {
            if (available.length === 0) break;
            const winnerIndex = Math.floor(Math.random() * available.length);
            winners.push(available[winnerIndex]);
            available.splice(winnerIndex, 1);
        }
        
        // Update giveaway
        giveaway.status = 'ended';
        giveaway.winners = winners;
        giveaway.endedAt = new Date();
        await giveaway.save();
        
        // Update message
        const endedEmbed = new EmbedBuilder()
            .setColor('#808080')
            .setTitle('🎉 GIVEAWAY ENDED 🎉')
            .setDescription(
                `**Prize:** ${giveaway.prize}\n\n` +
                `**Winners:** ${winners.length > 0 ? winners.map(w => `<@${w}>`).join(', ') : 'No valid entries'}\n` +
                `**Hosted by:** <@${giveaway.hostId}>\n` +
                `**Entries:** ${participants.length}`
            )
            .setFooter({ text: 'Giveaway ended' })
            .setTimestamp();
        
        const disabledRow = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('giveaway_ended')
                    .setLabel(`🎉 Ended (${participants.length})`)
                    .setStyle(ButtonStyle.Secondary)
                    .setDisabled(true)
            );
        
        await giveawayMessage.edit({ embeds: [endedEmbed], components: [disabledRow] });
        
        // Announce winners
        if (winners.length > 0) {
            channel.send({
                content: `🎉 Congratulations ${winners.map(w => `<@${w}>`).join(', ')}! You won **${giveaway.prize}**!`,
                allowedMentions: { users: winners }
            });
        } else {
            channel.send({ content: '😢 No valid entries for this giveaway.' });
        }
    } catch (error) {
        console.error('Error ending giveaway:', error);
    }
}

async function rerollGiveaway(client, message, messageId, winnersCount = 1) {
    if (!messageId) {
        return message.reply({ embeds: [errorEmbed('Please provide a giveaway message ID!')] });
    }
    
    const giveaway = await Giveaway.findOne({
        guildId: message.guild.id,
        messageId,
        status: 'ended'
    });
    
    if (!giveaway) {
        return message.reply({ embeds: [errorEmbed('Giveaway not found or not ended yet!')] });
    }
    
    const participants = giveaway.participants.filter(p => !giveaway.winners.includes(p));
    const count = Math.min(parseInt(winnersCount) || 1, participants.length);
    
    if (participants.length === 0) {
        return message.reply({ embeds: [errorEmbed('No more participants to reroll!')] });
    }
    
    let newWinners = [];
    let available = [...participants];
    
    for (let i = 0; i < count; i++) {
        if (available.length === 0) break;
        const winnerIndex = Math.floor(Math.random() * available.length);
        newWinners.push(available[winnerIndex]);
        available.splice(winnerIndex, 1);
    }
    
    // Update winners list
    giveaway.winners = [...giveaway.winners, ...newWinners];
    await giveaway.save();
    
    message.channel.send({
        content: `🎉 New winner(s): ${newWinners.map(w => `<@${w}>`).join(', ')}! Congratulations, you won **${giveaway.prize}**!`,
        allowedMentions: { users: newWinners }
    });
    
    message.reply({ embeds: [successEmbed(`Rerolled ${newWinners.length} winner(s)!`)] });
}

async function listGiveaways(message) {
    const giveaways = await Giveaway.find({
        guildId: message.guild.id,
        status: 'active'
    }).sort({ endTime: 1 });
    
    if (giveaways.length === 0) {
        return message.reply({ embeds: [errorEmbed('No active giveaways in this server!')] });
    }
    
    const embed = new EmbedBuilder()
        .setColor(config.colors.primary)
        .setTitle('🎉 Active Giveaways')
        .setDescription(giveaways.map((g, i) => 
            `**${i + 1}.** [${g.prize}](https://discord.com/channels/${g.guildId}/${g.channelId}/${g.messageId})\n` +
            `   └ Ends <t:${Math.floor(g.endTime.getTime() / 1000)}:R> • ${g.participants.length} entries`
        ).join('\n\n'))
        .setFooter({ text: `${giveaways.length} active giveaway(s)` })
        .setTimestamp();
    
    message.reply({ embeds: [embed] });
}

async function deleteGiveaway(message, messageId) {
    if (!messageId) {
        return message.reply({ embeds: [errorEmbed('Please provide a giveaway message ID!')] });
    }
    
    const giveaway = await Giveaway.findOneAndDelete({
        guildId: message.guild.id,
        messageId
    });
    
    if (!giveaway) {
        return message.reply({ embeds: [errorEmbed('Giveaway not found!')] });
    }
    
    // Try to delete the message
    try {
        const channel = message.guild.channels.cache.get(giveaway.channelId);
        if (channel) {
            const msg = await channel.messages.fetch(messageId);
            await msg.delete();
        }
    } catch {
        // Message might already be deleted
    }
    
    message.reply({ embeds: [successEmbed('Giveaway deleted!')] });
}

async function pauseGiveaway(message, messageId) {
    if (!messageId) {
        return message.reply({ embeds: [errorEmbed('Please provide a giveaway message ID!')] });
    }
    
    const giveaway = await Giveaway.findOne({
        guildId: message.guild.id,
        messageId,
        status: 'active'
    });
    
    if (!giveaway) {
        return message.reply({ embeds: [errorEmbed('Giveaway not found or not active!')] });
    }
    
    giveaway.status = 'paused';
    giveaway.pausedAt = new Date();
    giveaway.remainingTime = giveaway.endTime.getTime() - Date.now();
    await giveaway.save();
    
    // Update message
    try {
        const channel = message.guild.channels.cache.get(giveaway.channelId);
        if (channel) {
            const giveawayMessage = await channel.messages.fetch(messageId);
            const pausedEmbed = EmbedBuilder.from(giveawayMessage.embeds[0])
                .setColor('#ffaa00')
                .setTitle('⏸️ GIVEAWAY PAUSED ⏸️');
            
            const pausedRow = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('giveaway_paused')
                        .setLabel(`⏸️ Paused (${giveaway.participants.length})`)
                        .setStyle(ButtonStyle.Secondary)
                        .setDisabled(true)
                );
            
            await giveawayMessage.edit({ embeds: [pausedEmbed], components: [pausedRow] });
        }
    } catch {
        // Message might be deleted
    }
    
    message.reply({ embeds: [successEmbed('Giveaway paused!')] });
}

async function resumeGiveaway(client, message, messageId) {
    if (!messageId) {
        return message.reply({ embeds: [errorEmbed('Please provide a giveaway message ID!')] });
    }
    
    const giveaway = await Giveaway.findOne({
        guildId: message.guild.id,
        messageId,
        status: 'paused'
    });
    
    if (!giveaway) {
        return message.reply({ embeds: [errorEmbed('Giveaway not found or not paused!')] });
    }
    
    // Calculate new end time
    const newEndTime = new Date(Date.now() + giveaway.remainingTime);
    
    giveaway.status = 'active';
    giveaway.endTime = newEndTime;
    giveaway.pausedAt = null;
    giveaway.remainingTime = null;
    await giveaway.save();
    
    // Update message
    try {
        const channel = message.guild.channels.cache.get(giveaway.channelId);
        if (channel) {
            const giveawayMessage = await channel.messages.fetch(messageId);
            
            const resumedEmbed = new EmbedBuilder()
                .setColor('#ff73fa')
                .setTitle('🎉 GIVEAWAY 🎉')
                .setDescription(
                    `**Prize:** ${giveaway.prize}\n\n` +
                    `**Winners:** ${giveaway.winnersCount}\n` +
                    `**Hosted by:** <@${giveaway.hostId}>\n\n` +
                    `**Ends:** <t:${Math.floor(newEndTime.getTime() / 1000)}:R>\n\n` +
                    `Click the button below to enter!`
                )
                .setFooter({ text: 'Ends at' })
                .setTimestamp(newEndTime);
            
            const row = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('giveaway_enter')
                        .setLabel(`🎉 Enter (${giveaway.participants.length})`)
                        .setStyle(ButtonStyle.Primary)
                );
            
            await giveawayMessage.edit({ embeds: [resumedEmbed], components: [row] });
        }
    } catch {
        // Message might be deleted
    }
    
    // Reschedule end
    scheduleGiveawayEnd(client, giveaway);
    
    message.reply({ embeds: [successEmbed('Giveaway resumed!')] });
}

async function editGiveaway(message, args) {
    // TODO: Implement edit functionality
    return message.reply({ embeds: [errorEmbed('Edit functionality coming soon!')] });
}

function scheduleGiveawayEnd(client, giveaway) {
    const timeUntilEnd = giveaway.endTime.getTime() - Date.now();
    
    if (timeUntilEnd <= 0) {
        endGiveawayById(client, giveaway);
        return;
    }
    
    // If more than 24 hours, we'll rely on periodic checks
    if (timeUntilEnd <= 24 * 60 * 60 * 1000) {
        setTimeout(() => {
            endGiveawayById(client, giveaway);
        }, timeUntilEnd);
    }
}

// Export for use in other files
module.exports.endGiveawayById = endGiveawayById;
module.exports.scheduleGiveawayEnd = scheduleGiveawayEnd;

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
