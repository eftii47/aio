const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('purge')
        .setDescription('Delete multiple messages at once')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
        .addIntegerOption(option =>
            option.setName('amount')
                .setDescription('Number of messages to delete (1-100)')
                .setMinValue(1)
                .setMaxValue(100)
                .setRequired(true))
        .addUserOption(option =>
            option.setName('user')
                .setDescription('Only delete messages from this user')
                .setRequired(false))
        .addStringOption(option =>
            option.setName('filter')
                .setDescription('Filter messages by type')
                .setRequired(false)
                .addChoices(
                    { name: 'Bots', value: 'bots' },
                    { name: 'Humans', value: 'humans' },
                    { name: 'Embeds', value: 'embeds' },
                    { name: 'Attachments', value: 'attachments' },
                    { name: 'Links', value: 'links' }
                )),
    
    async execute(interaction, client) {
        const amount = interaction.options.getInteger('amount');
        const user = interaction.options.getUser('user');
        const filter = interaction.options.getString('filter');
        
        await interaction.deferReply({ ephemeral: true });
        
        try {
            // Fetch messages
            let messages = await interaction.channel.messages.fetch({ limit: 100 });
            
            // Filter by user if specified
            if (user) {
                messages = messages.filter(m => m.author.id === user.id);
            }
            
            // Apply filter if specified
            if (filter) {
                switch (filter) {
                    case 'bots':
                        messages = messages.filter(m => m.author.bot);
                        break;
                    case 'humans':
                        messages = messages.filter(m => !m.author.bot);
                        break;
                    case 'embeds':
                        messages = messages.filter(m => m.embeds.length > 0);
                        break;
                    case 'attachments':
                        messages = messages.filter(m => m.attachments.size > 0);
                        break;
                    case 'links':
                        messages = messages.filter(m => /(https?:\/\/[^\s]+)/g.test(m.content));
                        break;
                }
            }
            
            // Filter out messages older than 14 days (Discord limitation)
            const twoWeeksAgo = Date.now() - (14 * 24 * 60 * 60 * 1000);
            messages = messages.filter(m => m.createdTimestamp > twoWeeksAgo);
            
            // Limit to requested amount
            const toDelete = messages.first(amount);
            
            if (toDelete.length === 0) {
                return interaction.editReply('❌ No messages found matching the criteria.');
            }
            
            // Delete messages
            const deleted = await interaction.channel.bulkDelete(toDelete, true);
            
            const embed = new EmbedBuilder()
                .setColor('#00FF00')
                .setTitle('🗑️ Messages Purged')
                .setDescription(`Successfully deleted **${deleted.size}** messages.`)
                .addFields(
                    { name: 'Channel', value: `${interaction.channel}`, inline: true },
                    { name: 'Moderator', value: interaction.user.tag, inline: true }
                );
            
            if (user) {
                embed.addFields({ name: 'From User', value: user.tag, inline: true });
            }
            
            if (filter) {
                embed.addFields({ name: 'Filter', value: filter, inline: true });
            }
            
            await interaction.editReply({ embeds: [embed] });
            
        } catch (error) {
            console.error(error);
            return interaction.editReply('❌ An error occurred while trying to delete messages.');
        }
    }
};
