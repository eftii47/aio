const express = require('express');
const router = express.Router();

// Home page
router.get('/', (req, res) => {
    res.render('index', {
        title: 'Home',
        client: req.client,
        user: req.user
    });
});

// Features page
router.get('/features', (req, res) => {
    res.render('features', {
        title: 'Features',
        client: req.client,
        user: req.user
    });
});

// Commands page
router.get('/commands', (req, res) => {
    const commands = [...req.client.commands.values()];
    const categories = {};
    
    commands.forEach(cmd => {
        const cat = cmd.category || 'misc';
        if (!categories[cat]) categories[cat] = [];
        categories[cat].push({
            name: cmd.name,
            description: cmd.description,
            usage: cmd.usage,
            aliases: cmd.aliases || []
        });
    });
    
    res.render('commands', {
        title: 'Commands',
        client: req.client,
        user: req.user,
        categories
    });
});

// Premium page
router.get('/premium', (req, res) => {
    res.render('premium', {
        title: 'Premium',
        client: req.client,
        user: req.user
    });
});

// Support page
router.get('/support', (req, res) => {
    res.redirect(process.env.SUPPORT_SERVER || 'https://discord.gg/');
});

// Invite page
router.get('/invite', (req, res) => {
    const clientId = process.env.CLIENT_ID;
    const permissions = '8'; // Administrator
    const inviteUrl = `https://discord.com/api/oauth2/authorize?client_id=${clientId}&permissions=${permissions}&scope=bot%20applications.commands`;
    res.redirect(inviteUrl);
});

// Terms of Service
router.get('/tos', (req, res) => {
    res.render('tos', {
        title: 'Terms of Service',
        client: req.client,
        user: req.user
    });
});

// Privacy Policy
router.get('/privacy', (req, res) => {
    res.render('privacy', {
        title: 'Privacy Policy',
        client: req.client,
        user: req.user
    });
});

module.exports = router;
