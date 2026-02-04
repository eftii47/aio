const { EmbedBuilder } = require('discord.js');
const Guild = require('../models/Guild');
const Member = require('../models/Member');
const config = require('../config/config');

module.exports = {
    name: 'guildMemberAdd',
    async execute(client, member) {
        // Get guild settings
        let guildSettings = await Guild.findOne({ guildId: member.guild.id });
        if (!guildSettings) {
            guildSettings = await Guild.create({
                guildId: member.guild.id,
                guildName: member.guild.name
            });
        }
        
        // Handle Welcome Message
        if (guildSettings.welcome?.enabled && guildSettings.welcome?.channel) {
            const channel = member.guild.channels.cache.get(guildSettings.welcome.channel);
            if (channel) {
                await sendWelcomeMessage(member, channel, guildSettings.welcome);
            }
        }
        
        // Handle DM Welcome
        if (guildSettings.welcome?.dmEnabled) {
            const dmMessage = parseVariables(guildSettings.welcome.dmMessage || 'Welcome to {server}!', member);
            member.send(dmMessage).catch(() => {});
        }
        
        // Handle Auto Role
        if (guildSettings.autoRole?.enabled && guildSettings.autoRole?.roles?.length > 0) {
            const rolesToAdd = member.user.bot ? guildSettings.autoRole.botRoles : guildSettings.autoRole.roles;
            
            for (const roleId of rolesToAdd || []) {
                const role = member.guild.roles.cache.get(roleId);
                if (role && role.position < member.guild.members.me.roles.highest.position) {
                    try {
                        await member.roles.add(role);
                    } catch (error) {
                        console.error(`Failed to add role ${roleId}:`, error);
                    }
                }
            }
        }
        
        // Handle Sticky Roles
        if (guildSettings.stickyRoles?.enabled) {
            const memberData = await Member.findOne({ 
                odId: member.id, 
                guildId: member.guild.id 
            });
            
            if (memberData?.savedRoles?.length > 0) {
                for (const roleId of memberData.savedRoles) {
                    const role = member.guild.roles.cache.get(roleId);
                    if (role && role.position < member.guild.members.me.roles.highest.position) {
                        try {
                            await member.roles.add(role);
                        } catch (error) {
                            console.error(`Failed to restore sticky role ${roleId}:`, error);
                        }
                    }
                }
            }
        }
        
        // Handle Invite Tracking
        await trackInvites(client, member, guildSettings);
        
        // Log member join
        if (guildSettings.logging?.memberLog || guildSettings.logging?.joinLeaveLog) {
            const logChannel = member.guild.channels.cache.get(
                guildSettings.logging.joinLeaveLog || guildSettings.logging.memberLog
            );
            
            if (logChannel) {
                const accountAge = Math.floor((Date.now() - member.user.createdTimestamp) / (1000 * 60 * 60 * 24));
                const embed = new EmbedBuilder()
                    .setColor(config.colors.success)
                    .setTitle('Member Joined')
                    .setThumbnail(member.user.displayAvatarURL({ dynamic: true }))
                    .addFields(
                        { name: 'User', value: `${member.user.tag} (${member.id})`, inline: true },
                        { name: 'Account Age', value: `${accountAge} days`, inline: true },
                        { name: 'Member Count', value: `${member.guild.memberCount}`, inline: true }
                    )
                    .setFooter({ text: `ID: ${member.id}` })
                    .setTimestamp();
                
                if (accountAge < 7) {
                    embed.addFields({ 
                        name: '⚠️ Warning', 
                        value: 'New account (less than 7 days old)' 
                    });
                }
                
                logChannel.send({ embeds: [embed] });
            }
        }
        
        // Anti-Raid check
        if (guildSettings.security?.antiRaid) {
            await checkRaid(client, member, guildSettings);
        }
    }
};

async function sendWelcomeMessage(member, channel, welcomeSettings) {
    if (welcomeSettings.embedEnabled) {
        const embed = new EmbedBuilder()
            .setColor(welcomeSettings.embedColor || config.colors.primary)
            .setTitle(parseVariables(welcomeSettings.embedTitle || 'Welcome!', member))
            .setDescription(parseVariables(welcomeSettings.embedDescription || welcomeSettings.message, member));
        
        if (welcomeSettings.embedThumbnail) {
            embed.setThumbnail(member.user.displayAvatarURL({ dynamic: true, size: 512 }));
        }
        
        if (welcomeSettings.embedImage) {
            embed.setImage(welcomeSettings.embedImage);
        }
        
        if (welcomeSettings.embedFooter) {
            embed.setFooter({ text: parseVariables(welcomeSettings.embedFooter, member) });
        }
        
        embed.setTimestamp();
        
        channel.send({ 
            content: member.toString(),
            embeds: [embed] 
        });
    } else {
        channel.send(parseVariables(welcomeSettings.message, member));
    }
}

async function trackInvites(client, member, guildSettings) {
    try {
        const cachedInvites = client.invites.get(member.guild.id);
        const newInvites = await member.guild.invites.fetch();
        
        if (cachedInvites) {
            const usedInvite = newInvites.find(inv => {
                const cached = cachedInvites.get(inv.code);
                return cached && inv.uses > cached.uses;
            });
            
            if (usedInvite) {
                // Save who invited this member
                await Member.findOneAndUpdate(
                    { odId: member.id, guildId: member.guild.id },
                    { 
                        invitedBy: usedInvite.inviter?.id,
                        inviteCode: usedInvite.code 
                    },
                    { upsert: true }
                );
                
                // Update inviter's stats
                if (usedInvite.inviter) {
                    await Member.findOneAndUpdate(
                        { odId: usedInvite.inviter.id, guildId: member.guild.id },
                        { $inc: { 'invites.regular': 1 } },
                        { upsert: true }
                    );
                }
            }
        }
        
        // Update cache
        client.invites.set(member.guild.id, newInvites);
    } catch (error) {
        console.error('Error tracking invites:', error);
    }
}

async function checkRaid(client, member, guildSettings) {
    const key = `raid-${member.guild.id}`;
    const raidCache = client.raidCache || new Map();
    const joins = raidCache.get(key) || [];
    
    joins.push({ userId: member.id, time: Date.now() });
    
    // Filter joins in last 10 seconds
    const recentJoins = joins.filter(j => Date.now() - j.time < 10000);
    raidCache.set(key, recentJoins);
    client.raidCache = raidCache;
    
    if (recentJoins.length >= guildSettings.security.raidThreshold) {
        // Raid detected
        const logChannel = member.guild.channels.cache.get(guildSettings.logging?.modLog);
        
        if (logChannel) {
            logChannel.send({
                embeds: [new EmbedBuilder()
                    .setColor(config.colors.error)
                    .setTitle('🚨 Raid Detected!')
                    .setDescription(`${recentJoins.length} members joined in the last 10 seconds.`)
                    .addFields({ 
                        name: 'Action', 
                        value: guildSettings.security.raidAction 
                    })
                    .setTimestamp()
                ]
            });
        }
        
        // Take action on recent joiners
        for (const join of recentJoins) {
            const raidMember = member.guild.members.cache.get(join.userId);
            if (raidMember && raidMember.kickable) {
                switch (guildSettings.security.raidAction) {
                    case 'kick':
                        raidMember.kick('Raid protection').catch(() => {});
                        break;
                    case 'ban':
                        raidMember.ban({ reason: 'Raid protection' }).catch(() => {});
                        break;
                }
            }
        }
        
        // Clear the cache
        raidCache.set(key, []);
    }
}

function parseVariables(text, member) {
    return text
        .replace(/{user}/g, member.toString())
        .replace(/{username}/g, member.user.username)
        .replace(/{usertag}/g, member.user.tag)
        .replace(/{userid}/g, member.id)
        .replace(/{server}/g, member.guild.name)
        .replace(/{serverid}/g, member.guild.id)
        .replace(/{membercount}/g, member.guild.memberCount.toString())
        .replace(/{usercreated}/g, `<t:${Math.floor(member.user.createdTimestamp / 1000)}:R>`)
        .replace(/{useravatar}/g, member.user.displayAvatarURL({ dynamic: true }));
}
