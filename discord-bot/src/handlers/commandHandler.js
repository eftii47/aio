const fs = require('fs');
const path = require('path');
const chalk = require('chalk');
const AsciiTable = require('ascii-table');

module.exports = (client) => {
    const table = new AsciiTable('Commands Loaded');
    table.setHeading('Command', 'Category', 'Status');
    
    const commandFolders = fs.readdirSync(path.join(__dirname, '../commands'));
    
    let commandCount = 0;
    
    for (const folder of commandFolders) {
        const commandFiles = fs.readdirSync(path.join(__dirname, `../commands/${folder}`)).filter(file => file.endsWith('.js'));
        
        for (const file of commandFiles) {
            try {
                const command = require(`../commands/${folder}/${file}`);
                
                if (command.name) {
                    client.commands.set(command.name, command);
                    
                    // Register aliases
                    if (command.aliases && Array.isArray(command.aliases)) {
                        command.aliases.forEach(alias => {
                            client.aliases.set(alias, command.name);
                        });
                    }
                    
                    table.addRow(command.name, folder, '✓ Loaded');
                    commandCount++;
                } else {
                    table.addRow(file, folder, '✗ No Name');
                }
            } catch (error) {
                table.addRow(file, folder, '✗ Error');
                console.error(chalk.red(`[COMMAND] Error loading ${file}:`), error);
            }
        }
    }
    
    console.log(table.toString());
    console.log(chalk.green(`[COMMANDS] Loaded ${commandCount} commands`));
};
