const { EmbedBuilder } = require('discord.js');
const config = require('../../config/config');
const path = require('path');

module.exports = {
    name: 'reload',
    description: 'Reload a command',
    aliases: ['rl'],
    category: 'owner',
    usage: '<command>',
    ownerOnly: true,
    cooldown: 0,
    
    async execute(client, message, args, guildSettings) {
        const ownerIds = process.env.OWNER_IDS?.split(',') || [];
        if (!ownerIds.includes(message.author.id)) {
            return message.reply('❌ This command is owner only!');
        }
        
        if (!args[0]) {
            return message.reply('❌ Please provide a command name to reload!');
        }
        
        const commandName = args[0].toLowerCase();
        const command = client.commands.get(commandName) || 
                       client.commands.find(c => c.aliases && c.aliases.includes(commandName));
        
        if (!command) {
            return message.reply(`❌ Command \`${commandName}\` not found!`);
        }
        
        try {
            // Find the command file
            const commandFolders = require('fs').readdirSync(path.join(__dirname, '..'));
            let filePath;
            
            for (const folder of commandFolders) {
                const folderPath = path.join(__dirname, '..', folder);
                const stat = require('fs').statSync(folderPath);
                
                if (stat.isDirectory()) {
                    const files = require('fs').readdirSync(folderPath);
                    const file = files.find(f => f === `${command.name}.js`);
                    
                    if (file) {
                        filePath = path.join(folderPath, file);
                        break;
                    }
                }
            }
            
            if (!filePath) {
                return message.reply('❌ Could not find command file!');
            }
            
            // Delete from cache and reload
            delete require.cache[require.resolve(filePath)];
            
            const newCommand = require(filePath);
            client.commands.set(newCommand.name, newCommand);
            
            message.reply({
                embeds: [new EmbedBuilder()
                    .setColor(config.colors.success)
                    .setDescription(`${config.emojis.success} Reloaded command \`${command.name}\`!`)
                ]
            });
            
        } catch (error) {
            console.error(error);
            message.reply({
                embeds: [new EmbedBuilder()
                    .setColor(config.colors.error)
                    .setDescription(`${config.emojis.error} Error reloading: \`${error.message}\``)
                ]
            });
        }
    }
};
