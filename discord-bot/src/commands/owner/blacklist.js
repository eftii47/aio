const { EmbedBuilder } = require('discord.js');
const User = require('../../models/User');
const config = require('../../config/config');

module.exports = {
    name: 'blacklist',
    description: 'Blacklist a user from using the bot',
    aliases: ['bl', 'block'],
    category: 'owner',
    usage: '<add/remove/list> <userId>',
    ownerOnly: true,
    cooldown: 0,
    
    async execute(client, message, args, guildSettings) {
        const ownerIds = process.env.OWNER_IDS?.split(',') || [];
        if (!ownerIds.includes(message.author.id)) {
            return message.reply('❌ This command is owner only!');
        }
        
        const action = args[0]?.toLowerCase();
        const userId = args[1] || message.mentions.users.first()?.id;
        
        if (!action || !['add', 'remove', 'list'].includes(action)) {
            return message.reply({
                embeds: [new EmbedBuilder()
                    .setColor(config.colors.primary)
                    .setTitle('🚫 Blacklist Management')
                    .setDescription(
                        '`,,blacklist add <userId>` - Blacklist a user\n' +
                        '`,,blacklist remove <userId>` - Remove from blacklist\n' +
                        '`,,blacklist list` - View blacklisted users'
                    )
                ]
            });
        }
        
        if (action === 'list') {
            const blacklisted = await User.find({ blacklisted: true });
            
            if (blacklisted.length === 0) {
                return message.reply({
                    embeds: [new EmbedBuilder()
                        .setColor(config.colors.primary)
                        .setDescription('No blacklisted users.')
                    ]
                });
            }
            
            const list = blacklisted.map(u => `<@${u.odId}> (\`${u.userId}\`)`).join('\n');
            
            return message.reply({
                embeds: [new EmbedBuilder()
                    .setColor(config.colors.primary)
                    .setTitle('🚫 Blacklisted Users')
                    .setDescription(list.substring(0, 4000))
                    .setFooter({ text: `${blacklisted.length} user(s)` })
                ]
            });
        }
        
        if (!userId) {
            return message.reply('❌ Please provide a user ID!');
        }
        
        if (ownerIds.includes(userId)) {
            return message.reply('❌ Cannot blacklist a bot owner!');
        }
        
        if (action === 'add') {
            await User.findOneAndUpdate(
                { odId: userId },
                { 
                    blacklisted: true,
                    blacklistedAt: new Date(),
                    blacklistedBy: message.author.id,
                    blacklistReason: args.slice(2).join(' ') || 'No reason provided'
                },
                { upsert: true }
            );
            
            return message.reply({
                embeds: [new EmbedBuilder()
                    .setColor(config.colors.success)
                    .setDescription(`${config.emojis.success} Blacklisted user \`${userId}\``)
                ]
            });
        }
        
        if (action === 'remove') {
            await User.findOneAndUpdate(
                { odId: userId },
                { blacklisted: false }
            );
            
            return message.reply({
                embeds: [new EmbedBuilder()
                    .setColor(config.colors.success)
                    .setDescription(`${config.emojis.success} Removed \`${userId}\` from blacklist`)
                ]
            });
        }
    }
};
