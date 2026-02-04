const express = require('express');
const router = express.Router();
const Guild = require('../../models/Guild');
const AutoResponder = require('../../models/AutoResponder');
const AutoReact = require('../../models/AutoReact');
const ReactionRole = require('../../models/ReactionRole');

// Middleware to check authentication
const checkAuth = (req, res, next) => {
    if (req.isAuthenticated()) return next();
    res.redirect('/login');
};

// Middleware to check guild permissions
const checkGuildPerms = async (req, res, next) => {
    const guildId = req.params.guildId;
    const guild = req.client.guilds.cache.get(guildId);
    
    if (!guild) {
        return res.redirect('/dashboard?error=bot_not_in_guild');
    }
    
    // Check if user has manage guild permission
    const userGuilds = req.user.guilds;
    const userGuild = userGuilds.find(g => g.id === guildId);
    
    if (!userGuild || !(userGuild.permissions & 0x20)) {
        return res.redirect('/dashboard?error=no_permission');
    }
    
    req.guild = guild;
    next();
};

// Dashboard home - server list
router.get('/', checkAuth, (req, res) => {
    const userGuilds = req.user.guilds
        .filter(g => (g.permissions & 0x20) === 0x20) // MANAGE_GUILD
        .map(g => ({
            ...g,
            iconURL: g.icon 
                ? `https://cdn.discordapp.com/icons/${g.id}/${g.icon}.png`
                : 'https://cdn.discordapp.com/embed/avatars/0.png',
            botIn: req.client.guilds.cache.has(g.id)
        }));
    
    res.render('dashboard/index', {
        title: 'Dashboard',
        client: req.client,
        user: req.user,
        guilds: userGuilds
    });
});

// Guild dashboard
router.get('/:guildId', checkAuth, checkGuildPerms, async (req, res) => {
    const guildSettings = await Guild.findOne({ guildId: req.params.guildId }) || {};
    const guildData = formatGuildData(req.guild);
    
    res.render('dashboard/guild', {
        title: `${req.guild.name} - Dashboard`,
        client: req.client,
        user: req.user,
        guild: guildData,
        settings: guildSettings
    });
});

// General settings
router.get('/:guildId/general', checkAuth, checkGuildPerms, async (req, res) => {
    const guildSettings = await Guild.findOne({ guildId: req.params.guildId }) || {};
    const guildData = formatGuildData(req.guild);
    
    res.render('dashboard/general', {
        title: `${req.guild.name} - General Settings`,
        client: req.client,
        user: req.user,
        guild: guildData,
        settings: guildSettings
    });
});

// Moderation settings
router.get('/:guildId/moderation', checkAuth, checkGuildPerms, async (req, res) => {
    const guildSettings = await Guild.findOne({ guildId: req.params.guildId }) || {};
    const guildData = formatGuildData(req.guild);
    
    res.render('dashboard/moderation', {
        title: `${req.guild.name} - Moderation`,
        client: req.client,
        user: req.user,
        guild: guildData,
        settings: guildSettings
    });
});

// Welcome settings
router.get('/:guildId/welcome', checkAuth, checkGuildPerms, async (req, res) => {
    const guildSettings = await Guild.findOne({ guildId: req.params.guildId }) || {};
    const guildData = formatGuildData(req.guild);
    
    res.render('dashboard/welcome', {
        title: `${req.guild.name} - Welcome`,
        client: req.client,
        user: req.user,
        guild: guildData,
        settings: guildSettings
    });
});

// Logging settings
router.get('/:guildId/logging', checkAuth, checkGuildPerms, async (req, res) => {
    const guildSettings = await Guild.findOne({ guildId: req.params.guildId }) || {};
    const guildData = formatGuildData(req.guild);
    
    res.render('dashboard/logging', {
        title: `${req.guild.name} - Logging`,
        client: req.client,
        user: req.user,
        guild: guildData,
        settings: guildSettings
    });
});

// Auto-mod settings
router.get('/:guildId/automod', checkAuth, checkGuildPerms, async (req, res) => {
    const guildSettings = await Guild.findOne({ guildId: req.params.guildId }) || {};
    const guildData = formatGuildData(req.guild);
    
    res.render('dashboard/automod', {
        title: `${req.guild.name} - Auto-Mod`,
        client: req.client,
        user: req.user,
        guild: guildData,
        settings: guildSettings
    });
});

// Auto-responder settings
router.get('/:guildId/autoresponder', checkAuth, checkGuildPerms, async (req, res) => {
    const guildSettings = await Guild.findOne({ guildId: req.params.guildId }) || {};
    const autoResponders = await AutoResponder.find({ guildId: req.params.guildId });
    const guildData = formatGuildData(req.guild);
    
    res.render('dashboard/autoresponder', {
        title: `${req.guild.name} - Auto-Responder`,
        client: req.client,
        user: req.user,
        guild: guildData,
        settings: guildSettings,
        autoResponders,
        channels: guildData.channels,
        roles: guildData.roles
    });
});

// Auto-react settings
router.get('/:guildId/autoreact', checkAuth, checkGuildPerms, async (req, res) => {
    const guildSettings = await Guild.findOne({ guildId: req.params.guildId }) || {};
    const autoReacts = await AutoReact.find({ guildId: req.params.guildId });
    const guildData = formatGuildData(req.guild);
    
    res.render('dashboard/autoreact', {
        title: `${req.guild.name} - Auto-React`,
        client: req.client,
        user: req.user,
        guild: guildData,
        settings: guildSettings,
        autoReacts,
        channels: guildData.channels,
        roles: guildData.roles
    });
});

// Reaction roles
router.get('/:guildId/reactionroles', checkAuth, checkGuildPerms, async (req, res) => {
    const reactionRoles = await ReactionRole.find({ guildId: req.params.guildId });
    const guildData = formatGuildData(req.guild);
    
    res.render('dashboard/reactionroles', {
        title: `${req.guild.name} - Reaction Roles`,
        client: req.client,
        user: req.user,
        guild: guildData,
        reactionRoles
    });
});

// Tickets
router.get('/:guildId/tickets', checkAuth, checkGuildPerms, async (req, res) => {
    const guildSettings = await Guild.findOne({ guildId: req.params.guildId }) || {};
    const guildData = formatGuildData(req.guild);
    
    res.render('dashboard/tickets', {
        title: `${req.guild.name} - Tickets`,
        client: req.client,
        user: req.user,
        guild: guildData,
        settings: guildSettings
    });
});

// Music settings
router.get('/:guildId/music', checkAuth, checkGuildPerms, async (req, res) => {
    const guildSettings = await Guild.findOne({ guildId: req.params.guildId }) || {};
    
    // Format guild data for template
    const guildData = formatGuildData(req.guild);
    
    res.render('dashboard/music', {
        title: `${req.guild.name} - Music`,
        client: req.client,
        user: req.user,
        guild: guildData,
        settings: guildSettings
    });
});

// Roles settings
router.get('/:guildId/roles', checkAuth, checkGuildPerms, async (req, res) => {
    const guildSettings = await Guild.findOne({ guildId: req.params.guildId }) || {};
    const guildData = formatGuildData(req.guild);
    
    res.render('dashboard/roles', {
        title: `${req.guild.name} - Roles`,
        client: req.client,
        user: req.user,
        guild: guildData,
        settings: guildSettings
    });
});

// Helper function to format guild data for templates
function formatGuildData(guild) {
    return {
        id: guild.id,
        name: guild.name,
        icon: guild.icon,
        iconURL: guild.iconURL({ dynamic: true, size: 128 }),
        memberCount: guild.memberCount,
        channels: guild.channels.cache.map(c => ({
            id: c.id,
            name: c.name,
            type: c.type
        })),
        roles: guild.roles.cache
            .filter(r => r.id !== guild.id)
            .sort((a, b) => b.position - a.position)
            .map(r => ({
                id: r.id,
                name: r.name,
                color: r.color,
                position: r.position,
                managed: r.managed
            }))
    };
}

module.exports = router;
