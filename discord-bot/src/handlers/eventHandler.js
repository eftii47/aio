const fs = require('fs');
const path = require('path');
const chalk = require('chalk');

module.exports = (client) => {
    const eventFiles = fs.readdirSync(path.join(__dirname, '../events')).filter(file => file.endsWith('.js'));
    
    let eventCount = 0;
    
    for (const file of eventFiles) {
        try {
            const event = require(`../events/${file}`);
            const eventName = file.split('.')[0];
            
            if (event.once) {
                client.once(eventName, (...args) => event.execute(client, ...args));
            } else {
                client.on(eventName, (...args) => event.execute(client, ...args));
            }
            
            eventCount++;
            console.log(chalk.cyan(`[EVENT] ${eventName} loaded`));
        } catch (error) {
            console.error(chalk.red(`[EVENT] Error loading ${file}:`), error);
        }
    }
    
    console.log(chalk.green(`[EVENTS] Loaded ${eventCount} events`));
};
