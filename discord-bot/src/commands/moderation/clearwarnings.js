const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const Member = require('../../models/Member');
const config = require('../../config/config');

module.exports = {
    name: 'clearwarnings',
    description: 'Clear all warnings for a user',
    aliases: ['clearwarns', 'resetwarnings', 'resetwarns'],
    category: 'moderation',
    usage: '<user>',
    examples: [',,clearwarnings @user'],
    userPermissions: [PermissionFlagsBits.Administrator],
    cooldown: 5,
    
    async execute(client, message, args, guildSettings) {
        if (!args[0]) {
            return message.reply({
                embeds: [createErrorEmbed('Please specify a user.')]
            });
        }
        
        const target = message.mentions.members.first() || 
                       await message.guild.members.fetch(args[0]).catch(() => null);
        
        if (!target) {
            return message.reply({
                embeds: [createErrorEmbed('User not found.')]
            });
        }
        
        const memberData = await Member.findOne({ 
            odId: target.id, 
            guildId: message.guild.id 
        });
        
        if (!memberData || memberData.warnings.length === 0) {
            return message.reply({
                embeds: [createErrorEmbed('This user has no warnings to clear.')]
            });
        }
        
        const warnCount = memberData.warnings.length;
        
        await Member.findOneAndUpdate(
            { odId: target.id, guildId: message.guild.id },
            { $set: { warnings: [] } }
        );
        
        const embed = new EmbedBuilder()
            .setColor(config.colors.success)
            .setTitle(`${config.emojis.success} Warnings Cleared`)
            .setDescription(`Cleared **${warnCount}** warnings from **${target.user.tag}**`)
            .addFields(
                { name: 'Cleared By', value: message.author.tag, inline: true }
            )
            .setThumbnail(target.user.displayAvatarURL({ dynamic: true }))
            .setTimestamp();
        
        message.reply({ embeds: [embed] });
        
        if (guildSettings?.logging?.modLog) {
            const logChannel = message.guild.channels.cache.get(guildSettings.logging.modLog);
            if (logChannel) logChannel.send({ embeds: [embed] }).catch(() => {});
        }
    }
};

function createErrorEmbed(description) {
    return new EmbedBuilder()
        .setColor(config.colors.error)
        .setDescription(`${config.emojis.error} ${description}`);
}
