const { EmbedBuilder } = require('discord.js');
const Giveaway = require('../models/Giveaway');
const Guild = require('../models/Guild');

module.exports = {
    async handleButton(client, interaction, args) {
        const action = args[0];
        
        if (action === 'enter') {
            await enterGiveaway(client, interaction);
        }
    }
};

async function enterGiveaway(client, interaction) {
    const giveaway = await Giveaway.findOne({
        guildId: interaction.guild.id,
        messageId: interaction.message.id,
        ended: false
    });
    
    if (!giveaway) {
        return interaction.reply({
            content: '❌ This giveaway has ended or no longer exists.',
            ephemeral: true
        });
    }
    
    // Check if already entered
    if (giveaway.entries.includes(interaction.user.id)) {
        // Remove entry
        await Giveaway.findOneAndUpdate(
            { messageId: interaction.message.id },
            { $pull: { entries: interaction.user.id } }
        );
        
        // Update embed
        const embed = EmbedBuilder.from(interaction.message.embeds[0]);
        const entriesField = embed.data.fields.find(f => f.name === '🎫 Entries');
        if (entriesField) {
            entriesField.value = `${giveaway.entries.length - 1}`;
        }
        
        await interaction.message.edit({ embeds: [embed] });
        
        return interaction.reply({
            content: '✅ You have left the giveaway.',
            ephemeral: true
        });
    }
    
    // Check requirements
    if (giveaway.requiredRole) {
        const member = interaction.member;
        if (!member.roles.cache.has(giveaway.requiredRole)) {
            return interaction.reply({
                content: `❌ You need the <@&${giveaway.requiredRole}> role to enter this giveaway.`,
                ephemeral: true
            });
        }
    }
    
    if (giveaway.requiredMessages) {
        // This would need a message tracking system
        // For now, we'll skip this check
    }
    
    // Add entry
    await Giveaway.findOneAndUpdate(
        { messageId: interaction.message.id },
        { $push: { entries: interaction.user.id } }
    );
    
    // Update embed
    const embed = EmbedBuilder.from(interaction.message.embeds[0]);
    const entriesField = embed.data.fields.find(f => f.name === '🎫 Entries');
    if (entriesField) {
        entriesField.value = `${giveaway.entries.length + 1}`;
    }
    
    await interaction.message.edit({ embeds: [embed] });
    
    return interaction.reply({
        content: `🎉 You have entered the giveaway for **${giveaway.prize}**!`,
        ephemeral: true
    });
}
