const { EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

module.exports = {
    async handleButton(client, interaction, args) {
        const action = args[0];
        
        // Handle help category navigation
        if (action === 'back') {
            // Return to main help menu
            await showMainHelp(client, interaction);
        }
    },
    
    async createHelpEmbed(client, page = 0) {
        const categories = {};
        
        client.commands.forEach(cmd => {
            const cat = cmd.category || 'General';
            if (!categories[cat]) categories[cat] = [];
            categories[cat].push(cmd);
        });
        
        const categoryNames = Object.keys(categories);
        const currentCategory = categoryNames[page];
        const commands = categories[currentCategory] || [];
        
        const embed = new EmbedBuilder()
            .setColor('#5865F2')
            .setTitle(`📚 ${currentCategory} Commands`)
            .setDescription(
                commands.map(cmd => 
                    `\`${client.prefix}${cmd.name}\` - ${cmd.description || 'No description'}`
                ).join('\n') || 'No commands in this category'
            )
            .setFooter({ text: `Page ${page + 1}/${categoryNames.length} • Use ${client.prefix}help <command> for more info` })
            .setTimestamp();
        
        return { embed, totalPages: categoryNames.length, currentPage: page };
    }
};

async function showMainHelp(client, interaction) {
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
        'giveaway': '🎉'
    };
    
    const embed = new EmbedBuilder()
        .setColor('#5865F2')
        .setTitle(`${client.user.username} Help`)
        .setDescription(`Use the dropdown menu below to browse commands by category.\n\n**Total Commands:** ${client.commands.size}\n**Prefix:** \`${client.prefix}\``)
        .setThumbnail(client.user.displayAvatarURL({ dynamic: true }))
        .setTimestamp();
    
    const categorySummary = Object.entries(categories).map(([cat, cmds]) => {
        const emoji = categoryEmojis[cat] || '📁';
        return `${emoji} **${cat}** - ${cmds.length} commands`;
    }).join('\n');
    
    embed.addFields({ name: 'Categories', value: categorySummary });
    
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
    
    await interaction.update({ embeds: [embed], components: [row] });
}
