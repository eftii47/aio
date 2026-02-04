const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const config = require('../../config/config');

module.exports = {
    name: 'purge',
    description: 'Delete multiple messages at once',
    aliases: ['clear', 'prune', 'delete'],
    category: 'moderation',
    usage: '<amount> [@user]',
    examples: [',,purge 50', ',,purge 20 @user'],
    userPermissions: [PermissionFlagsBits.ManageMessages],
    botPermissions: [PermissionFlagsBits.ManageMessages],
    cooldown: 5,
    
    async execute(client, message, args, guildSettings) {
        const amount = parseInt(args[0]);
        
        if (!amount || amount < 1 || amount > 100) {
            return message.reply({
                embeds: [createErrorEmbed('Please specify a number between 1 and 100.')]
            });
        }
        
        const target = message.mentions.users.first();
        
        // Delete the command message first
        await message.delete().catch(() => {});
        
        let messages;
        
        if (target) {
            // Fetch more messages to find user's messages
            messages = await message.channel.messages.fetch({ limit: 100 });
            messages = messages.filter(m => m.author.id === target.id).first(amount);
        } else {
            messages = await message.channel.messages.fetch({ limit: amount });
        }
        
        // Filter messages older than 14 days (Discord limitation)
        const twoWeeksAgo = Date.now() - 14 * 24 * 60 * 60 * 1000;
        const deletable = messages.filter(m => m.createdTimestamp > twoWeeksAgo);
        
        try {
            const deleted = await message.channel.bulkDelete(deletable, true);
            
            const embed = new EmbedBuilder()
                .setColor(config.colors.success)
                .setDescription(`${config.emojis.success} Deleted **${deleted.size}** messages${target ? ` from ${target}` : ''}.`);
            
            const reply = await message.channel.send({ embeds: [embed] });
            setTimeout(() => reply.delete().catch(() => {}), 5000);
            
            // Log to mod channel
            if (guildSettings?.logging?.modLog) {
                const logChannel = message.guild.channels.cache.get(guildSettings.logging.modLog);
                if (logChannel) {
                    logChannel.send({
                        embeds: [new EmbedBuilder()
                            .setColor(config.colors.warning)
                            .setTitle('Messages Purged')
                            .addFields(
                                { name: 'Moderator', value: message.author.tag, inline: true },
                                { name: 'Channel', value: message.channel.toString(), inline: true },
                                { name: 'Amount', value: `${deleted.size}`, inline: true }
                            )
                            .setTimestamp()
                        ]
                    }).catch(() => {});
                }
            }
            
        } catch (error) {
            console.error('Purge error:', error);
            message.channel.send({
                embeds: [createErrorEmbed('Failed to delete messages. They may be older than 14 days.')]
            });
        }
    }
};

function createErrorEmbed(description) {
    return new EmbedBuilder()
        .setColor(config.colors.error)
        .setDescription(`${config.emojis.error} ${description}`);
}
