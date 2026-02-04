const { EmbedBuilder } = require('discord.js');
const config = require('../../config/config');

module.exports = {
    name: 'rate',
    description: 'Rate something',
    aliases: ['howgood', 'ratethis'],
    category: 'fun',
    usage: '<thing to rate>',
    examples: [',,rate pizza', ',,rate @user'],
    cooldown: 3,
    
    async execute(client, message, args, guildSettings) {
        if (!args.length) {
            return message.reply({
                embeds: [createErrorEmbed('Please provide something to rate!')]
            });
        }
        
        const thing = args.join(' ');
        const rating = Math.floor(Math.random() * 101);
        
        let emoji, comment;
        if (rating >= 90) {
            emoji = '🌟';
            comment = 'Absolutely amazing!';
        } else if (rating >= 70) {
            emoji = '😊';
            comment = 'Pretty good!';
        } else if (rating >= 50) {
            emoji = '😐';
            comment = 'Average, I guess.';
        } else if (rating >= 30) {
            emoji = '😕';
            comment = 'Could be better...';
        } else {
            emoji = '💀';
            comment = 'Yikes...';
        }
        
        const progressBar = createProgressBar(rating);
        
        const embed = new EmbedBuilder()
            .setColor(config.colors.primary)
            .setTitle(`${emoji} Rating`)
            .setDescription(`I rate **${thing}** a **${rating}/100**!\n\n${progressBar}\n\n${comment}`)
            .setFooter({ text: `Requested by ${message.author.tag}`, iconURL: message.author.displayAvatarURL() })
            .setTimestamp();
        
        message.reply({ embeds: [embed] });
    }
};

function createProgressBar(value) {
    const filled = Math.floor(value / 10);
    const empty = 10 - filled;
    return '█'.repeat(filled) + '░'.repeat(empty) + ` ${value}%`;
}

function createErrorEmbed(description) {
    return new EmbedBuilder()
        .setColor(config.colors.error)
        .setDescription(`${config.emojis.error} ${description}`);
}
