const express = require('express');
const router = express.Router();
const Guild = require('../../models/Guild');
const AutoResponder = require('../../models/AutoResponder');
const AutoReact = require('../../models/AutoReact');
const ReactionRole = require('../../models/ReactionRole');

// Middleware to check authentication
const checkAuth = (req, res, next) => {
    if (req.isAuthenticated()) return next();
    res.status(401).json({ error: 'Unauthorized' });
};

// Middleware to check guild permissions
const checkGuildPerms = (req, res, next) => {
    const guildId = req.params.guildId;
    const userGuilds = req.user.guilds;
    const userGuild = userGuilds.find(g => g.id === guildId);
    
    if (!userGuild || !(userGuild.permissions & 0x20)) {
        return res.status(403).json({ error: 'No permission' });
    }
    
    next();
};

// Get bot stats
router.get('/stats', (req, res) => {
    res.json({
        guilds: req.client.guilds.cache.size,
        users: req.client.users.cache.size,
        channels: req.client.channels.cache.size,
        commands: req.client.commands.size,
        uptime: req.client.uptime,
        ping: req.client.ws.ping
    });
});

// Get user info
router.get('/user', checkAuth, (req, res) => {
    res.json({
        id: req.user.id,
        username: req.user.username,
        discriminator: req.user.discriminator,
        avatar: req.user.avatar,
        guilds: req.user.guilds.filter(g => (g.permissions & 0x20) === 0x20)
    });
});

// Guild settings API
router.get('/guilds/:guildId/settings', checkAuth, checkGuildPerms, async (req, res) => {
    try {
        const settings = await Guild.findOne({ guildId: req.params.guildId });
        res.json(settings || {});
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Update guild settings
router.post('/guilds/:guildId/settings', checkAuth, checkGuildPerms, async (req, res) => {
    try {
        const settings = await Guild.findOneAndUpdate(
            { guildId: req.params.guildId },
            req.body,
            { upsert: true, new: true }
        );
        res.json({ success: true, settings });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Update prefix
router.post('/guilds/:guildId/prefix', checkAuth, checkGuildPerms, async (req, res) => {
    try {
        const { prefix } = req.body;
        if (!prefix || prefix.length > 5) {
            return res.status(400).json({ error: 'Invalid prefix' });
        }
        
        await Guild.findOneAndUpdate(
            { guildId: req.params.guildId },
            { prefix },
            { upsert: true }
        );
        
        res.json({ success: true, prefix });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Update welcome settings
router.post('/guilds/:guildId/welcome', checkAuth, checkGuildPerms, async (req, res) => {
    try {
        const { enabled, channelId, message, embed, embedColor, embedTitle, dm } = req.body;
        
        await Guild.findOneAndUpdate(
            { guildId: req.params.guildId },
            { 
                'welcome.enabled': enabled,
                'welcome.channelId': channelId,
                'welcome.message': message,
                'welcome.embed': embed,
                'welcome.embedColor': embedColor,
                'welcome.embedTitle': embedTitle,
                'welcome.dm': dm
            },
            { upsert: true }
        );
        
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Update leave settings
router.post('/guilds/:guildId/leave', checkAuth, checkGuildPerms, async (req, res) => {
    try {
        const { enabled, channelId, message, embed, embedColor } = req.body;
        
        await Guild.findOneAndUpdate(
            { guildId: req.params.guildId },
            { 
                'leave.enabled': enabled,
                'leave.channelId': channelId,
                'leave.message': message,
                'leave.embed': embed,
                'leave.embedColor': embedColor
            },
            { upsert: true }
        );
        
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Update logging settings
router.post('/guilds/:guildId/logging', checkAuth, checkGuildPerms, async (req, res) => {
    try {
        const update = {};
        
        for (const [key, value] of Object.entries(req.body)) {
            update[`logging.${key}`] = value;
        }
        
        await Guild.findOneAndUpdate(
            { guildId: req.params.guildId },
            update,
            { upsert: true }
        );
        
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Update automod settings
router.post('/guilds/:guildId/automod', checkAuth, checkGuildPerms, async (req, res) => {
    try {
        const update = {};
        
        for (const [key, value] of Object.entries(req.body)) {
            update[`automod.${key}`] = value;
        }
        
        await Guild.findOneAndUpdate(
            { guildId: req.params.guildId },
            update,
            { upsert: true }
        );
        
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Auto-responder CRUD
router.get('/guilds/:guildId/autoresponders', checkAuth, checkGuildPerms, async (req, res) => {
    try {
        const autoResponders = await AutoResponder.find({ guildId: req.params.guildId });
        res.json(autoResponders);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.post('/guilds/:guildId/autoresponders', checkAuth, checkGuildPerms, async (req, res) => {
    try {
        const { trigger, response, matchType, ignoreCase } = req.body;
        
        const autoResponder = await AutoResponder.create({
            guildId: req.params.guildId,
            trigger,
            response,
            matchType: matchType || 'contains',
            ignoreCase: ignoreCase !== false,
            createdBy: req.user.id
        });
        
        res.json({ success: true, autoResponder });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.delete('/guilds/:guildId/autoresponders/:id', checkAuth, checkGuildPerms, async (req, res) => {
    try {
        await AutoResponder.findByIdAndDelete(req.params.id);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Ticket settings
router.post('/guilds/:guildId/tickets', checkAuth, checkGuildPerms, async (req, res) => {
    try {
        const update = {};
        
        for (const [key, value] of Object.entries(req.body)) {
            update[`tickets.${key}`] = value;
        }
        
        await Guild.findOneAndUpdate(
            { guildId: req.params.guildId },
            update,
            { upsert: true }
        );
        
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Autorole settings
router.post('/guilds/:guildId/autorole', checkAuth, checkGuildPerms, async (req, res) => {
    try {
        const { enabled, roles } = req.body;
        
        await Guild.findOneAndUpdate(
            { guildId: req.params.guildId },
            { 
                'autorole.enabled': enabled,
                'autorole.roles': roles
            },
            { upsert: true }
        );
        
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get guild channels
router.get('/guilds/:guildId/channels', checkAuth, checkGuildPerms, (req, res) => {
    const guild = req.client.guilds.cache.get(req.params.guildId);
    if (!guild) return res.status(404).json({ error: 'Guild not found' });
    
    const channels = guild.channels.cache
        .filter(c => [0, 2, 4].includes(c.type))
        .map(c => ({
            id: c.id,
            name: c.name,
            type: c.type,
            parent: c.parentId
        }));
    
    res.json(channels);
});

// Get guild roles
router.get('/guilds/:guildId/roles', checkAuth, checkGuildPerms, (req, res) => {
    const guild = req.client.guilds.cache.get(req.params.guildId);
    if (!guild) return res.status(404).json({ error: 'Guild not found' });
    
    const roles = guild.roles.cache
        .filter(r => r.id !== guild.id && !r.managed)
        .sort((a, b) => b.position - a.position)
        .map(r => ({
            id: r.id,
            name: r.name,
            color: r.hexColor,
            position: r.position
        }));
    
    res.json(roles);
});

module.exports = router;
