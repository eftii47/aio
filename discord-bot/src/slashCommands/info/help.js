const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const fs = require('fs');
const path = require('path');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('help')
        .setDescription('Display all available commands')
        .addStringOption(option =>
            option.setName('command')
                .setDescription('Get info about a specific command')
                .setRequired(false)),
    
    async execute(interaction, client) {
        const commandName = interaction.options.getString('command');
        
        if (commandName) {
            const command = client.commands.get(commandName) || 
                client.commands.find(c => c.aliases && c.aliases.includes(commandName));
            
            if (!command) {
                return interaction.reply({ content: '❌ Command not found.', ephemeral: true });
            }
            
            const embed = new EmbedBuilder()
                .setColor('#5865F2')
                .setTitle(`📖 Command: ${command.name}`)
                .setDescription(command.description || 'No description available')
                .addFields(
                    { name: 'Usage', value: `\`${client.prefix}${command.name} ${command.usage || ''}\``, inline: false },
                    { name: 'Category', value: command.category || 'General', inline: true },
                    { name: 'Cooldown', value: `${command.cooldown || 3} seconds`, inline: true }
                );
            
            if (command.aliases && command.aliases.length > 0) {
                embed.addFields({ name: 'Aliases', value: command.aliases.map(a => `\`${a}\``).join(', '), inline: false });
            }
            
            return interaction.reply({ embeds: [embed] });
        }
        
        // Get all categories
        const categories = {};
        client.commands.forEach(cmd => {
            const cat = cmd.category || 'General';
            if (!categories[cat]) categories[cat] = [];
            categories[cat].push(cmd.name);
        });
        
        const categoryEmojis = {
            'info': '📊',
            'moderation': '🔨',
            'utility': '🔧',
            'fun': '🎮',
            'music': '🎵',
            'settings': '⚙️',
            'owner': '👑',
            'tickets': '🎫',
            'giveaway': '🎉',
            'invites': '📨',
            'voice': '🔊',
            'General': '📁'
        };
        
        // Create main embed
        const mainEmbed = new EmbedBuilder()
            .setColor('#5865F2')
            .setTitle(`${client.user.username} Commands`)
            .setDescription([
                `Use the dropdown menu below to browse commands by category.`,
                ``,
                `**Total Commands:** ${client.commands.size}`,
                `**Prefix:** \`${client.prefix}\``,
                ``,
                `Use \`/help <command>\` for detailed info about a command.`
            ].join('\n'))
            .setThumbnail(client.user.displayAvatarURL({ dynamic: true }))
            .setTimestamp();
        
        // Add category summary
        const categorySummary = Object.entries(categories).map(([cat, cmds]) => {
            const emoji = categoryEmojis[cat] || '📁';
            return `${emoji} **${cat}** - ${cmds.length} commands`;
        }).join('\n');
        
        mainEmbed.addFields({ name: 'Categories', value: categorySummary });
        
        // Create select menu
        const selectMenu = new StringSelectMenuBuilder()
            .setCustomId('help_category')
            .setPlaceholder('Select a category')
            .addOptions(
                Object.keys(categories).map(cat => ({
                    label: cat.charAt(0).toUpperCase() + cat.slice(1),
                    value: cat,
                    emoji: categoryEmojis[cat] || '📁',
                    description: `${categories[cat].length} commands`
                }))
            );
        
        const row = new ActionRowBuilder().addComponents(selectMenu);
        
        const buttons = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setLabel('Support Server')
                .setStyle(ButtonStyle.Link)
                .setURL('https://discord.gg/support'),
            new ButtonBuilder()
                .setLabel('Invite Bot')
                .setStyle(ButtonStyle.Link)
                .setURL(`https://discord.com/oauth2/authorize?client_id=${client.user.id}&permissions=8&scope=bot%20applications.commands`),
            new ButtonBuilder()
                .setLabel('Dashboard')
                .setStyle(ButtonStyle.Link)
                .setURL(process.env.DASHBOARD_URL || 'http://localhost:3000')
        );
        
        const response = await interaction.reply({ embeds: [mainEmbed], components: [row, buttons], fetchReply: true });
        
        // Handle select menu interactions
        const collector = response.createMessageComponentCollector({
            filter: i => i.user.id === interaction.user.id,
            time: 120000
        });
        
        collector.on('collect', async i => {
            if (i.customId === 'help_category') {
                const category = i.values[0];
                const commands = categories[category];
                
                const categoryEmbed = new EmbedBuilder()
                    .setColor('#5865F2')
                    .setTitle(`${categoryEmojis[category] || '📁'} ${category.charAt(0).toUpperCase() + category.slice(1)} Commands`)
                    .setDescription(commands.map(cmd => `\`${cmd}\``).join(', '))
                    .setFooter({ text: `Use /help <command> for more info` });
                
                await i.update({ embeds: [categoryEmbed], components: [row, buttons] });
            }
        });
        
        collector.on('end', () => {
            selectMenu.setDisabled(true);
            interaction.editReply({ components: [row, buttons] }).catch(() => {});
        });
    }
};
