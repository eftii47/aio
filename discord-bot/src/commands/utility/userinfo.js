const { EmbedBuilder } = require('discord.js');
const config = require('../../config/config');

module.exports = {
    name: 'userinfo',
    description: 'View information about a user',
    aliases: ['ui', 'whois', 'user'],
    category: 'utility',
    usage: '[user]',
    examples: [',,userinfo', ',,userinfo @user'],
    cooldown: 5,
    
    async execute(client, message, args, guildSettings) {
        const target = message.mentions.members.first() || 
                       (args[0] ? await message.guild.members.fetch(args[0]).catch(() => null) : null) ||
                       message.member;
        
        if (!target) {
            return message.reply({
                embeds: [createErrorEmbed('User not found.')]
            });
        }
        
        const user = target.user;
        
        // Get roles (excluding @everyone)
        const roles = target.roles.cache
            .filter(r => r.id !== message.guild.id)
            .sort((a, b) => b.position - a.position)
            .map(r => r.toString());
        
        const rolesDisplay = roles.length > 20 
            ? roles.slice(0, 20).join(', ') + ` +${roles.length - 20} more`
            : roles.join(', ') || 'None';
        
        // Badges
        const flags = user.flags?.toArray() || [];
        const badges = flags.map(flag => getBadgeEmoji(flag)).filter(Boolean).join(' ') || 'None';
        
        // Status
        const status = target.presence?.status || 'offline';
        const statusEmojis = {
            online: '🟢',
            idle: '🟡',
            dnd: '🔴',
            offline: '⚫'
        };
        
        // Acknowledgements
        let acknowledgement = 'Member';
        if (target.id === message.guild.ownerId) acknowledgement = '👑 Server Owner';
        else if (target.permissions.has('Administrator')) acknowledgement = '🛡️ Administrator';
        else if (target.permissions.has('ManageGuild')) acknowledgement = '⚙️ Server Manager';
        else if (target.permissions.has('ModerateMembers')) acknowledgement = '🔨 Moderator';
        
        const embed = new EmbedBuilder()
            .setColor(target.displayHexColor === '#000000' ? config.colors.primary : target.displayHexColor)
            .setTitle(`${user.tag}`)
            .setThumbnail(user.displayAvatarURL({ dynamic: true, size: 512 }))
            .addFields(
                { name: '🆔 User ID', value: user.id, inline: true },
                { name: `${statusEmojis[status]} Status`, value: capitalizeFirst(status), inline: true },
                { name: '📛 Nickname', value: target.nickname || 'None', inline: true },
                { name: '📅 Account Created', value: `<t:${Math.floor(user.createdTimestamp / 1000)}:R>`, inline: true },
                { name: '📥 Joined Server', value: `<t:${Math.floor(target.joinedTimestamp / 1000)}:R>`, inline: true },
                { name: '🎖️ Acknowledgement', value: acknowledgement, inline: true },
                { name: `🎭 Roles (${roles.length})`, value: rolesDisplay },
                { name: '🏅 Badges', value: badges }
            )
            .setFooter({ text: `Requested by ${message.author.tag}`, iconURL: message.author.displayAvatarURL() })
            .setTimestamp();
        
        // Add banner if available
        if (user.bannerURL()) {
            embed.setImage(user.bannerURL({ dynamic: true, size: 512 }));
        }
        
        // Check if user is bot
        if (user.bot) {
            embed.addFields({ name: '🤖 Bot', value: 'Yes', inline: true });
        }
        
        // Check if boosting
        if (target.premiumSince) {
            embed.addFields({ 
                name: '💎 Boosting Since', 
                value: `<t:${Math.floor(target.premiumSinceTimestamp / 1000)}:R>`, 
                inline: true 
            });
        }
        
        message.reply({ embeds: [embed] });
    }
};

function capitalizeFirst(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}

function getBadgeEmoji(flag) {
    const badges = {
        'Staff': '<:staff:1234567890>',
        'Partner': '<:partner:1234567890>',
        'Hypesquad': '🏠',
        'BugHunterLevel1': '🐛',
        'BugHunterLevel2': '🐛',
        'HypeSquadOnlineHouse1': '🏠',
        'HypeSquadOnlineHouse2': '🏠',
        'HypeSquadOnlineHouse3': '🏠',
        'PremiumEarlySupporter': '👑',
        'VerifiedDeveloper': '👨‍💻',
        'CertifiedModerator': '🛡️',
        'ActiveDeveloper': '💻'
    };
    return badges[flag] || null;
}

function createErrorEmbed(description) {
    return new EmbedBuilder()
        .setColor(config.colors.error)
        .setDescription(`${config.emojis.error} ${description}`);
}
