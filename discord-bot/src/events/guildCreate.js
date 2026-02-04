const Guild = require('../models/Guild');

module.exports = {
    name: 'guildCreate',
    async execute(client, guild) {
        console.log(`[BOT] Joined new guild: ${guild.name} (${guild.id})`);
        
        // Create guild settings
        await Guild.findOneAndUpdate(
            { guildId: guild.id },
            { 
                guildId: guild.id,
                guildName: guild.name
            },
            { upsert: true }
        );
        
        // Cache invites
        try {
            const invites = await guild.invites.fetch();
            client.invites.set(guild.id, invites);
        } catch (error) {
            console.error(`Failed to cache invites for ${guild.name}:`, error);
        }
        
        // Update status
        client.user.setActivity(`${client.config.prefix}help | ${client.guilds.cache.size} servers`);
    }
};
