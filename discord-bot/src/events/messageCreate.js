const { Collection, PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const Guild = require('../models/Guild');
const User = require('../models/User');
const AutoResponder = require('../models/AutoResponder');
const AutoReact = require('../models/AutoReact');
const config = require('../config/config');

module.exports = {
    name: 'messageCreate',
    async execute(client, message) {
        // Ignore DMs for now (can be enabled for certain features)
        if (!message.guild) return;
        
        // Get guild settings
        let guildSettings = await Guild.findOne({ guildId: message.guild.id });
        if (!guildSettings) {
            guildSettings = await Guild.create({
                guildId: message.guild.id,
                guildName: message.guild.name
            });
        }
        
        // Check if user is blacklisted
        const userData = await User.findOne({ odId: message.author.id });
        if (userData?.blacklisted?.status) return;
        
        // Handle AFK
        await handleAfk(client, message, guildSettings);
        
        // Handle Auto Responder
        if (!message.author.bot) {
            await handleAutoResponder(message, guildSettings);
        }
        
        // Handle Auto React
        if (!message.author.bot) {
            await handleAutoReact(message, guildSettings);
        }
        
        // Handle Auto-Mod
        if (!message.author.bot && guildSettings.automod?.enabled) {
            const shouldDelete = await handleAutoMod(message, guildSettings);
            if (shouldDelete) return;
        }
        
        // Get prefix
        const prefix = guildSettings.prefix || config.prefix;
        
        // Check for no-prefix users (bot owners)
        const isNoPrefix = config.noPrefixUsers.includes(message.author.id) || userData?.noPrefix;
        
        // Handle prefix commands
        let args, commandName;
        
        if (message.content.startsWith(prefix)) {
            args = message.content.slice(prefix.length).trim().split(/ +/);
            commandName = args.shift().toLowerCase();
        } else if (isNoPrefix && !message.author.bot) {
            // No prefix mode for owners
            args = message.content.trim().split(/ +/);
            commandName = args.shift().toLowerCase();
        } else {
            return;
        }
        
        // Get command
        const command = client.commands.get(commandName) || 
                       client.commands.get(client.aliases.get(commandName));
        
        if (!command) return;
        
        // Check permissions
        if (command.userPermissions) {
            const missingPerms = message.member.permissions.missing(command.userPermissions);
            if (missingPerms.length > 0 && !config.ownerIds.includes(message.author.id)) {
                return message.reply({
                    embeds: [createErrorEmbed(`You need the following permissions: \`${missingPerms.join(', ')}\``)]
                });
            }
        }
        
        if (command.botPermissions) {
            const botMissingPerms = message.guild.members.me.permissions.missing(command.botPermissions);
            if (botMissingPerms.length > 0) {
                return message.reply({
                    embeds: [createErrorEmbed(`I need the following permissions: \`${botMissingPerms.join(', ')}\``)]
                });
            }
        }
        
        // Check if command is owner only
        if (command.ownerOnly && !config.ownerIds.includes(message.author.id)) {
            return message.reply({
                embeds: [createErrorEmbed('This command is only available to bot owners.')]
            });
        }
        
        // Check if command is premium only
        if (command.premiumOnly) {
            const isPremium = guildSettings.premium?.enabled || userData?.premium?.enabled;
            if (!isPremium && !config.ownerIds.includes(message.author.id)) {
                return message.reply({
                    embeds: [createErrorEmbed('This command requires premium. Use `,,premium` for more info.')]
                });
            }
        }
        
        // Handle cooldowns
        if (!client.cooldowns.has(command.name)) {
            client.cooldowns.set(command.name, new Collection());
        }
        
        const now = Date.now();
        const timestamps = client.cooldowns.get(command.name);
        const cooldownAmount = (command.cooldown || config.cooldowns.default) * 1000;
        
        if (timestamps.has(message.author.id) && !config.ownerIds.includes(message.author.id)) {
            const expirationTime = timestamps.get(message.author.id) + cooldownAmount;
            if (now < expirationTime) {
                const timeLeft = (expirationTime - now) / 1000;
                return message.reply({
                    embeds: [createErrorEmbed(`Please wait ${timeLeft.toFixed(1)}s before using \`${command.name}\` again.`)]
                });
            }
        }
        
        timestamps.set(message.author.id, now);
        setTimeout(() => timestamps.delete(message.author.id), cooldownAmount);
        
        // Execute command
        try {
            await command.execute(client, message, args, guildSettings);
            
            // Update user stats
            await User.findOneAndUpdate(
                { odId: message.author.id },
                { $inc: { 'stats.commandsUsed': 1 } },
                { upsert: true }
            );
        } catch (error) {
            console.error(`Error executing ${command.name}:`, error);
            message.reply({
                embeds: [createErrorEmbed('An error occurred while executing this command.')]
            });
        }
    }
};

// Handle AFK
async function handleAfk(client, message, guildSettings) {
    // Check if message author is AFK
    if (client.afk.has(message.author.id)) {
        const afkData = client.afk.get(message.author.id);
        client.afk.delete(message.author.id);
        
        await User.findOneAndUpdate(
            { odId: message.author.id },
            { $set: { 'afk.status': false } }
        );
        
        const timeSince = Date.now() - afkData.since;
        const duration = formatDuration(timeSince);
        
        message.reply({
            embeds: [new EmbedBuilder()
                .setColor(config.colors.success)
                .setDescription(`Welcome back! You were AFK for **${duration}**`)
            ]
        }).then(m => setTimeout(() => m.delete().catch(() => {}), 5000));
    }
    
    // Check mentioned users for AFK
    message.mentions.users.forEach(async (user) => {
        if (client.afk.has(user.id)) {
            const afkData = client.afk.get(user.id);
            const timeSince = Date.now() - afkData.since;
            const duration = formatDuration(timeSince);
            
            message.reply({
                embeds: [new EmbedBuilder()
                    .setColor(config.colors.warning)
                    .setDescription(`**${user.username}** is AFK: ${afkData.reason || 'No reason'}\n*${duration} ago*`)
                ]
            });
        }
    });
}

// Handle Auto Responder
async function handleAutoResponder(message, guildSettings) {
    const autoResponders = await AutoResponder.find({ 
        guildId: message.guild.id, 
        enabled: true 
    });
    
    for (const ar of autoResponders) {
        let shouldRespond = false;
        const content = message.content.toLowerCase();
        const trigger = ar.trigger.toLowerCase();
        
        switch (ar.matchType) {
            case 'exact':
                shouldRespond = content === trigger;
                break;
            case 'contains':
                shouldRespond = content.includes(trigger);
                break;
            case 'startsWith':
                shouldRespond = content.startsWith(trigger);
                break;
            case 'endsWith':
                shouldRespond = content.endsWith(trigger);
                break;
            case 'regex':
                try {
                    const regex = new RegExp(ar.trigger, 'i');
                    shouldRespond = regex.test(message.content);
                } catch (e) {}
                break;
        }
        
        if (shouldRespond) {
            // Check channel restrictions
            if (ar.allowedChannels.length > 0 && !ar.allowedChannels.includes(message.channel.id)) {
                continue;
            }
            
            // Check role restrictions
            if (ar.allowedRoles.length > 0) {
                const hasRole = ar.allowedRoles.some(r => message.member.roles.cache.has(r));
                if (!hasRole) continue;
            }
            
            // Parse variables
            let response = parseVariables(ar.response, message);
            
            if (ar.embedResponse) {
                const embed = new EmbedBuilder()
                    .setColor(ar.embedColor)
                    .setDescription(response);
                
                if (ar.embedTitle) embed.setTitle(parseVariables(ar.embedTitle, message));
                if (ar.embedImage) embed.setImage(ar.embedImage);
                if (ar.embedThumbnail) embed.setThumbnail(ar.embedThumbnail);
                
                if (ar.dmResponse) {
                    message.author.send({ embeds: [embed] }).catch(() => {});
                } else {
                    message.channel.send({ embeds: [embed] });
                }
            } else {
                if (ar.dmResponse) {
                    message.author.send(response).catch(() => {});
                } else {
                    message.channel.send(response);
                }
            }
            
            if (ar.deleteOriginal) {
                message.delete().catch(() => {});
            }
            
            break; // Only respond to first match
        }
    }
}

// Handle Auto React
async function handleAutoReact(message, guildSettings) {
    const autoReacts = await AutoReact.find({
        guildId: message.guild.id,
        enabled: true,
        $or: [
            { channelId: null },
            { channelId: message.channel.id }
        ]
    });
    
    for (const ar of autoReacts) {
        let shouldReact = false;
        
        if (ar.matchType === 'all' || !ar.trigger) {
            shouldReact = true;
        } else {
            const content = message.content.toLowerCase();
            const trigger = ar.trigger.toLowerCase();
            
            switch (ar.matchType) {
                case 'exact':
                    shouldReact = content === trigger;
                    break;
                case 'contains':
                    shouldReact = content.includes(trigger);
                    break;
                case 'startsWith':
                    shouldReact = content.startsWith(trigger);
                    break;
                case 'endsWith':
                    shouldReact = content.endsWith(trigger);
                    break;
                case 'regex':
                    try {
                        const regex = new RegExp(ar.trigger, 'i');
                        shouldReact = regex.test(message.content);
                    } catch (e) {}
                    break;
            }
        }
        
        if (shouldReact) {
            for (const emoji of ar.emojis) {
                try {
                    await message.react(emoji);
                } catch (error) {
                    console.error(`Failed to react with ${emoji}:`, error);
                }
            }
        }
    }
}

// Handle Auto Mod
async function handleAutoMod(message, guildSettings) {
    const { automod } = guildSettings;
    
    // Check whitelist
    if (automod.whitelistedChannels.includes(message.channel.id)) return false;
    if (automod.whitelistedRoles.some(r => message.member.roles.cache.has(r))) return false;
    if (automod.ignoredUsers.includes(message.author.id)) return false;
    if (message.member.permissions.has(PermissionFlagsBits.ManageMessages)) return false;
    
    let shouldDelete = false;
    let reason = '';
    
    // Anti-Spam
    if (automod.antiSpam) {
        // Simple spam detection - can be enhanced
        const key = `${message.guild.id}-${message.author.id}`;
        const spamCache = message.client.spamCache || new Map();
        const userMessages = spamCache.get(key) || [];
        
        userMessages.push({ content: message.content, time: Date.now() });
        
        // Filter messages in last 5 seconds
        const recentMessages = userMessages.filter(m => Date.now() - m.time < 5000);
        spamCache.set(key, recentMessages);
        message.client.spamCache = spamCache;
        
        if (recentMessages.length >= config.automod.spamThreshold) {
            shouldDelete = true;
            reason = 'Spam detected';
        }
    }
    
    // Anti-Link
    if (automod.antiLink && !shouldDelete) {
        const linkRegex = /(https?:\/\/[^\s]+)/gi;
        if (linkRegex.test(message.content)) {
            shouldDelete = true;
            reason = 'Links are not allowed';
        }
    }
    
    // Anti-Invite
    if (automod.antiInvite && !shouldDelete) {
        const inviteRegex = /(discord\.(gg|io|me|li)|discordapp\.com\/invite|discord\.com\/invite)\/[^\s]+/gi;
        if (inviteRegex.test(message.content)) {
            shouldDelete = true;
            reason = 'Discord invites are not allowed';
        }
    }
    
    // Anti-Caps
    if (automod.antiCaps && !shouldDelete) {
        const text = message.content.replace(/[^a-zA-Z]/g, '');
        if (text.length > 10) {
            const capsRatio = (text.replace(/[^A-Z]/g, '').length / text.length) * 100;
            if (capsRatio >= config.automod.maxCaps) {
                shouldDelete = true;
                reason = 'Excessive caps';
            }
        }
    }
    
    // Anti-Mass Mention
    if (automod.antiMassMention && !shouldDelete) {
        const mentions = message.mentions.users.size + message.mentions.roles.size;
        if (mentions >= config.automod.maxMentions) {
            shouldDelete = true;
            reason = 'Mass mentions detected';
        }
    }
    
    // Bad Words
    if (automod.badWords && automod.badWordsList.length > 0 && !shouldDelete) {
        const content = message.content.toLowerCase();
        for (const word of automod.badWordsList) {
            if (content.includes(word.toLowerCase())) {
                shouldDelete = true;
                reason = 'Inappropriate language';
                break;
            }
        }
    }
    
    if (shouldDelete) {
        try {
            await message.delete();
            const warningMsg = await message.channel.send({
                embeds: [new EmbedBuilder()
                    .setColor(config.colors.error)
                    .setDescription(`${config.emojis.warning} ${message.author}, ${reason}`)
                ]
            });
            setTimeout(() => warningMsg.delete().catch(() => {}), 5000);
        } catch (error) {
            console.error('Auto-mod error:', error);
        }
        return true;
    }
    
    return false;
}

// Parse variables in response
function parseVariables(text, message) {
    return text
        .replace(/{user}/g, message.author.toString())
        .replace(/{username}/g, message.author.username)
        .replace(/{usertag}/g, message.author.tag)
        .replace(/{userid}/g, message.author.id)
        .replace(/{server}/g, message.guild.name)
        .replace(/{serverid}/g, message.guild.id)
        .replace(/{membercount}/g, message.guild.memberCount)
        .replace(/{channel}/g, message.channel.toString())
        .replace(/{channelname}/g, message.channel.name);
}

// Format duration
function formatDuration(ms) {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    
    if (days > 0) return `${days}d ${hours % 24}h`;
    if (hours > 0) return `${hours}h ${minutes % 60}m`;
    if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
    return `${seconds}s`;
}

// Create error embed
function createErrorEmbed(description) {
    return new EmbedBuilder()
        .setColor(config.colors.error)
        .setDescription(`${config.emojis.error} ${description}`);
}
