const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const AutoResponder = require('../../models/AutoResponder');

module.exports = {
    name: 'autoresponder',
    description: 'Configure auto-responder triggers',
    aliases: ['ar', 'autoresponse'],
    usage: '<add/remove/list/clear> [trigger] [response]',
    category: 'settings',
    permissions: [PermissionFlagsBits.ManageGuild],
    cooldown: 3,
    
    async execute(client, message, args) {
        if (!args[0]) {
            return message.reply({
                embeds: [
                    new EmbedBuilder()
                        .setColor('#5865F2')
                        .setTitle('📝 Auto-Responder')
                        .setDescription('Automatically respond to specific trigger words/phrases.')
                        .addFields(
                            { name: 'Add Response', value: `\`${client.prefix}autoresponder add <trigger> | <response>\``, inline: false },
                            { name: 'Remove Response', value: `\`${client.prefix}autoresponder remove <trigger>\``, inline: false },
                            { name: 'List Responses', value: `\`${client.prefix}autoresponder list\``, inline: false },
                            { name: 'Clear All', value: `\`${client.prefix}autoresponder clear\``, inline: false },
                            { name: 'Toggle', value: `\`${client.prefix}autoresponder toggle\``, inline: false }
                        )
                        .addFields(
                            { name: 'Variables', value: '`{user}` - Mention user\n`{username}` - Username\n`{server}` - Server name\n`{membercount}` - Member count', inline: false }
                        )
                ]
            });
        }
        
        const subcommand = args[0].toLowerCase();
        
        switch (subcommand) {
            case 'add': {
                const input = args.slice(1).join(' ');
                const parts = input.split('|').map(p => p.trim());
                
                if (parts.length < 2) {
                    return message.reply('❌ Usage: `autoresponder add <trigger> | <response>`');
                }
                
                const trigger = parts[0].toLowerCase();
                const response = parts.slice(1).join('|'); // Allow | in response
                
                if (trigger.length > 100) {
                    return message.reply('❌ Trigger cannot be longer than 100 characters.');
                }
                
                if (response.length > 2000) {
                    return message.reply('❌ Response cannot be longer than 2000 characters.');
                }
                
                // Check if trigger already exists
                const existing = await AutoResponder.findOne({
                    guildId: message.guild.id,
                    trigger: trigger
                });
                
                if (existing) {
                    existing.response = response;
                    await existing.save();
                    
                    return message.reply({
                        embeds: [
                            new EmbedBuilder()
                                .setColor('#FFA500')
                                .setDescription(`📝 Updated auto-response for trigger: **${trigger}**`)
                        ]
                    });
                }
                
                // Check limit
                const count = await AutoResponder.countDocuments({ guildId: message.guild.id });
                if (count >= 50) {
                    return message.reply('❌ You can only have up to 50 auto-responses. Remove some first.');
                }
                
                await AutoResponder.create({
                    guildId: message.guild.id,
                    trigger: trigger,
                    response: response,
                    createdBy: message.author.id,
                    matchType: 'contains' // exact, contains, startsWith, endsWith
                });
                
                return message.reply({
                    embeds: [
                        new EmbedBuilder()
                            .setColor('#00FF00')
                            .setDescription(`✅ Added auto-response!\n\n**Trigger:** ${trigger}\n**Response:** ${response.substring(0, 100)}${response.length > 100 ? '...' : ''}`)
                    ]
                });
            }
            
            case 'remove':
            case 'delete': {
                const trigger = args.slice(1).join(' ').toLowerCase();
                
                if (!trigger) {
                    return message.reply('❌ Please specify a trigger to remove.');
                }
                
                const deleted = await AutoResponder.findOneAndDelete({
                    guildId: message.guild.id,
                    trigger: trigger
                });
                
                if (!deleted) {
                    return message.reply('❌ No auto-response found with that trigger.');
                }
                
                return message.reply({
                    embeds: [
                        new EmbedBuilder()
                            .setColor('#00FF00')
                            .setDescription(`✅ Removed auto-response for: **${trigger}**`)
                    ]
                });
            }
            
            case 'list': {
                const responses = await AutoResponder.find({ guildId: message.guild.id });
                
                if (responses.length === 0) {
                    return message.reply('📝 No auto-responses configured.');
                }
                
                const embed = new EmbedBuilder()
                    .setColor('#5865F2')
                    .setTitle(`📝 Auto-Responses (${responses.length})`)
                    .setDescription(
                        responses.map((r, i) => 
                            `**${i + 1}.** \`${r.trigger}\` → ${r.response.substring(0, 50)}${r.response.length > 50 ? '...' : ''}`
                        ).join('\n').substring(0, 4000)
                    );
                
                return message.reply({ embeds: [embed] });
            }
            
            case 'clear': {
                const count = await AutoResponder.countDocuments({ guildId: message.guild.id });
                
                if (count === 0) {
                    return message.reply('📝 No auto-responses to clear.');
                }
                
                await AutoResponder.deleteMany({ guildId: message.guild.id });
                
                return message.reply({
                    embeds: [
                        new EmbedBuilder()
                            .setColor('#00FF00')
                            .setDescription(`✅ Cleared **${count}** auto-responses.`)
                    ]
                });
            }
            
            case 'toggle': {
                const Guild = require('../../models/Guild');
                const settings = await Guild.findOne({ guildId: message.guild.id });
                
                const enabled = !settings?.autoResponder?.enabled;
                
                await Guild.findOneAndUpdate(
                    { guildId: message.guild.id },
                    { $set: { 'autoResponder.enabled': enabled } },
                    { upsert: true }
                );
                
                return message.reply({
                    embeds: [
                        new EmbedBuilder()
                            .setColor(enabled ? '#00FF00' : '#FF0000')
                            .setDescription(`${enabled ? '✅' : '❌'} Auto-responder is now **${enabled ? 'enabled' : 'disabled'}**`)
                    ]
                });
            }
            
            default:
                return message.reply('❌ Invalid subcommand. Use `add`, `remove`, `list`, `clear`, or `toggle`.');
        }
    }
};
