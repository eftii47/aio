const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const ms = require('ms');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('mute')
        .setDescription('Timeout a user')
        .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
        .addUserOption(option =>
            option.setName('user')
                .setDescription('The user to timeout')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('duration')
                .setDescription('Duration (e.g., 10m, 1h, 1d)')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('reason')
                .setDescription('Reason for the timeout')
                .setRequired(false)),
    
    async execute(interaction, client) {
        const user = interaction.options.getUser('user');
        const durationStr = interaction.options.getString('duration');
        const reason = interaction.options.getString('reason') || 'No reason provided';
        const member = await interaction.guild.members.fetch(user.id).catch(() => null);
        
        if (!member) {
            return interaction.reply({ content: '❌ User not found in this server.', ephemeral: true });
        }
        
        // Parse duration
        const duration = ms(durationStr);
        if (!duration || duration < 1000 || duration > 28 * 24 * 60 * 60 * 1000) {
            return interaction.reply({ 
                content: '❌ Invalid duration. Please use a duration between 1 second and 28 days (e.g., 10m, 1h, 1d).', 
                ephemeral: true 
            });
        }
        
        // Permission checks
        if (member.id === interaction.user.id) {
            return interaction.reply({ content: '❌ You cannot timeout yourself!', ephemeral: true });
        }
        
        if (member.id === client.user.id) {
            return interaction.reply({ content: '❌ I cannot timeout myself!', ephemeral: true });
        }
        
        if (member.id === interaction.guild.ownerId) {
            return interaction.reply({ content: '❌ You cannot timeout the server owner!', ephemeral: true });
        }
        
        if (interaction.member.roles.highest.position <= member.roles.highest.position && interaction.user.id !== interaction.guild.ownerId) {
            return interaction.reply({ content: '❌ You cannot timeout someone with an equal or higher role!', ephemeral: true });
        }
        
        if (!member.moderatable) {
            return interaction.reply({ content: '❌ I cannot timeout this user. They may have a higher role than me.', ephemeral: true });
        }
        
        try {
            await member.timeout(duration, `${reason} | Moderator: ${interaction.user.tag}`);
            
            const embed = new EmbedBuilder()
                .setColor('#FFA500')
                .setTitle('🔇 User Timed Out')
                .setThumbnail(user.displayAvatarURL({ dynamic: true }))
                .addFields(
                    { name: 'User', value: `${user.tag} (${user.id})`, inline: true },
                    { name: 'Moderator', value: interaction.user.tag, inline: true },
                    { name: 'Duration', value: durationStr, inline: true },
                    { name: 'Reason', value: reason, inline: false },
                    { name: 'Expires', value: `<t:${Math.floor((Date.now() + duration) / 1000)}:R>`, inline: false }
                )
                .setTimestamp();
            
            await interaction.reply({ embeds: [embed] });
            
            // Try to DM the user
            try {
                await user.send({
                    embeds: [
                        new EmbedBuilder()
                            .setColor('#FFA500')
                            .setTitle('🔇 You have been timed out')
                            .setDescription(`You have been timed out in **${interaction.guild.name}**`)
                            .addFields(
                                { name: 'Duration', value: durationStr },
                                { name: 'Reason', value: reason },
                                { name: 'Moderator', value: interaction.user.tag },
                                { name: 'Expires', value: `<t:${Math.floor((Date.now() + duration) / 1000)}:R>` }
                            )
                            .setTimestamp()
                    ]
                });
            } catch (e) {
                // User has DMs disabled
            }
            
        } catch (error) {
            console.error(error);
            return interaction.reply({ content: '❌ An error occurred while trying to timeout this user.', ephemeral: true });
        }
    }
};
