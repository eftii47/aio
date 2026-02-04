const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('stop')
        .setDescription('Stop the music and clear the queue'),
    
    async execute(interaction, client) {
        const player = client.manager.get(interaction.guild.id);
        const { channel } = interaction.member.voice;
        
        if (!player) {
            return interaction.reply({ content: '❌ Nothing is playing right now.', ephemeral: true });
        }
        
        if (!channel) {
            return interaction.reply({ content: '❌ You must be in a voice channel!', ephemeral: true });
        }
        
        if (channel.id !== player.voiceChannel) {
            return interaction.reply({ content: '❌ You must be in the same voice channel as me!', ephemeral: true });
        }
        
        player.destroy();
        
        const embed = new EmbedBuilder()
            .setColor('#FF0000')
            .setDescription('⏹️ Stopped the music and cleared the queue.')
            .setTimestamp();
        
        await interaction.reply({ embeds: [embed] });
    }
};
