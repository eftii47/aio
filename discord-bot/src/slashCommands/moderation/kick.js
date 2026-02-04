const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('kick')
        .setDescription('Kick a user from the server')
        .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers)
        .addUserOption(option =>
            option.setName('user')
                .setDescription('The user to kick')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('reason')
                .setDescription('Reason for the kick')
                .setRequired(false)),
    
    async execute(interaction, client) {
        const user = interaction.options.getUser('user');
        const reason = interaction.options.getString('reason') || 'No reason provided';
        const member = await interaction.guild.members.fetch(user.id).catch(() => null);
        
        if (!member) {
            return interaction.reply({ content: '❌ User not found in this server.', ephemeral: true });
        }
        
        // Permission checks
        if (member.id === interaction.user.id) {
            return interaction.reply({ content: '❌ You cannot kick yourself!', ephemeral: true });
        }
        
        if (member.id === client.user.id) {
            return interaction.reply({ content: '❌ I cannot kick myself!', ephemeral: true });
        }
        
        if (member.id === interaction.guild.ownerId) {
            return interaction.reply({ content: '❌ You cannot kick the server owner!', ephemeral: true });
        }
        
        if (interaction.member.roles.highest.position <= member.roles.highest.position && interaction.user.id !== interaction.guild.ownerId) {
            return interaction.reply({ content: '❌ You cannot kick someone with an equal or higher role!', ephemeral: true });
        }
        
        if (!member.kickable) {
            return interaction.reply({ content: '❌ I cannot kick this user. They may have a higher role than me.', ephemeral: true });
        }
        
        try {
            // Try to DM the user
            try {
                await user.send({
                    embeds: [
                        new EmbedBuilder()
                            .setColor('#FFA500')
                            .setTitle('👢 You have been kicked')
                            .setDescription(`You have been kicked from **${interaction.guild.name}**`)
                            .addFields(
                                { name: 'Reason', value: reason },
                                { name: 'Moderator', value: interaction.user.tag }
                            )
                            .setTimestamp()
                    ]
                });
            } catch (e) {
                // User has DMs disabled
            }
            
            await member.kick(`${reason} | Moderator: ${interaction.user.tag}`);
            
            const embed = new EmbedBuilder()
                .setColor('#FFA500')
                .setTitle('👢 User Kicked')
                .setThumbnail(user.displayAvatarURL({ dynamic: true }))
                .addFields(
                    { name: 'User', value: `${user.tag} (${user.id})`, inline: true },
                    { name: 'Moderator', value: interaction.user.tag, inline: true },
                    { name: 'Reason', value: reason, inline: false }
                )
                .setTimestamp();
            
            await interaction.reply({ embeds: [embed] });
            
        } catch (error) {
            console.error(error);
            return interaction.reply({ content: '❌ An error occurred while trying to kick this user.', ephemeral: true });
        }
    }
};
