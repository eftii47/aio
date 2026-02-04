const fs = require('fs');
const path = require('path');
const chalk = require('chalk');
const { REST, Routes } = require('discord.js');

module.exports = async (client) => {
    const slashCommands = [];
    const slashFolders = fs.readdirSync(path.join(__dirname, '../slashCommands'));
    
    let slashCount = 0;
    
    for (const folder of slashFolders) {
        const folderPath = path.join(__dirname, `../slashCommands/${folder}`);
        const stat = fs.statSync(folderPath);
        
        if (stat.isDirectory()) {
            const commandFiles = fs.readdirSync(folderPath).filter(file => file.endsWith('.js'));
            
            for (const file of commandFiles) {
                try {
                    const command = require(`../slashCommands/${folder}/${file}`);
                    
                    if (command.data && command.data.name) {
                        client.slashCommands.set(command.data.name, command);
                        slashCommands.push(command.data.toJSON());
                        slashCount++;
                    }
                } catch (error) {
                    console.error(chalk.red(`[SLASH] Error loading ${file}:`), error);
                }
            }
        }
    }
    
    console.log(chalk.green(`[SLASH] Loaded ${slashCount} slash commands`));
    
    // Register slash commands when bot is ready
    client.once('ready', async () => {
        const rest = new REST({ version: '10' }).setToken(process.env.BOT_TOKEN);
        
        try {
            console.log(chalk.yellow('[SLASH] Refreshing application commands...'));
            
            await rest.put(
                Routes.applicationCommands(client.user.id),
                { body: slashCommands }
            );
            
            console.log(chalk.green('[SLASH] Successfully registered application commands'));
        } catch (error) {
            console.error(chalk.red('[SLASH] Error registering commands:'), error);
        }
    });
};
