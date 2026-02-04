const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('ban')
        .setDescription('Ban a user from the server')
        .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
        .addUserOption(option =>
            option.setName('user')
                .setDescription('The user to ban')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('reason')
                .setDescription('Reason for the ban')
                .setRequired(false))
        .addIntegerOption(option =>
            option.setName('days')
                .setDescription('Number of days to delete messages (0-7)')
                .setMinValue(0)
                .setMaxValue(7)
                .setRequired(false)),
    
    async execute(interaction, client) {
        const user = interaction.options.getUser('user');
        const reason = interaction.options.getString('reason') || 'No reason provided';
        const days = interaction.options.getInteger('days') || 0;
        const member = await interaction.guild.members.fetch(user.id).catch(() => null);
        
        // Permission checks
        if (member) {
            if (member.id === interaction.user.id) {
                return interaction.reply({ content: '❌ You cannot ban yourself!', ephemeral: true });
            }
            
            if (member.id === client.user.id) {
                return interaction.reply({ content: '❌ I cannot ban myself!', ephemeral: true });
            }
            
            if (member.id === interaction.guild.ownerId) {
                return interaction.reply({ content: '❌ You cannot ban the server owner!', ephemeral: true });
            }
            
            if (interaction.member.roles.highest.position <= member.roles.highest.position && interaction.user.id !== interaction.guild.ownerId) {
                return interaction.reply({ content: '❌ You cannot ban someone with an equal or higher role!', ephemeral: true });
            }
            
            if (!member.bannable) {
                return interaction.reply({ content: '❌ I cannot ban this user. They may have a higher role than me.', ephemeral: true });
            }
        }
        
        try {
            // Try to DM the user
            try {
                await user.send({
                    embeds: [
                        new EmbedBuilder()
                            .setColor('#FF0000')
                            .setTitle('🔨 You have been banned')
                            .setDescription(`You have been banned from **${interaction.guild.name}**`)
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
            
            await interaction.guild.members.ban(user.id, { 
                reason: `${reason} | Moderator: ${interaction.user.tag}`,
                deleteMessageDays: days
            });
            
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle('🔨 User Banned')
                .setThumbnail(user.displayAvatarURL({ dynamic: true }))
                .addFields(
                    { name: 'User', value: `${user.tag} (${user.id})`, inline: true },
                    { name: 'Moderator', value: interaction.user.tag, inline: true },
                    { name: 'Reason', value: reason, inline: false }
                )
                .setTimestamp();
            
            if (days > 0) {
                embed.addFields({ name: 'Messages Deleted', value: `${days} day(s)`, inline: true });
            }
            
            await interaction.reply({ embeds: [embed] });
            
            // Log to mod log channel if configured
            const Guild = require('../../models/Guild');
            const settings = await Guild.findOne({ guildId: interaction.guild.id });
            
            if (settings?.logging?.moderation?.channel) {
                const logChannel = interaction.guild.channels.cache.get(settings.logging.moderation.channel);
                if (logChannel) {
                    const logEmbed = new EmbedBuilder()
                        .setColor('#FF0000')
                        .setTitle('🔨 Member Banned')
                        .addFields(
                            { name: 'User', value: `${user.tag} (${user.id})` },
                            { name: 'Moderator', value: `${interaction.user.tag} (${interaction.user.id})` },
                            { name: 'Reason', value: reason }
                        )
                        .setTimestamp();
                    
                    logChannel.send({ embeds: [logEmbed] }).catch(() => {});
                }
            }
            
        } catch (error) {
            console.error(error);
            return interaction.reply({ content: '❌ An error occurred while trying to ban this user.', ephemeral: true });
        }
    }
};
