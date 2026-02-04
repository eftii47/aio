const { EmbedBuilder } = require('discord.js');
const Guild = require('../models/Guild');

module.exports = {
    async handleModal(client, interaction) {
        const [, , ticketId] = interaction.customId.split('_');
        
        const rating = interaction.fields.getTextInputValue('rating');
        const feedback = interaction.fields.getTextInputValue('feedback');
        
        const ratingNum = parseInt(rating);
        if (isNaN(ratingNum) || ratingNum < 1 || ratingNum > 5) {
            return interaction.reply({
                content: '❌ Please provide a rating between 1 and 5.',
                ephemeral: true
            });
        }
        
        const stars = '⭐'.repeat(ratingNum) + '☆'.repeat(5 - ratingNum);
        
        // Get review channel
        const settings = await Guild.findOne({ guildId: interaction.guild.id });
        
        if (!settings?.tickets?.reviewChannelId) {
            return interaction.reply({
                content: '✅ Thank you for your feedback!',
                ephemeral: true
            });
        }
        
        const reviewChannel = interaction.guild.channels.cache.get(settings.tickets.reviewChannelId);
        
        if (reviewChannel) {
            const reviewEmbed = new EmbedBuilder()
                .setColor('#FFD700')
                .setTitle('📝 Ticket Review')
                .setDescription(`**Rating:** ${stars} (${ratingNum}/5)\n\n**Feedback:**\n${feedback || 'No feedback provided'}`)
                .addFields(
                    { name: 'User', value: `${interaction.user.tag}`, inline: true },
                    { name: 'Ticket', value: ticketId || 'Unknown', inline: true }
                )
                .setTimestamp();
            
            await reviewChannel.send({ embeds: [reviewEmbed] });
        }
        
        await interaction.reply({
            content: '✅ Thank you for your feedback!',
            ephemeral: true
        });
    }
};
