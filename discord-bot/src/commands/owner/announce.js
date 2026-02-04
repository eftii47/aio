const { EmbedBuilder } = require('discord.js');
const config = require('../../config/config');

module.exports = {
    name: 'announce',
    description: 'Send announcement to all servers',
    aliases: ['broadcast', 'ann'],
    category: 'owner',
    usage: '<message>',
    ownerOnly: true,
    cooldown: 0,
    
    async execute(client, message, args, guildSettings) {
        const ownerIds = process.env.OWNER_IDS?.split(',') || [];
        if (!ownerIds.includes(message.author.id)) {
            return message.reply('❌ This command is owner only!');
        }
        
        const announcement = args.join(' ');
        
        if (!announcement) {
            return message.reply('❌ Please provide an announcement message!');
        }
        
        const confirmEmbed = new EmbedBuilder()
            .setColor(config.colors.warning)
            .setTitle('⚠️ Confirm Announcement')
            .setDescription(`This will send the following message to **${client.guilds.cache.size}** servers:\n\n${announcement}`)
            .setFooter({ text: 'React with ✅ to confirm or ❌ to cancel' });
        
        const confirmMsg = await message.reply({ embeds: [confirmEmbed] });
        
        await confirmMsg.react('✅');
        await confirmMsg.react('❌');
        
        const filter = (reaction, user) => 
            ['✅', '❌'].includes(reaction.emoji.name) && user.id === message.author.id;
        
        try {
            const collected = await confirmMsg.awaitReactions({ filter, max: 1, time: 30000, errors: ['time'] });
            const reaction = collected.first();
            
            if (reaction.emoji.name === '❌') {
                return confirmMsg.edit({
                    embeds: [new EmbedBuilder()
                        .setColor(config.colors.error)
                        .setDescription('Announcement cancelled.')
                    ]
                });
            }
            
            // Send announcement
            let sent = 0;
            let failed = 0;
            
            const statusMsg = await message.channel.send({
                embeds: [new EmbedBuilder()
                    .setColor(config.colors.warning)
                    .setDescription(`⏳ Sending announcement... 0/${client.guilds.cache.size}`)
                ]
            });
            
            const announcementEmbed = new EmbedBuilder()
                .setColor(config.colors.primary)
                .setTitle('📢 Announcement')
                .setDescription(announcement)
                .setFooter({ text: `From ${client.user.username}`, iconURL: client.user.displayAvatarURL() })
                .setTimestamp();
            
            for (const guild of client.guilds.cache.values()) {
                try {
                    // Find a suitable channel
                    const channel = guild.channels.cache.find(c => 
                        c.type === 0 && 
                        c.permissionsFor(guild.members.me).has(['SendMessages', 'ViewChannel']) &&
                        (c.name.includes('general') || c.name.includes('chat') || c.name.includes('bot'))
                    ) || guild.channels.cache.find(c => 
                        c.type === 0 && 
                        c.permissionsFor(guild.members.me).has(['SendMessages', 'ViewChannel'])
                    );
                    
                    if (channel) {
                        await channel.send({ embeds: [announcementEmbed] });
                        sent++;
                    } else {
                        failed++;
                    }
                } catch {
                    failed++;
                }
                
                // Update status every 10 guilds
                if ((sent + failed) % 10 === 0) {
                    await statusMsg.edit({
                        embeds: [new EmbedBuilder()
                            .setColor(config.colors.warning)
                            .setDescription(`⏳ Sending announcement... ${sent + failed}/${client.guilds.cache.size}`)
                        ]
                    }).catch(() => {});
                }
            }
            
            await statusMsg.edit({
                embeds: [new EmbedBuilder()
                    .setColor(config.colors.success)
                    .setDescription(
                        `${config.emojis.success} Announcement sent!\n\n` +
                        `✅ Sent: ${sent}\n` +
                        `❌ Failed: ${failed}`
                    )
                ]
            });
            
        } catch {
            confirmMsg.edit({
                embeds: [new EmbedBuilder()
                    .setColor(config.colors.error)
                    .setDescription('Confirmation timed out.')
                ]
            });
        }
    }
};
