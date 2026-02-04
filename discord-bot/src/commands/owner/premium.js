const { EmbedBuilder } = require('discord.js');
const User = require('../../models/User');
const config = require('../../config/config');
const ms = require('ms');

module.exports = {
    name: 'premium',
    description: 'Manage premium users',
    aliases: ['prem', 'vip'],
    category: 'owner',
    usage: '<add/remove/check/list> <userId> [duration]',
    ownerOnly: true,
    cooldown: 0,
    
    async execute(client, message, args, guildSettings) {
        const ownerIds = process.env.OWNER_IDS?.split(',') || [];
        if (!ownerIds.includes(message.author.id)) {
            return message.reply('❌ This command is owner only!');
        }
        
        const action = args[0]?.toLowerCase();
        const userId = args[1] || message.mentions.users.first()?.id;
        const duration = args[2];
        
        if (!action || !['add', 'remove', 'check', 'list'].includes(action)) {
            return message.reply({
                embeds: [new EmbedBuilder()
                    .setColor(config.colors.primary)
                    .setTitle('⭐ Premium Management')
                    .setDescription(
                        '`,,premium add <userId> <duration>` - Add premium\n' +
                        '`,,premium remove <userId>` - Remove premium\n' +
                        '`,,premium check <userId>` - Check status\n' +
                        '`,,premium list` - View all premium users\n\n' +
                        '**Duration examples:** `1d`, `7d`, `30d`, `1y`, `lifetime`'
                    )
                ]
            });
        }
        
        if (action === 'list') {
            const premiumUsers = await User.find({ 
                premium: true,
                $or: [
                    { premiumExpires: null },
                    { premiumExpires: { $gt: new Date() } }
                ]
            });
            
            if (premiumUsers.length === 0) {
                return message.reply({
                    embeds: [new EmbedBuilder()
                        .setColor(config.colors.primary)
                        .setDescription('No premium users.')
                    ]
                });
            }
            
            const list = premiumUsers.map(u => {
                const expiry = u.premiumExpires 
                    ? `<t:${Math.floor(u.premiumExpires.getTime() / 1000)}:R>`
                    : 'Lifetime';
                return `<@${u.odId}> - ${expiry}`;
            }).join('\n');
            
            return message.reply({
                embeds: [new EmbedBuilder()
                    .setColor('#FFD700')
                    .setTitle('⭐ Premium Users')
                    .setDescription(list.substring(0, 4000))
                    .setFooter({ text: `${premiumUsers.length} user(s)` })
                ]
            });
        }
        
        if (!userId) {
            return message.reply('❌ Please provide a user ID!');
        }
        
        if (action === 'check') {
            const user = await User.findOne({ odId: userId });
            
            if (!user || !user.premium) {
                return message.reply({
                    embeds: [new EmbedBuilder()
                        .setColor(config.colors.primary)
                        .setDescription(`User \`${userId}\` is not a premium user.`)
                    ]
                });
            }
            
            const expiry = user.premiumExpires 
                ? `<t:${Math.floor(user.premiumExpires.getTime() / 1000)}:F>`
                : 'Lifetime';
            
            return message.reply({
                embeds: [new EmbedBuilder()
                    .setColor('#FFD700')
                    .setTitle('⭐ Premium Status')
                    .addFields(
                        { name: 'User', value: `<@${userId}>`, inline: true },
                        { name: 'Tier', value: user.premiumTier || 'Standard', inline: true },
                        { name: 'Expires', value: expiry, inline: true },
                        { name: 'Added By', value: user.premiumAddedBy ? `<@${user.premiumAddedBy}>` : 'Unknown', inline: true }
                    )
                ]
            });
        }
        
        if (action === 'add') {
            if (!duration) {
                return message.reply('❌ Please provide a duration! (e.g., 30d, 1y, lifetime)');
            }
            
            let expiresAt = null;
            
            if (duration.toLowerCase() !== 'lifetime') {
                const durationMs = ms(duration);
                if (!durationMs) {
                    return message.reply('❌ Invalid duration!');
                }
                expiresAt = new Date(Date.now() + durationMs);
            }
            
            await User.findOneAndUpdate(
                { odId: userId },
                { 
                    premium: true,
                    premiumExpires: expiresAt,
                    premiumAddedBy: message.author.id,
                    premiumAddedAt: new Date(),
                    premiumTier: 'standard'
                },
                { upsert: true }
            );
            
            const expiryText = expiresAt 
                ? `<t:${Math.floor(expiresAt.getTime() / 1000)}:F>`
                : 'Lifetime';
            
            // Try to DM user
            try {
                const user = await client.users.fetch(userId);
                await user.send({
                    embeds: [new EmbedBuilder()
                        .setColor('#FFD700')
                        .setTitle('⭐ Premium Activated!')
                        .setDescription(
                            'Congratulations! You now have premium access!\n\n' +
                            `**Expires:** ${expiryText}\n\n` +
                            'Thank you for supporting us!'
                        )
                    ]
                });
            } catch {
                // User has DMs disabled
            }
            
            return message.reply({
                embeds: [new EmbedBuilder()
                    .setColor(config.colors.success)
                    .setDescription(`${config.emojis.success} Added premium to \`${userId}\`\nExpires: ${expiryText}`)
                ]
            });
        }
        
        if (action === 'remove') {
            await User.findOneAndUpdate(
                { odId: userId },
                { 
                    premium: false,
                    premiumExpires: null
                }
            );
            
            return message.reply({
                embeds: [new EmbedBuilder()
                    .setColor(config.colors.success)
                    .setDescription(`${config.emojis.success} Removed premium from \`${userId}\``)
                ]
            });
        }
    }
};
