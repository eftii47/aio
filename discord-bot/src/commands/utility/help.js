const { EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const config = require('../../config/config');

module.exports = {
    name: 'help',
    description: 'Show all commands or info about a specific command',
    aliases: ['h', 'commands', 'cmds'],
    category: 'utility',
    usage: '[command]',
    examples: [',,help', ',,help ban'],
    cooldown: 3,
    
    async execute(client, message, args, guildSettings) {
        const prefix = guildSettings?.prefix || config.prefix;
        
        if (args[0]) {
            // Show specific command help
            const commandName = args[0].toLowerCase();
            const command = client.commands.get(commandName) || 
                           client.commands.get(client.aliases.get(commandName));
            
            if (!command) {
                return message.reply({
                    embeds: [createErrorEmbed(`Command \`${commandName}\` not found.`)]
                });
            }
            
            const embed = new EmbedBuilder()
                .setColor(config.colors.primary)
                .setTitle(`📖 Command: ${command.name}`)
                .setDescription(command.description || 'No description available')
                .addFields(
                    { name: 'Category', value: command.category || 'None', inline: true },
                    { name: 'Cooldown', value: `${command.cooldown || config.cooldowns.default}s`, inline: true }
                );
            
            if (command.aliases?.length > 0) {
                embed.addFields({ name: 'Aliases', value: command.aliases.join(', '), inline: true });
            }
            
            if (command.usage) {
                embed.addFields({ name: 'Usage', value: `\`${prefix}${command.name} ${command.usage}\`` });
            }
            
            if (command.examples?.length > 0) {
                embed.addFields({ name: 'Examples', value: command.examples.join('\n') });
            }
            
            if (command.userPermissions?.length > 0) {
                embed.addFields({ name: 'Required Permissions', value: command.userPermissions.join(', '), inline: true });
            }
            
            if (command.premiumOnly) {
                embed.addFields({ name: '👑 Premium', value: 'This command requires premium', inline: true });
            }
            
            if (command.ownerOnly) {
                embed.addFields({ name: '🔒 Owner Only', value: 'Yes', inline: true });
            }
            
            return message.reply({ embeds: [embed] });
        }
        
        // Show main help menu
        const categories = new Map();
        
        client.commands.forEach(cmd => {
            if (cmd.ownerOnly && !config.ownerIds.includes(message.author.id)) return;
            
            const category = cmd.category || 'misc';
            if (!categories.has(category)) {
                categories.set(category, []);
            }
            categories.get(category).push(cmd);
        });
        
        const categoryEmojis = {
            moderation: '🛡️',
            music: '🎵',
            utility: '🔧',
            fun: '🎮',
            settings: '⚙️',
            security: '🔒',
            logging: '📝',
            welcome: '👋',
            roles: '🎭',
            tickets: '🎫',
            giveaway: '🎉',
            levels: '📊',
            owner: '👑',
            premium: '💎',
            misc: '📦'
        };
        
        const embed = new EmbedBuilder()
            .setColor(config.colors.primary)
            .setTitle('📚 AIO Bot Help')
            .setDescription(
                `Welcome to AIO Bot! Use the menu below to browse commands.\n\n` +
                `**Prefix:** \`${prefix}\`\n` +
                `**Total Commands:** ${client.commands.size}\n\n` +
                `Use \`${prefix}help <command>\` for detailed information about a command.`
            )
            .setThumbnail(client.user.displayAvatarURL({ dynamic: true }))
            .setFooter({ text: `Requested by ${message.author.tag}`, iconURL: message.author.displayAvatarURL() })
            .setTimestamp();
        
        // Add category overview
        let categoryList = '';
        categories.forEach((cmds, cat) => {
            const emoji = categoryEmojis[cat] || '📦';
            categoryList += `${emoji} **${capitalizeFirst(cat)}** - ${cmds.length} commands\n`;
        });
        
        embed.addFields({ name: 'Categories', value: categoryList });
        
        // Create select menu
        const selectOptions = [];
        categories.forEach((cmds, cat) => {
            const emoji = categoryEmojis[cat] || '📦';
            selectOptions.push({
                label: capitalizeFirst(cat),
                description: `View ${cmds.length} ${cat} commands`,
                value: `help_${cat}`,
                emoji: emoji
            });
        });
        
        const selectMenu = new ActionRowBuilder()
            .addComponents(
                new StringSelectMenuBuilder()
                    .setCustomId('help_menu')
                    .setPlaceholder('Select a category')
                    .addOptions(selectOptions)
            );
        
        // Create buttons
        const buttons = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setLabel('Invite Bot')
                    .setStyle(ButtonStyle.Link)
                    .setURL(`https://discord.com/api/oauth2/authorize?client_id=${client.user.id}&permissions=8&scope=bot%20applications.commands`),
                new ButtonBuilder()
                    .setLabel('Support Server')
                    .setStyle(ButtonStyle.Link)
                    .setURL('https://discord.gg/yoursupportserver'),
                new ButtonBuilder()
                    .setLabel('Dashboard')
                    .setStyle(ButtonStyle.Link)
                    .setURL(config.dashboard.url),
                new ButtonBuilder()
                    .setCustomId('help_home')
                    .setLabel('Home')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('🏠')
            );
        
        message.reply({ embeds: [embed], components: [selectMenu, buttons] });
    }
};

function capitalizeFirst(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}

function createErrorEmbed(description) {
    return new EmbedBuilder()
        .setColor(config.colors.error)
        .setDescription(`${config.emojis.error} ${description}`);
}
