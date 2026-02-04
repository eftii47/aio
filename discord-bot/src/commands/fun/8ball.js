const { EmbedBuilder } = require('discord.js');
const config = require('../../config/config');

const eightBallResponses = [
    // Positive
    'It is certain.',
    'It is decidedly so.',
    'Without a doubt.',
    'Yes definitely.',
    'You may rely on it.',
    'As I see it, yes.',
    'Most likely.',
    'Outlook good.',
    'Yes.',
    'Signs point to yes.',
    // Neutral
    'Reply hazy, try again.',
    'Ask again later.',
    'Better not tell you now.',
    'Cannot predict now.',
    'Concentrate and ask again.',
    // Negative
    'Don\'t count on it.',
    'My reply is no.',
    'My sources say no.',
    'Outlook not so good.',
    'Very doubtful.'
];

module.exports = {
    name: '8ball',
    description: 'Ask the magic 8ball a question',
    aliases: ['8b', 'magic8ball', 'eightball'],
    category: 'fun',
    usage: '<question>',
    examples: [',,8ball Will I pass my exam?'],
    cooldown: 3,
    
    async execute(client, message, args, guildSettings) {
        if (!args.length) {
            return message.reply({
                embeds: [createErrorEmbed('Please ask a question!')]
            });
        }
        
        const question = args.join(' ');
        const response = eightBallResponses[Math.floor(Math.random() * eightBallResponses.length)];
        
        let color = config.colors.primary;
        if (eightBallResponses.indexOf(response) < 10) {
            color = config.colors.success;
        } else if (eightBallResponses.indexOf(response) >= 15) {
            color = config.colors.error;
        } else {
            color = config.colors.warning;
        }
        
        const embed = new EmbedBuilder()
            .setColor(color)
            .setTitle('🎱 Magic 8-Ball')
            .addFields(
                { name: '❓ Question', value: question },
                { name: '🔮 Answer', value: response }
            )
            .setFooter({ text: `Asked by ${message.author.tag}`, iconURL: message.author.displayAvatarURL() })
            .setTimestamp();
        
        message.reply({ embeds: [embed] });
    }
};

function createErrorEmbed(description) {
    return new EmbedBuilder()
        .setColor(config.colors.error)
        .setDescription(`${config.emojis.error} ${description}`);
}
