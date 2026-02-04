const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const AutoReact = require('../../models/AutoReact');

module.exports = {
    name: 'autoreact',
    description: 'Configure auto-react triggers',
    aliases: ['areact'],
    usage: '<add/remove/list/clear> [trigger] [emoji]',
    category: 'settings',
    permissions: [PermissionFlagsBits.ManageGuild],
    cooldown: 3,
    
    async execute(client, message, args) {
        if (!args[0]) {
            return message.reply({
                embeds: [
                    new EmbedBuilder()
                        .setColor('#5865F2')
                        .setTitle('😀 Auto-React')
                        .setDescription('Automatically react to messages containing specific words.')
                        .addFields(
                            { name: 'Add Reaction', value: `\`${client.prefix}autoreact add <trigger> <emoji>\``, inline: false },
                            { name: 'Remove Reaction', value: `\`${client.prefix}autoreact remove <trigger>\``, inline: false },
                            { name: 'List Reactions', value: `\`${client.prefix}autoreact list\``, inline: false },
                            { name: 'Clear All', value: `\`${client.prefix}autoreact clear\``, inline: false },
                            { name: 'Toggle', value: `\`${client.prefix}autoreact toggle\``, inline: false }
                        )
                ]
            });
        }
        
        const subcommand = args[0].toLowerCase();
        
        switch (subcommand) {
            case 'add': {
                if (args.length < 3) {
                    return message.reply('❌ Usage: `autoreact add <trigger> <emoji>`');
                }
                
                const emoji = args[args.length - 1];
                const trigger = args.slice(1, -1).join(' ').toLowerCase();
                
                if (trigger.length > 100) {
                    return message.reply('❌ Trigger cannot be longer than 100 characters.');
                }
                
                // Validate emoji
                const emojiRegex = /^(\p{Emoji_Presentation}|\p{Extended_Pictographic}|<a?:\w+:\d+>)$/u;
                if (!emojiRegex.test(emoji)) {
                    return message.reply('❌ Invalid emoji. Please provide a valid Unicode or custom emoji.');
                }
                
                // Check if trigger already exists
                const existing = await AutoReact.findOne({
                    guildId: message.guild.id,
                    trigger: trigger
                });
                
                if (existing) {
                    // Add emoji to existing trigger
                    if (existing.emojis.includes(emoji)) {
                        return message.reply('❌ This emoji is already set for this trigger.');
                    }
                    
                    if (existing.emojis.length >= 5) {
                        return message.reply('❌ Maximum 5 emojis per trigger.');
                    }
                    
                    existing.emojis.push(emoji);
                    await existing.save();
                    
                    return message.reply({
                        embeds: [
                            new EmbedBuilder()
                                .setColor('#FFA500')
                                .setDescription(`📝 Added ${emoji} to trigger: **${trigger}**\nEmojis: ${existing.emojis.join(' ')}`)
                        ]
                    });
                }
                
                // Check limit
                const count = await AutoReact.countDocuments({ guildId: message.guild.id });
                if (count >= 30) {
                    return message.reply('❌ You can only have up to 30 auto-react triggers. Remove some first.');
                }
                
                await AutoReact.create({
                    guildId: message.guild.id,
                    trigger: trigger,
                    emojis: [emoji],
                    createdBy: message.author.id,
                    matchType: 'contains'
                });
                
                return message.reply({
                    embeds: [
                        new EmbedBuilder()
                            .setColor('#00FF00')
                            .setDescription(`✅ Added auto-react!\n\n**Trigger:** ${trigger}\n**Emoji:** ${emoji}`)
                    ]
                });
            }
            
            case 'remove':
            case 'delete': {
                const trigger = args.slice(1).join(' ').toLowerCase();
                
                if (!trigger) {
                    return message.reply('❌ Please specify a trigger to remove.');
                }
                
                const deleted = await AutoReact.findOneAndDelete({
                    guildId: message.guild.id,
                    trigger: trigger
                });
                
                if (!deleted) {
                    return message.reply('❌ No auto-react found with that trigger.');
                }
                
                return message.reply({
                    embeds: [
                        new EmbedBuilder()
                            .setColor('#00FF00')
                            .setDescription(`✅ Removed auto-react for: **${trigger}**`)
                    ]
                });
            }
            
            case 'removeemoji': {
                if (args.length < 3) {
                    return message.reply('❌ Usage: `autoreact removeemoji <trigger> <emoji>`');
                }
                
                const emoji = args[args.length - 1];
                const trigger = args.slice(1, -1).join(' ').toLowerCase();
                
                const existing = await AutoReact.findOne({
                    guildId: message.guild.id,
                    trigger: trigger
                });
                
                if (!existing) {
                    return message.reply('❌ No auto-react found with that trigger.');
                }
                
                existing.emojis = existing.emojis.filter(e => e !== emoji);
                
                if (existing.emojis.length === 0) {
                    await existing.deleteOne();
                    return message.reply({
                        embeds: [
                            new EmbedBuilder()
                                .setColor('#00FF00')
                                .setDescription(`✅ Removed auto-react for: **${trigger}** (no emojis left)`)
                        ]
                    });
                }
                
                await existing.save();
                
                return message.reply({
                    embeds: [
                        new EmbedBuilder()
                            .setColor('#00FF00')
                            .setDescription(`✅ Removed ${emoji} from trigger: **${trigger}**\nRemaining: ${existing.emojis.join(' ')}`)
                    ]
                });
            }
            
            case 'list': {
                const reactions = await AutoReact.find({ guildId: message.guild.id });
                
                if (reactions.length === 0) {
                    return message.reply('😀 No auto-reacts configured.');
                }
                
                const embed = new EmbedBuilder()
                    .setColor('#5865F2')
                    .setTitle(`😀 Auto-Reacts (${reactions.length})`)
                    .setDescription(
                        reactions.map((r, i) => 
                            `**${i + 1}.** \`${r.trigger}\` → ${r.emojis.join(' ')}`
                        ).join('\n').substring(0, 4000)
                    );
                
                return message.reply({ embeds: [embed] });
            }
            
            case 'clear': {
                const count = await AutoReact.countDocuments({ guildId: message.guild.id });
                
                if (count === 0) {
                    return message.reply('😀 No auto-reacts to clear.');
                }
                
                await AutoReact.deleteMany({ guildId: message.guild.id });
                
                return message.reply({
                    embeds: [
                        new EmbedBuilder()
                            .setColor('#00FF00')
                            .setDescription(`✅ Cleared **${count}** auto-reacts.`)
                    ]
                });
            }
            
            case 'toggle': {
                const Guild = require('../../models/Guild');
                const settings = await Guild.findOne({ guildId: message.guild.id });
                
                const enabled = !settings?.autoReact?.enabled;
                
                await Guild.findOneAndUpdate(
                    { guildId: message.guild.id },
                    { $set: { 'autoReact.enabled': enabled } },
                    { upsert: true }
                );
                
                return message.reply({
                    embeds: [
                        new EmbedBuilder()
                            .setColor(enabled ? '#00FF00' : '#FF0000')
                            .setDescription(`${enabled ? '✅' : '❌'} Auto-react is now **${enabled ? 'enabled' : 'disabled'}**`)
                    ]
                });
            }
            
            default:
                return message.reply('❌ Invalid subcommand. Use `add`, `remove`, `removeemoji`, `list`, `clear`, or `toggle`.');
        }
    }
};
