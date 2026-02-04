const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const Warn = require('../../models/Warn');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('warn')
        .setDescription('Warn a user')
        .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
        .addUserOption(option =>
            option.setName('user')
                .setDescription('The user to warn')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('reason')
                .setDescription('Reason for the warning')
                .setRequired(true)),
    
    async execute(interaction, client) {
        const user = interaction.options.getUser('user');
        const reason = interaction.options.getString('reason');
        const member = await interaction.guild.members.fetch(user.id).catch(() => null);
        
        // Permission checks
        if (user.id === interaction.user.id) {
            return interaction.reply({ content: '❌ You cannot warn yourself!', ephemeral: true });
        }
        
        if (user.bot) {
            return interaction.reply({ content: '❌ You cannot warn bots!', ephemeral: true });
        }
        
        if (member && interaction.member.roles.highest.position <= member.roles.highest.position && interaction.user.id !== interaction.guild.ownerId) {
            return interaction.reply({ content: '❌ You cannot warn someone with an equal or higher role!', ephemeral: true });
        }
        
        try {
            // Create warning
            const warning = await Warn.create({
                guildId: interaction.guild.id,
                oduserId: user.id,
                moderatorId: interaction.user.id,
                reason: reason
            });
            
            // Get total warnings
            const totalWarnings = await Warn.countDocuments({
                guildId: interaction.guild.id,
                userId: user.id
            });
            
            const embed = new EmbedBuilder()
                .setColor('#FFFF00')
                .setTitle('⚠️ User Warned')
                .setThumbnail(user.displayAvatarURL({ dynamic: true }))
                .addFields(
                    { name: 'User', value: `${user.tag} (${user.id})`, inline: true },
                    { name: 'Moderator', value: interaction.user.tag, inline: true },
                    { name: 'Total Warnings', value: `${totalWarnings}`, inline: true },
                    { name: 'Reason', value: reason, inline: false },
                    { name: 'Warning ID', value: `\`${warning._id}\``, inline: false }
                )
                .setTimestamp();
            
            await interaction.reply({ embeds: [embed] });
            
            // Try to DM the user
            try {
                await user.send({
                    embeds: [
                        new EmbedBuilder()
                            .setColor('#FFFF00')
                            .setTitle('⚠️ You have been warned')
                            .setDescription(`You have received a warning in **${interaction.guild.name}**`)
                            .addFields(
                                { name: 'Reason', value: reason },
                                { name: 'Moderator', value: interaction.user.tag },
                                { name: 'Total Warnings', value: `${totalWarnings}` }
                            )
                            .setTimestamp()
                    ]
                });
            } catch (e) {
                // User has DMs disabled
            }
            
            // Check for auto-punishment based on warning count
            const Guild = require('../../models/Guild');
            const settings = await Guild.findOne({ guildId: interaction.guild.id });
            
            if (settings?.automod?.warnPunishments && member) {
                const punishment = settings.automod.warnPunishments.find(p => p.count === totalWarnings);
                
                if (punishment) {
                    switch (punishment.action) {
                        case 'mute':
                            if (member.moderatable) {
                                await member.timeout(punishment.duration || 3600000, `Auto-punishment: ${totalWarnings} warnings`);
                                await interaction.followUp({ content: `⚠️ ${user.tag} has been automatically muted for reaching ${totalWarnings} warnings.` });
                            }
                            break;
                        case 'kick':
                            if (member.kickable) {
                                await member.kick(`Auto-punishment: ${totalWarnings} warnings`);
                                await interaction.followUp({ content: `⚠️ ${user.tag} has been automatically kicked for reaching ${totalWarnings} warnings.` });
                            }
                            break;
                        case 'ban':
                            if (member.bannable) {
                                await member.ban({ reason: `Auto-punishment: ${totalWarnings} warnings` });
                                await interaction.followUp({ content: `⚠️ ${user.tag} has been automatically banned for reaching ${totalWarnings} warnings.` });
                            }
                            break;
                    }
                }
            }
            
        } catch (error) {
            console.error(error);
            return interaction.reply({ content: '❌ An error occurred while trying to warn this user.', ephemeral: true });
        }
    }
};
