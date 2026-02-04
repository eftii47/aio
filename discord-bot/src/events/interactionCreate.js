const { EmbedBuilder, Collection } = require('discord.js');
const config = require('../config/config');

module.exports = {
    name: 'interactionCreate',
    async execute(client, interaction) {
        // Handle Slash Commands
        if (interaction.isChatInputCommand()) {
            const command = client.slashCommands.get(interaction.commandName);
            if (!command) return;
            
            // Cooldown handling
            if (!client.cooldowns.has(interaction.commandName)) {
                client.cooldowns.set(interaction.commandName, new Collection());
            }
            
            const now = Date.now();
            const timestamps = client.cooldowns.get(interaction.commandName);
            const cooldownAmount = (command.cooldown || 3) * 1000;
            
            if (timestamps.has(interaction.user.id)) {
                const expirationTime = timestamps.get(interaction.user.id) + cooldownAmount;
                
                if (now < expirationTime) {
                    const timeLeft = (expirationTime - now) / 1000;
                    return interaction.reply({
                        content: `⏳ Please wait ${timeLeft.toFixed(1)} seconds before using \`/${interaction.commandName}\` again.`,
                        ephemeral: true
                    });
                }
            }
            
            timestamps.set(interaction.user.id, now);
            setTimeout(() => timestamps.delete(interaction.user.id), cooldownAmount);
            
            try {
                await command.execute(interaction, client);
            } catch (error) {
                console.error(`Error executing slash command ${interaction.commandName}:`, error);
                
                const errorEmbed = new EmbedBuilder()
                    .setColor(config.colors.error)
                    .setDescription(`${config.emojis.error} An error occurred while executing this command.`);
                
                if (interaction.replied || interaction.deferred) {
                    await interaction.followUp({ embeds: [errorEmbed], ephemeral: true });
                } else {
                    await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
                }
            }
        }
        
        // Handle Autocomplete
        else if (interaction.isAutocomplete()) {
            const command = client.slashCommands.get(interaction.commandName);
            if (!command || !command.autocomplete) return;
            
            try {
                await command.autocomplete(interaction, client);
            } catch (error) {
                console.error(`Autocomplete error for ${interaction.commandName}:`, error);
            }
        }
        
        // Handle Buttons
        else if (interaction.isButton()) {
            await handleButton(client, interaction);
        }
        
        // Handle Select Menus
        else if (interaction.isStringSelectMenu()) {
            await handleSelectMenu(client, interaction);
        }
        
        // Handle Modals
        else if (interaction.isModalSubmit()) {
            await handleModal(client, interaction);
        }
    }
};

async function handleButton(client, interaction) {
    const [action, ...args] = interaction.customId.split('_');
    
    switch (action) {
        case 'ticket':
            // Handle ticket buttons
            const ticketHandler = require('../utils/ticketHandler');
            await ticketHandler.handleButton(client, interaction, args);
            break;
            
        case 'giveaway':
            // Handle giveaway buttons
            const giveawayHandler = require('../utils/giveawayHandler');
            await giveawayHandler.handleButton(client, interaction, args);
            break;
            
        case 'music':
            // Handle music buttons
            const musicHandler = require('../utils/musicHandler');
            await musicHandler.handleButton(client, interaction, args);
            break;
            
        case 'help':
            // Handle help menu buttons
            const helpHandler = require('../utils/helpHandler');
            await helpHandler.handleButton(client, interaction, args);
            break;
            
        case 'verify':
            // Handle verification
            await handleVerification(client, interaction);
            break;
            
        default:
            // Unknown button
            break;
    }
}

async function handleSelectMenu(client, interaction) {
    const [action, ...args] = interaction.customId.split('_');
    
    switch (action) {
        case 'help':
            const helpHandler = require('../utils/helpHandler');
            await helpHandler.handleSelectMenu(client, interaction);
            break;
            
        case 'color':
            await handleColorRole(client, interaction);
            break;
            
        case 'reaction':
            await handleReactionRoleMenu(client, interaction);
            break;
            
        default:
            break;
    }
}

async function handleModal(client, interaction) {
    const [action, ...args] = interaction.customId.split('_');
    
    switch (action) {
        case 'ticket':
            const ticketHandler = require('../utils/ticketHandler');
            await ticketHandler.handleModal(client, interaction, args);
            break;
            
        case 'giveaway':
            const giveawayHandler = require('../utils/giveawayHandler');
            await giveawayHandler.handleModal(client, interaction, args);
            break;
            
        default:
            break;
    }
}

async function handleVerification(client, interaction) {
    const Guild = require('../models/Guild');
    const guildSettings = await Guild.findOne({ guildId: interaction.guild.id });
    
    if (!guildSettings?.security?.verificationEnabled) {
        return interaction.reply({
            content: 'Verification is not set up for this server.',
            ephemeral: true
        });
    }
    
    const role = interaction.guild.roles.cache.get(guildSettings.security.verificationRole);
    if (!role) {
        return interaction.reply({
            content: 'Verification role not found.',
            ephemeral: true
        });
    }
    
    try {
        await interaction.member.roles.add(role);
        interaction.reply({
            embeds: [new EmbedBuilder()
                .setColor(config.colors.success)
                .setDescription(`${config.emojis.success} You have been verified!`)
            ],
            ephemeral: true
        });
    } catch (error) {
        interaction.reply({
            content: 'Failed to verify. Please contact a moderator.',
            ephemeral: true
        });
    }
}

async function handleColorRole(client, interaction) {
    const ColorRole = require('../models/ColorRole');
    const colorRoleData = await ColorRole.findOne({ guildId: interaction.guild.id });
    
    if (!colorRoleData?.enabled) {
        return interaction.reply({
            content: 'Color roles are not set up for this server.',
            ephemeral: true
        });
    }
    
    const selectedRoleId = interaction.values[0];
    const roleConfig = colorRoleData.roles.find(r => r.roleId === selectedRoleId);
    
    if (!roleConfig) {
        return interaction.reply({
            content: 'Role not found.',
            ephemeral: true
        });
    }
    
    // Remove other color roles
    const allColorRoleIds = colorRoleData.roles.map(r => r.roleId);
    for (const roleId of allColorRoleIds) {
        if (interaction.member.roles.cache.has(roleId)) {
            await interaction.member.roles.remove(roleId).catch(() => {});
        }
    }
    
    // Add selected role
    const role = interaction.guild.roles.cache.get(selectedRoleId);
    if (role) {
        await interaction.member.roles.add(role);
        interaction.reply({
            embeds: [new EmbedBuilder()
                .setColor(roleConfig.color)
                .setDescription(`${config.emojis.success} Your color has been set to **${roleConfig.name}**!`)
            ],
            ephemeral: true
        });
    } else {
        interaction.reply({
            content: 'Failed to apply color role.',
            ephemeral: true
        });
    }
}

async function handleReactionRoleMenu(client, interaction) {
    const selectedRoleId = interaction.values[0];
    const role = interaction.guild.roles.cache.get(selectedRoleId);
    
    if (!role) {
        return interaction.reply({
            content: 'Role not found.',
            ephemeral: true
        });
    }
    
    if (interaction.member.roles.cache.has(selectedRoleId)) {
        await interaction.member.roles.remove(role);
        interaction.reply({
            embeds: [new EmbedBuilder()
                .setColor(config.colors.error)
                .setDescription(`${config.emojis.error} Removed role: **${role.name}**`)
            ],
            ephemeral: true
        });
    } else {
        await interaction.member.roles.add(role);
        interaction.reply({
            embeds: [new EmbedBuilder()
                .setColor(config.colors.success)
                .setDescription(`${config.emojis.success} Added role: **${role.name}**`)
            ],
            ephemeral: true
        });
    }
}
