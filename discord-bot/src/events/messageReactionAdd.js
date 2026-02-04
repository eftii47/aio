const ReactionRole = require('../models/ReactionRole');

module.exports = {
    name: 'messageReactionAdd',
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
        
        // Check required role
        if (reactionRole.requiredRole && !member.roles.cache.has(reactionRole.requiredRole)) {
            await reaction.users.remove(user.id).catch(() => {});
            return;
        }
        
        // Check ignored roles
        if (reactionRole.ignoredRoles.some(r => member.roles.cache.has(r))) {
            await reaction.users.remove(user.id).catch(() => {});
            return;
        }
        
        const role = guild.roles.cache.get(roleConfig.roleId);
        if (!role) return;
        
        try {
            switch (reactionRole.type) {
                case 'normal':
                    await member.roles.add(role);
                    break;
                    
                case 'unique':
                    // Remove other roles from this reaction role message
                    const otherRoles = reactionRole.roles
                        .filter(r => r.roleId !== roleConfig.roleId)
                        .map(r => r.roleId);
                    
                    for (const otherRoleId of otherRoles) {
                        if (member.roles.cache.has(otherRoleId)) {
                            await member.roles.remove(otherRoleId).catch(() => {});
                        }
                    }
                    await member.roles.add(role);
                    break;
                    
                case 'verify':
                    await member.roles.add(role);
                    await reaction.users.remove(user.id).catch(() => {});
                    break;
                    
                case 'drop':
                    await member.roles.add(role);
                    await reaction.message.reactions.removeAll().catch(() => {});
                    break;
                    
                case 'reversed':
                    await member.roles.remove(role);
                    break;
                    
                case 'limit':
                    const currentRoles = reactionRole.roles
                        .filter(r => member.roles.cache.has(r.roleId))
                        .length;
                    
                    if (currentRoles < reactionRole.maxRoles) {
                        await member.roles.add(role);
                    } else {
                        await reaction.users.remove(user.id).catch(() => {});
                    }
                    break;
            }
        } catch (error) {
            console.error('Error handling reaction role:', error);
        }
    }
};
