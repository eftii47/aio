const { EmbedBuilder } = require('discord.js');
const config = require('../../config/config');
const util = require('util');

module.exports = {
    name: 'eval',
    description: 'Evaluate JavaScript code',
    aliases: ['ev', 'evaluate'],
    category: 'owner',
    usage: '<code>',
    ownerOnly: true,
    cooldown: 0,
    
    async execute(client, message, args, guildSettings) {
        // Double check owner
        const ownerIds = process.env.OWNER_IDS?.split(',') || [];
        if (!ownerIds.includes(message.author.id)) {
            return message.reply('❌ This command is owner only!');
        }
        
        const code = args.join(' ');
        
        if (!code) {
            return message.reply('❌ Please provide code to evaluate!');
        }
        
        try {
            // Useful shortcuts for eval
            const guild = message.guild;
            const channel = message.channel;
            const member = message.member;
            const user = message.author;
            const msg = message;
            const bot = client;
            
            let evaled = eval(code);
            
            if (evaled instanceof Promise) {
                evaled = await evaled;
            }
            
            let output = typeof evaled === 'string' ? evaled : util.inspect(evaled, { depth: 0 });
            
            // Clean sensitive info
            output = clean(output);
            
            // Truncate if too long
            if (output.length > 1990) {
                output = output.substring(0, 1990) + '...';
            }
            
            const embed = new EmbedBuilder()
                .setColor(config.colors.success)
                .addFields(
                    { name: '📥 Input', value: `\`\`\`js\n${code.substring(0, 1000)}\n\`\`\`` },
                    { name: '📤 Output', value: `\`\`\`js\n${output}\n\`\`\`` },
                    { name: '📊 Type', value: `\`\`\`${typeof evaled}\`\`\``, inline: true }
                )
                .setTimestamp();
            
            message.reply({ embeds: [embed] });
            
        } catch (error) {
            const embed = new EmbedBuilder()
                .setColor(config.colors.error)
                .addFields(
                    { name: '📥 Input', value: `\`\`\`js\n${code.substring(0, 1000)}\n\`\`\`` },
                    { name: '❌ Error', value: `\`\`\`js\n${clean(error.toString()).substring(0, 1000)}\n\`\`\`` }
                )
                .setTimestamp();
            
            message.reply({ embeds: [embed] });
        }
    }
};

function clean(text) {
    if (typeof text !== 'string') {
        text = util.inspect(text, { depth: 1 });
    }
    
    // Replace sensitive info
    text = text
        .replace(/`/g, '`\u200b')
        .replace(/@/g, '@\u200b')
        .replace(new RegExp(process.env.BOT_TOKEN, 'gi'), '[TOKEN]')
        .replace(new RegExp(process.env.MONGODB_URI, 'gi'), '[MONGODB]')
        .replace(new RegExp(process.env.CLIENT_SECRET, 'gi'), '[SECRET]');
    
    return text;
}
