const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const Guild = require('../../models/Guild');
const config = require('../../config/config');

module.exports = {
    name: 'setprefix',
    description: 'Change the bot prefix for this server',
    aliases: ['prefix'],
    category: 'settings',
    usage: '<new prefix>',
    examples: [',,setprefix !', ',,setprefix >>'],
    userPermissions: [PermissionFlagsBits.ManageGuild],
    cooldown: 10,
    
    async execute(client, message, args, guildSettings) {
        if (!args[0]) {
            return message.reply({
                embeds: [new EmbedBuilder()
                    .setColor(config.colors.primary)
                    .setDescription(`Current prefix: \`${guildSettings?.prefix || config.prefix}\`\n\nUsage: \`,,setprefix <new prefix>\``)
                ]
            });
        }
        
        const newPrefix = args[0];
        
        if (newPrefix.length > 5) {
            return message.reply({
                embeds: [createErrorEmbed('Prefix cannot be longer than 5 characters.')]
            });
        }
        
        await Guild.findOneAndUpdate(
            { guildId: message.guild.id },
            { prefix: newPrefix },
            { upsert: true }
        );
        
        message.reply({
            embeds: [new EmbedBuilder()
                .setColor(config.colors.success)
                .setDescription(`${config.emojis.success} Prefix changed to \`${newPrefix}\``)
            ]
        });
    }
};

function createErrorEmbed(description) {
    return new EmbedBuilder()
        .setColor(config.colors.error)
        .setDescription(`${config.emojis.error} ${description}`);
}
