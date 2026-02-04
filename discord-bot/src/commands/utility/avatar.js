const { EmbedBuilder } = require('discord.js');
const config = require('../../config/config');

module.exports = {
    name: 'avatar',
    description: 'Get a user\'s avatar',
    aliases: ['av', 'pfp', 'icon'],
    category: 'utility',
    usage: '[user]',
    examples: [',,avatar', ',,avatar @user'],
    cooldown: 3,
    
    async execute(client, message, args, guildSettings) {
        let user;
        
        if (message.mentions.users.first()) {
            user = message.mentions.users.first();
        } else if (args[0]) {
            user = await client.users.fetch(args[0]).catch(() => null);
        } else {
            user = message.author;
        }
        
        if (!user) {
            return message.reply({
                embeds: [createErrorEmbed('User not found.')]
            });
        }
        
        const embed = new EmbedBuilder()
            .setColor(config.colors.primary)
            .setTitle(`${user.tag}'s Avatar`)
            .setImage(user.displayAvatarURL({ dynamic: true, size: 4096 }))
            .setDescription(
                `[PNG](${user.displayAvatarURL({ extension: 'png', size: 4096 })}) | ` +
                `[JPG](${user.displayAvatarURL({ extension: 'jpg', size: 4096 })}) | ` +
                `[WEBP](${user.displayAvatarURL({ extension: 'webp', size: 4096 })})`
            )
            .setFooter({ text: `Requested by ${message.author.tag}`, iconURL: message.author.displayAvatarURL() })
            .setTimestamp();
        
        // Check for server avatar
        const member = message.guild.members.cache.get(user.id);
        if (member?.avatar) {
            embed.addFields({
                name: 'Server Avatar',
                value: `[Click here](${member.displayAvatarURL({ dynamic: true, size: 4096 })})`
            });
        }
        
        message.reply({ embeds: [embed] });
    }
};

function createErrorEmbed(description) {
    return new EmbedBuilder()
        .setColor(config.colors.error)
        .setDescription(`${config.emojis.error} ${description}`);
}
