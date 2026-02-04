const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('skip')
        .setDescription('Skip the current song'),
    
    async execute(interaction, client) {
        const player = client.manager.get(interaction.guild.id);
        const { channel } = interaction.member.voice;
        
        if (!player || !player.queue.current) {
            return interaction.reply({ content: '❌ Nothing is playing right now.', ephemeral: true });
        }
        
        if (!channel) {
            return interaction.reply({ content: '❌ You must be in a voice channel!', ephemeral: true });
        }
        
        if (channel.id !== player.voiceChannel) {
            return interaction.reply({ content: '❌ You must be in the same voice channel as me!', ephemeral: true });
        }
        
        const current = player.queue.current;
        player.stop();
        
        const embed = new EmbedBuilder()
            .setColor('#5865F2')
            .setDescription(`⏭️ Skipped **[${current.title}](${current.uri})**`)
            .setTimestamp();
        
        await interaction.reply({ embeds: [embed] });
    }
};
