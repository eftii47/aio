const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('avatar')
        .setDescription('Display a user\'s avatar')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('The user whose avatar to display')
                .setRequired(false)),
    
    async execute(interaction, client) {
        const user = interaction.options.getUser('user') || interaction.user;
        const member = interaction.guild?.members.cache.get(user.id);
        
        const globalAvatar = user.displayAvatarURL({ dynamic: true, size: 4096 });
        const serverAvatar = member?.displayAvatarURL({ dynamic: true, size: 4096 });
        
        const embed = new EmbedBuilder()
            .setColor('#5865F2')
            .setTitle(`${user.tag}'s Avatar`)
            .setImage(globalAvatar)
            .setTimestamp();
        
        // Add links
        let links = `[PNG](${user.displayAvatarURL({ format: 'png', size: 4096 })}) | `;
        links += `[JPG](${user.displayAvatarURL({ format: 'jpg', size: 4096 })}) | `;
        links += `[WEBP](${user.displayAvatarURL({ format: 'webp', size: 4096 })})`;
        
        if (user.avatar?.startsWith('a_')) {
            links += ` | [GIF](${user.displayAvatarURL({ format: 'gif', size: 4096 })})`;
        }
        
        embed.setDescription(links);
        
        // If server avatar is different, show both
        if (serverAvatar && serverAvatar !== globalAvatar) {
            embed.setThumbnail(serverAvatar);
            embed.addFields({ name: 'Server Avatar', value: `[View](${serverAvatar})` });
        }
        
        await interaction.reply({ embeds: [embed] });
    }
};
