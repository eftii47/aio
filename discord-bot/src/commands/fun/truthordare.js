const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const config = require('../../config/config');

const truths = [
    "What's the most embarrassing thing you've ever done?",
    "What's your biggest fear?",
    "What's a secret you've never told anyone?",
    "What's the worst lie you've ever told?",
    "What's your biggest insecurity?",
    "What's the most childish thing you still do?",
    "What's your guilty pleasure?",
    "Have you ever cheated on a test?",
    "What's the worst gift you've ever received?",
    "What's your most embarrassing nickname?",
    "What's the longest you've gone without showering?",
    "What's the most embarrassing thing in your room?",
    "What's your biggest regret?",
    "Have you ever ghosted someone?",
    "What's the meanest thing you've ever done?"
];

const dares = [
    "Send the last photo in your gallery",
    "Text your crush",
    "Do 10 pushups right now",
    "Sing the chorus of your favorite song",
    "Let someone post anything on your social media",
    "Talk in an accent for the next 10 minutes",
    "Do your best impression of someone in this server",
    "Send a screenshot of your search history",
    "Let the group give you a new nickname",
    "Send the 5th picture in your camera roll",
    "Type with your eyes closed for the next message",
    "Say something embarrassing",
    "Change your profile picture to what the group chooses",
    "Speak only in questions for 5 minutes",
    "Do your best celebrity impression"
];

module.exports = {
    name: 'truthordare',
    description: 'Play truth or dare',
    aliases: ['tod', 'truth', 'dare'],
    category: 'fun',
    usage: '[truth/dare]',
    examples: [',,truthordare', ',,truth', ',,dare'],
    cooldown: 5,
    
    async execute(client, message, args, guildSettings) {
        const choice = args[0]?.toLowerCase() || message.content.split(' ')[0].slice(2).toLowerCase();
        
        if (choice === 'truth') {
            const truth = truths[Math.floor(Math.random() * truths.length)];
            
            const embed = new EmbedBuilder()
                .setColor(config.colors.info)
                .setTitle('🤔 Truth')
                .setDescription(truth)
                .setFooter({ text: `Asked to ${message.author.tag}`, iconURL: message.author.displayAvatarURL() })
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });
        }
        
        if (choice === 'dare') {
            const dare = dares[Math.floor(Math.random() * dares.length)];
            
            const embed = new EmbedBuilder()
                .setColor(config.colors.error)
                .setTitle('😈 Dare')
                .setDescription(dare)
                .setFooter({ text: `Dared to ${message.author.tag}`, iconURL: message.author.displayAvatarURL() })
                .setTimestamp();
            
            return message.reply({ embeds: [embed] });
        }
        
        // Show selection buttons
        const row = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('tod_truth')
                    .setLabel('Truth')
                    .setEmoji('🤔')
                    .setStyle(ButtonStyle.Primary),
                new ButtonBuilder()
                    .setCustomId('tod_dare')
                    .setLabel('Dare')
                    .setEmoji('😈')
                    .setStyle(ButtonStyle.Danger)
            );
        
        const embed = new EmbedBuilder()
            .setColor(config.colors.primary)
            .setTitle('🎲 Truth or Dare?')
            .setDescription('Choose your fate!')
            .setFooter({ text: `Playing: ${message.author.tag}` })
            .setTimestamp();
        
        const reply = await message.reply({ embeds: [embed], components: [row] });
        
        const filter = i => i.user.id === message.author.id && i.customId.startsWith('tod_');
        const collector = reply.createMessageComponentCollector({ filter, time: 30000, max: 1 });
        
        collector.on('collect', async (interaction) => {
            const type = interaction.customId.split('_')[1];
            
            if (type === 'truth') {
                const truth = truths[Math.floor(Math.random() * truths.length)];
                const newEmbed = new EmbedBuilder()
                    .setColor(config.colors.info)
                    .setTitle('🤔 Truth')
                    .setDescription(truth)
                    .setFooter({ text: `Asked to ${message.author.tag}`, iconURL: message.author.displayAvatarURL() })
                    .setTimestamp();
                
                interaction.update({ embeds: [newEmbed], components: [] });
            } else {
                const dare = dares[Math.floor(Math.random() * dares.length)];
                const newEmbed = new EmbedBuilder()
                    .setColor(config.colors.error)
                    .setTitle('😈 Dare')
                    .setDescription(dare)
                    .setFooter({ text: `Dared to ${message.author.tag}`, iconURL: message.author.displayAvatarURL() })
                    .setTimestamp();
                
                interaction.update({ embeds: [newEmbed], components: [] });
            }
        });
        
        collector.on('end', (collected) => {
            if (collected.size === 0) {
                reply.edit({ 
                    embeds: [embed.setDescription('Game timed out!')], 
                    components: [] 
                });
            }
        });
    }
};
