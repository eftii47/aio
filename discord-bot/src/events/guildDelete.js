module.exports = {
    name: 'guildDelete',
    async execute(client, guild) {
        console.log(`[BOT] Left guild: ${guild.name} (${guild.id})`);
        
        // Remove cached invites
        client.invites.delete(guild.id);
        
        // Update status
        client.user.setActivity(`${client.config.prefix}help | ${client.guilds.cache.size} servers`);
        
        // Note: We don't delete guild data in case they re-add the bot
    }
};
