const { EmbedBuilder } = require('discord.js');
const Guild = require('../../models/Guild');
const config = require('../../config/config');

module.exports = {
    name: 'serverblacklist',
    description: 'Blacklist a server from using the bot',
    aliases: ['sbl', 'guildbl'],
    category: 'owner',
    usage: '<add/remove/list> <guildId>',
    ownerOnly: true,
    cooldown: 0,
    
    async execute(client, message, args, guildSettings) {
        const ownerIds = process.env.OWNER_IDS?.split(',') || [];
        if (!ownerIds.includes(message.author.id)) {
            return message.reply('❌ This command is owner only!');
        }
        
        const action = args[0]?.toLowerCase();
        const guildId = args[1];
        
        if (!action || !['add', 'remove', 'list'].includes(action)) {
            return message.reply({
                embeds: [new EmbedBuilder()
                    .setColor(config.colors.primary)
                    .setTitle('🚫 Server Blacklist Management')
                    .setDescription(
                        '`,,serverblacklist add <guildId>` - Blacklist a server\n' +
                        '`,,serverblacklist remove <guildId>` - Remove from blacklist\n' +
                        '`,,serverblacklist list` - View blacklisted servers'
                    )
                ]
            });
        }
        
        if (action === 'list') {
            const blacklisted = await Guild.find({ blacklisted: true });
            
            if (blacklisted.length === 0) {
                return message.reply({
                    embeds: [new EmbedBuilder()
                        .setColor(config.colors.primary)
                        .setDescription('No blacklisted servers.')
                    ]
                });
            }
            
            const list = blacklisted.map(g => {
                const guild = client.guilds.cache.get(g.guildId);
                return `${guild?.name || 'Unknown'} (\`${g.guildId}\`)`;
            }).join('\n');
            
            return message.reply({
                embeds: [new EmbedBuilder()
                    .setColor(config.colors.primary)
                    .setTitle('🚫 Blacklisted Servers')
                    .setDescription(list.substring(0, 4000))
                    .setFooter({ text: `${blacklisted.length} server(s)` })
                ]
            });
        }
        
        if (!guildId) {
            return message.reply('❌ Please provide a server ID!');
        }
        
        if (action === 'add') {
            await Guild.findOneAndUpdate(
                { guildId },
                { 
                    blacklisted: true,
                    blacklistedAt: new Date(),
                    blacklistedBy: message.author.id,
                    blacklistReason: args.slice(2).join(' ') || 'No reason provided'
                },
                { upsert: true }
            );
            
            // Leave the server if bot is in it
            const guild = client.guilds.cache.get(guildId);
            if (guild) {
                await guild.leave();
            }
            
            return message.reply({
                embeds: [new EmbedBuilder()
                    .setColor(config.colors.success)
                    .setDescription(`${config.emojis.success} Blacklisted server \`${guildId}\`${guild ? ' and left it' : ''}`)
                ]
            });
        }
        
        if (action === 'remove') {
            await Guild.findOneAndUpdate(
                { guildId },
                { blacklisted: false }
            );
            
            return message.reply({
                embeds: [new EmbedBuilder()
                    .setColor(config.colors.success)
                    .setDescription(`${config.emojis.success} Removed \`${guildId}\` from blacklist`)
                ]
            });
        }
    }
};
