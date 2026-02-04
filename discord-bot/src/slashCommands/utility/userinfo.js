const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('userinfo')
        .setDescription('Display information about a user')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('The user to get info about')
                .setRequired(false)),
    
    async execute(interaction, client) {
        const user = interaction.options.getUser('user') || interaction.user;
        const member = interaction.guild?.members.cache.get(user.id);
        
        const flags = user.flags?.toArray() || [];
        const badges = flags.map(flag => badgeEmojis[flag] || flag).join(' ') || 'None';
        
        const embed = new EmbedBuilder()
            .setColor(member?.displayHexColor || '#5865F2')
            .setTitle(`${user.tag}`)
            .setThumbnail(user.displayAvatarURL({ dynamic: true, size: 256 }))
            .addFields(
                { name: '👤 User ID', value: user.id, inline: true },
                { name: '📅 Account Created', value: `<t:${Math.floor(user.createdTimestamp / 1000)}:R>`, inline: true },
                { name: '🏆 Badges', value: badges, inline: false }
            );
        
        if (member) {
            embed.addFields(
                { name: '📥 Joined Server', value: `<t:${Math.floor(member.joinedTimestamp / 1000)}:R>`, inline: true },
                { name: '📊 Join Position', value: `${getJoinPosition(member)}`, inline: true },
                { name: '🎨 Display Color', value: member.displayHexColor, inline: true }
            );
            
            // Get roles (excluding @everyone)
            const roles = member.roles.cache
                .filter(r => r.id !== interaction.guild.id)
                .sort((a, b) => b.position - a.position)
                .map(r => r.toString());
            
            if (roles.length > 0) {
                embed.addFields({ 
                    name: `📋 Roles (${roles.length})`, 
                    value: roles.slice(0, 20).join(', ') + (roles.length > 20 ? ` +${roles.length - 20} more` : '')
                });
            }
            
            // Key permissions
            const keyPerms = [];
            if (member.permissions.has('Administrator')) keyPerms.push('Administrator');
            if (member.permissions.has('ManageGuild')) keyPerms.push('Manage Server');
            if (member.permissions.has('ManageRoles')) keyPerms.push('Manage Roles');
            if (member.permissions.has('ManageChannels')) keyPerms.push('Manage Channels');
            if (member.permissions.has('ManageMessages')) keyPerms.push('Manage Messages');
            if (member.permissions.has('KickMembers')) keyPerms.push('Kick Members');
            if (member.permissions.has('BanMembers')) keyPerms.push('Ban Members');
            if (member.permissions.has('ModerateMembers')) keyPerms.push('Timeout Members');
            
            if (keyPerms.length > 0) {
                embed.addFields({ name: '🔑 Key Permissions', value: keyPerms.join(', ') });
            }
            
            // Booster status
            if (member.premiumSince) {
                embed.addFields({ 
                    name: '💎 Server Booster', 
                    value: `Since <t:${Math.floor(member.premiumSinceTimestamp / 1000)}:R>`,
                    inline: true
                });
            }
        }
        
        embed.setFooter({ text: `Requested by ${interaction.user.tag}`, iconURL: interaction.user.displayAvatarURL() })
            .setTimestamp();
        
        await interaction.reply({ embeds: [embed] });
    }
};

const badgeEmojis = {
    'Staff': '👨‍💼',
    'Partner': '🤝',
    'Hypesquad': '🏠',
    'BugHunterLevel1': '🐛',
    'BugHunterLevel2': '🐛',
    'HypeSquadOnlineHouse1': '🦁', // Bravery
    'HypeSquadOnlineHouse2': '🦊', // Brilliance
    'HypeSquadOnlineHouse3': '🦋', // Balance
    'PremiumEarlySupporter': '⭐',
    'TeamPseudoUser': '👥',
    'VerifiedBot': '✅',
    'VerifiedDeveloper': '💻',
    'CertifiedModerator': '🛡️',
    'BotHTTPInteractions': '🤖',
    'ActiveDeveloper': '⌨️'
};

function getJoinPosition(member) {
    const sortedMembers = member.guild.members.cache
        .sort((a, b) => a.joinedTimestamp - b.joinedTimestamp);
    
    let position = 1;
    for (const [id] of sortedMembers) {
        if (id === member.id) break;
        position++;
    }
    
    return `#${position}`;
}
