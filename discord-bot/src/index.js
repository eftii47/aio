require('dotenv').config();
const { Client, GatewayIntentBits, Partials, Collection, ActivityType } = require('discord.js');
const { Manager } = require('erela.js');
const mongoose = require('mongoose');
const chalk = require('chalk');
const config = require('./config/config');
const path = require('path');

// Create Discord Client
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildModeration,
        GatewayIntentBits.GuildEmojisAndStickers,
        GatewayIntentBits.GuildIntegrations,
        GatewayIntentBits.GuildWebhooks,
        GatewayIntentBits.GuildInvites,
        GatewayIntentBits.GuildVoiceStates,
        GatewayIntentBits.GuildPresences,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.GuildMessageReactions,
        GatewayIntentBits.GuildMessageTyping,
        GatewayIntentBits.DirectMessages,
        GatewayIntentBits.DirectMessageReactions,
        GatewayIntentBits.DirectMessageTyping,
        GatewayIntentBits.MessageContent
    ],
    partials: [
        Partials.Message,
        Partials.Channel,
        Partials.Reaction,
        Partials.User,
        Partials.GuildMember,
        Partials.ThreadMember
    ],
    allowedMentions: { parse: ['users', 'roles'], repliedUser: true }
});

// Collections
client.commands = new Collection();
client.slashCommands = new Collection();
client.aliases = new Collection();
client.cooldowns = new Collection();
client.snipes = new Collection();
client.editSnipes = new Collection();
client.afk = new Collection();
client.giveaways = new Collection();
client.invites = new Collection();

// Configuration
client.config = config;
client.prefix = config.prefix;
client.owners = config.ownerIds;

// Music Manager (Lavalink)
client.manager = new Manager({
    nodes: config.lavalink.nodes,
    send: (id, payload) => {
        const guild = client.guilds.cache.get(id);
        if (guild) guild.shard.send(payload);
    },
    autoPlay: true
});

// Music Manager Events
client.manager.on('nodeConnect', (node) => {
    console.log(chalk.green(`[LAVALINK] Node ${node.options.identifier} connected`));
});

client.manager.on('nodeError', (node, error) => {
    console.log(chalk.red(`[LAVALINK] Node ${node.options.identifier} had an error: ${error.message}`));
});

client.manager.on('trackStart', (player, track) => {
    const channel = client.channels.cache.get(player.textChannel);
    if (channel) {
        const embed = {
            color: parseInt(config.colors.primary.replace('#', ''), 16),
            title: '🎵 Now Playing',
            description: `**[${track.title}](${track.uri})**`,
            fields: [
                { name: 'Duration', value: formatDuration(track.duration), inline: true },
                { name: 'Author', value: track.author, inline: true },
                { name: 'Requested by', value: track.requester ? `<@${track.requester.id}>` : 'Unknown', inline: true }
            ],
            thumbnail: { url: track.thumbnail || '' },
            timestamp: new Date()
        };
        channel.send({ embeds: [embed] });
    }
});

client.manager.on('queueEnd', (player) => {
    const channel = client.channels.cache.get(player.textChannel);
    if (channel) {
        channel.send({ 
            embeds: [{
                color: parseInt(config.colors.warning.replace('#', ''), 16),
                description: '📭 Queue has ended. Add more songs to keep the party going!'
            }]
        });
    }
    player.destroy();
});

// Format Duration Helper
function formatDuration(ms) {
    const seconds = Math.floor((ms / 1000) % 60);
    const minutes = Math.floor((ms / (1000 * 60)) % 60);
    const hours = Math.floor(ms / (1000 * 60 * 60));
    
    if (hours > 0) {
        return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

// Load Handlers
const loadHandlers = async () => {
    const handlers = ['commandHandler', 'eventHandler', 'antiCrash'];
    
    for (const handler of handlers) {
        try {
            require(`./handlers/${handler}`)(client);
            console.log(chalk.cyan(`[HANDLER] ${handler} loaded`));
        } catch (error) {
            console.error(chalk.red(`[HANDLER] Failed to load ${handler}:`), error);
        }
    }
};

// Connect to MongoDB
const connectDatabase = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI, {
            useNewUrlParser: true,
            useUnifiedTopology: true
        });
        console.log(chalk.green('[DATABASE] Connected to MongoDB'));
    } catch (error) {
        console.error(chalk.red('[DATABASE] MongoDB connection error:'), error);
        process.exit(1);
    }
};

// Initialize Bot
const init = async () => {
    console.log(chalk.blue('═'.repeat(50)));
    console.log(chalk.blue.bold('       AIO Discord Bot - Starting Up'));
    console.log(chalk.blue('═'.repeat(50)));
    
    await connectDatabase();
    await loadHandlers();
    
    // Login to Discord
    await client.login(process.env.BOT_TOKEN);
};

// Client Ready Event
client.once('ready', async () => {
    console.log(chalk.green('═'.repeat(50)));
    console.log(chalk.green.bold(`[BOT] ${client.user.tag} is now online!`));
    console.log(chalk.green(`[BOT] Serving ${client.guilds.cache.size} servers`));
    console.log(chalk.green(`[BOT] Watching ${client.users.cache.size} users`));
    console.log(chalk.green('═'.repeat(50)));
    
    // Initialize Lavalink Manager
    client.manager.init(client.user.id);
    
    // Load Slash Commands (needs to be done after ready)
    try {
        const slashCommandHandler = require('./handlers/slashCommandHandler');
        await slashCommandHandler(client);
    } catch (error) {
        console.error(chalk.red('[SLASH] Failed to load slash commands:'), error);
    }
    
    // Set Bot Status
    const statusType = process.env.BOT_STATUS || 'online';
    const activityType = config.activityTypes[process.env.BOT_ACTIVITY_TYPE] || ActivityType.Watching;
    const activityText = process.env.BOT_ACTIVITY || `${config.prefix}help | ${client.guilds.cache.size} servers`;
    
    client.user.setPresence({
        activities: [{ name: activityText, type: activityType }],
        status: statusType
    });
    
    // Start Dashboard if enabled
    if (process.env.DASHBOARD_ENABLED !== 'false') {
        const Dashboard = require('./dashboard');
        const dashboard = new Dashboard(client);
        dashboard.start();
    }
});

// Raw event for Lavalink
client.on('raw', (d) => client.manager.updateVoiceState(d));

// Export client for use in other files
module.exports = client;

// Start the bot
init().catch(console.error);
