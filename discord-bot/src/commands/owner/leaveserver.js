const { EmbedBuilder } = require('discord.js');
const config = require('../../config/config');

module.exports = {
    name: 'leaveserver',
    description: 'Make bot leave a server',
    aliases: ['leave', 'leaveguild'],
    category: 'owner',
    usage: '<guildId>',
    ownerOnly: true,
    cooldown: 0,
    
    async execute(client, message, args, guildSettings) {
        const ownerIds = process.env.OWNER_IDS?.split(',') || [];
        if (!ownerIds.includes(message.author.id)) {
            return message.reply('❌ This command is owner only!');
        }
        
        const guildId = args[0];
        
        if (!guildId) {
            return message.reply('❌ Please provide a server ID!');
        }
        
        const guild = client.guilds.cache.get(guildId);
        
        if (!guild) {
            return message.reply('❌ Bot is not in that server!');
        }
        
        const guildName = guild.name;
        
        try {
            await guild.leave();
            
            message.reply({
                embeds: [new EmbedBuilder()
                    .setColor(config.colors.success)
                    .setDescription(`${config.emojis.success} Left server **${guildName}** (\`${guildId}\`)`)
                ]
            });
        } catch (error) {
            message.reply({
                embeds: [new EmbedBuilder()
                    .setColor(config.colors.error)
                    .setDescription(`${config.emojis.error} Failed to leave server: ${error.message}`)
                ]
            });
        }
    }
};
