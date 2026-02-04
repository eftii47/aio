const { EmbedBuilder } = require('discord.js');
const ReactionRole = require('../models/ReactionRole');

module.exports = {
    async handleButton(client, interaction) {
        const [, roleId] = interaction.customId.split('_');
        
        const role = interaction.guild.roles.cache.get(roleId);
        if (!role) {
            return interaction.reply({
                content: '❌ This role no longer exists.',
                ephemeral: true
            });
        }
        
        const member = interaction.member;
        
        if (member.roles.cache.has(roleId)) {
            // Remove role
            await member.roles.remove(role);
            return interaction.reply({
                content: `✅ Removed ${role} from you.`,
                ephemeral: true
            });
        } else {
            // Add role
            await member.roles.add(role);
            return interaction.reply({
                content: `✅ Added ${role} to you.`,
                ephemeral: true
            });
        }
    },
    
    async handleSelectMenu(client, interaction) {
        const [, , messageId] = interaction.customId.split('_');
        
        const reactionRole = await ReactionRole.findOne({
            guildId: interaction.guild.id,
            messageId
        });
        
        if (!reactionRole) {
            return interaction.reply({
                content: '❌ Reaction role configuration not found.',
                ephemeral: true
            });
        }
        
        const member = interaction.member;
        const selectedRoleIds = interaction.values;
        
        // Get all role IDs in this reaction role setup
        const allRoleIds = reactionRole.roles.map(r => r.roleId);
        
        const added = [];
        const removed = [];
        
        for (const roleId of allRoleIds) {
            const role = interaction.guild.roles.cache.get(roleId);
            if (!role) continue;
            
            if (selectedRoleIds.includes(roleId)) {
                // Add role if not already has
                if (!member.roles.cache.has(roleId)) {
                    await member.roles.add(role).catch(() => {});
                    added.push(role.name);
                }
            } else {
                // Remove role if has
                if (member.roles.cache.has(roleId)) {
                    await member.roles.remove(role).catch(() => {});
                    removed.push(role.name);
                }
            }
        }
        
        let description = '';
        if (added.length > 0) {
            description += `✅ Added: ${added.join(', ')}\n`;
        }
        if (removed.length > 0) {
            description += `❌ Removed: ${removed.join(', ')}`;
        }
        if (!description) {
            description = 'No changes made.';
        }
        
        return interaction.reply({
            embeds: [
                new EmbedBuilder()
                    .setColor('#5865F2')
                    .setTitle('Role Update')
                    .setDescription(description)
            ],
            ephemeral: true
        });
    },
    
    async handleReaction(client, reaction, user, added) {
        if (user.bot) return;
        
        const reactionRole = await ReactionRole.findOne({
            guildId: reaction.message.guild.id,
            messageId: reaction.message.id
        });
        
        if (!reactionRole) return;
        
        // Find matching role for this emoji
        const emoji = reaction.emoji.id || reaction.emoji.name;
        const roleConfig = reactionRole.roles.find(r => r.emoji === emoji);
        
        if (!roleConfig) return;
        
        const member = await reaction.message.guild.members.fetch(user.id).catch(() => null);
        if (!member) return;
        
        const role = reaction.message.guild.roles.cache.get(roleConfig.roleId);
        if (!role) return;
        
        try {
            if (added) {
                await member.roles.add(role);
            } else {
                await member.roles.remove(role);
            }
        } catch (error) {
            console.error('Reaction role error:', error);
        }
    }
};
