const ReactionRole = require('../models/ReactionRole');

module.exports = {
    name: 'messageReactionRemove',
    async execute(client, reaction, user) {
        if (user.bot) return;
        
        // Handle partial reactions
        if (reaction.partial) {
            try {
                await reaction.fetch();
            } catch (error) {
                console.error('Error fetching reaction:', error);
                return;
            }
        }
        
        // Check for reaction roles
        const reactionRole = await ReactionRole.findOne({
            guildId: reaction.message.guild.id,
            messageId: reaction.message.id,
            enabled: true
        });
        
        if (!reactionRole) return;
        
        const emoji = reaction.emoji.id ? reaction.emoji.id : reaction.emoji.name;
        const roleConfig = reactionRole.roles.find(r => r.emoji === emoji || r.emoji === reaction.emoji.toString());
        
        if (!roleConfig) return;
        
        const guild = reaction.message.guild;
        const member = await guild.members.fetch(user.id).catch(() => null);
        
        if (!member) return;
        
        const role = guild.roles.cache.get(roleConfig.roleId);
        if (!role) return;
        
        try {
            switch (reactionRole.type) {
                case 'normal':
                case 'unique':
                case 'limit':
                    await member.roles.remove(role);
                    break;
                    
                case 'reversed':
                    await member.roles.add(role);
                    break;
                    
                // verify and drop don't need removal handling
            }
        } catch (error) {
            console.error('Error handling reaction role removal:', error);
        }
    }
};
