const fs = require('fs');
const path = require('path');
const chalk = require('chalk');
const { REST, Routes } = require('discord.js');
const AsciiTable = require('ascii-table');

module.exports = async (client) => {
    const table = new AsciiTable('Slash Commands Loaded');
    table.setHeading('Command', 'Category', 'Status');
    
    const slashCommands = [];
    const slashFolders = fs.readdirSync(path.join(__dirname, '../slashCommands'));
    
    let commandCount = 0;
    
    for (const folder of slashFolders) {
        const folderPath = path.join(__dirname, `../slashCommands/${folder}`);
        
        // Check if it's a directory
        if (!fs.statSync(folderPath).isDirectory()) continue;
        
        const commandFiles = fs.readdirSync(folderPath).filter(file => file.endsWith('.js'));
        
        for (const file of commandFiles) {
            try {
                const command = require(`../slashCommands/${folder}/${file}`);
                
                if (command.data && command.data.name) {
                    // Add category to command
                    command.category = folder;
                    
                    // Store in collection
                    client.slashCommands.set(command.data.name, command);
                    
                    // Add to array for registration
                    slashCommands.push(command.data.toJSON());
                    
                    table.addRow(command.data.name, folder, '✓ Loaded');
                    commandCount++;
                } else {
                    table.addRow(file, folder, '✗ No Data');
                }
            } catch (error) {
                table.addRow(file, folder, '✗ Error');
                console.error(chalk.red(`[SLASH] Error loading ${file}:`), error);
            }
        }
    }
    
    console.log(table.toString());
    console.log(chalk.green(`[SLASH] Loaded ${commandCount} slash commands`));
    
    // Register slash commands with Discord API
    if (slashCommands.length > 0) {
        const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);
        
        try {
            console.log(chalk.yellow('[SLASH] Registering slash commands...'));
            
            // Global commands (takes up to 1 hour to propagate)
            await rest.put(
                Routes.applicationCommands(client.user.id),
                { body: slashCommands }
            );
            
            console.log(chalk.green(`[SLASH] Successfully registered ${slashCommands.length} slash commands globally`));
            
        } catch (error) {
            console.error(chalk.red('[SLASH] Error registering slash commands:'), error);
        }
    }
};
