const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const config = require('../../config/config');

module.exports = {
    name: 'rps',
    description: 'Play rock paper scissors',
    aliases: ['rockpaperscissors'],
    category: 'fun',
    usage: '<rock/paper/scissors>',
    examples: [',,rps rock', ',,rps paper'],
    cooldown: 3,
    
    async execute(client, message, args, guildSettings) {
        const choices = ['rock', 'paper', 'scissors'];
        const emojis = { rock: '🪨', paper: '📄', scissors: '✂️' };
        
        if (!args[0]) {
            // Show buttons for selection
            const row = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('rps_rock')
                        .setLabel('Rock')
                        .setEmoji('🪨')
                        .setStyle(ButtonStyle.Secondary),
                    new ButtonBuilder()
                        .setCustomId('rps_paper')
                        .setLabel('Paper')
                        .setEmoji('📄')
                        .setStyle(ButtonStyle.Secondary),
                    new ButtonBuilder()
                        .setCustomId('rps_scissors')
                        .setLabel('Scissors')
                        .setEmoji('✂️')
                        .setStyle(ButtonStyle.Secondary)
                );
            
            const embed = new EmbedBuilder()
                .setColor(config.colors.primary)
                .setTitle('🎮 Rock Paper Scissors')
                .setDescription('Choose your move!')
                .setFooter({ text: `Playing: ${message.author.tag}` })
                .setTimestamp();
            
            const reply = await message.reply({ embeds: [embed], components: [row] });
            
            const filter = i => i.user.id === message.author.id && i.customId.startsWith('rps_');
            const collector = reply.createMessageComponentCollector({ filter, time: 30000, max: 1 });
            
            collector.on('collect', async (interaction) => {
                const userChoice = interaction.customId.split('_')[1];
                await playGame(interaction, userChoice, emojis, choices);
            });
            
            collector.on('end', (collected) => {
                if (collected.size === 0) {
                    reply.edit({ 
                        embeds: [embed.setDescription('Game timed out!')], 
                        components: [] 
                    });
                }
            });
            
            return;
        }
        
        const userChoice = args[0].toLowerCase();
        
        if (!choices.includes(userChoice)) {
            return message.reply({
                embeds: [createErrorEmbed('Please choose rock, paper, or scissors.')]
            });
        }
        
        await playGame(message, userChoice, emojis, choices);
    }
};

async function playGame(context, userChoice, emojis, choices) {
    const botChoice = choices[Math.floor(Math.random() * choices.length)];
    
    let result, color;
    
    if (userChoice === botChoice) {
        result = "It's a tie!";
        color = config.colors.warning;
    } else if (
        (userChoice === 'rock' && botChoice === 'scissors') ||
        (userChoice === 'paper' && botChoice === 'rock') ||
        (userChoice === 'scissors' && botChoice === 'paper')
    ) {
        result = 'You win! 🎉';
        color = config.colors.success;
    } else {
        result = 'You lose! 😢';
        color = config.colors.error;
    }
    
    const embed = new EmbedBuilder()
        .setColor(color)
        .setTitle('🎮 Rock Paper Scissors')
        .addFields(
            { name: 'Your Choice', value: `${emojis[userChoice]} ${capitalizeFirst(userChoice)}`, inline: true },
            { name: 'Bot\'s Choice', value: `${emojis[botChoice]} ${capitalizeFirst(botChoice)}`, inline: true },
            { name: 'Result', value: result }
        )
        .setTimestamp();
    
    if (context.reply) {
        // Regular message
        context.reply({ embeds: [embed] });
    } else {
        // Button interaction
        context.update({ embeds: [embed], components: [] });
    }
}

function capitalizeFirst(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}

function createErrorEmbed(description) {
    return new EmbedBuilder()
        .setColor(config.colors.error)
        .setDescription(`${config.emojis.error} ${description}`);
}
