module.exports = {
    // Bot Configuration
    prefix: process.env.PREFIX || ',,',
    
    // Owner Configuration
    ownerIds: JSON.parse(process.env.OWNER_IDS || '[]'),
    noPrefixUsers: JSON.parse(process.env.NO_PREFIX_USERS || '[]'),
    
    // Embed Colors
    colors: {
        primary: process.env.EMBED_COLOR || '#5865F2',
        success: process.env.SUCCESS_COLOR || '#57F287',
        error: process.env.ERROR_COLOR || '#ED4245',
        warning: process.env.WARNING_COLOR || '#FEE75C',
        info: '#3498DB',
        premium: '#FFD700'
    },
    
    // Bot Status Options
    statusOptions: ['online', 'idle', 'dnd', 'invisible'],
    
    // Activity Types
    activityTypes: {
        PLAYING: 0,
        STREAMING: 1,
        LISTENING: 2,
        WATCHING: 3,
        CUSTOM: 4,
        COMPETING: 5
    },
    
    // Lavalink Configuration
    lavalink: {
        nodes: [
            {
                host: process.env.LAVALINK_HOST || 'localhost',
                port: parseInt(process.env.LAVALINK_PORT) || 2333,
                password: process.env.LAVALINK_PASSWORD || 'youshallnotpass',
                secure: process.env.LAVALINK_SECURE === 'true'
            }
        ]
    },
    
    // Dashboard Configuration
    dashboard: {
        port: parseInt(process.env.DASHBOARD_PORT) || 3000,
        url: process.env.DASHBOARD_URL || 'http://localhost:3000',
        secret: process.env.DASHBOARD_SECRET || 'super-secret-key',
        callbackUrl: process.env.CALLBACK_URL || 'http://localhost:3000/auth/callback'
    },
    
    // Cooldowns (in seconds)
    cooldowns: {
        default: 3,
        moderation: 5,
        music: 2,
        fun: 5,
        utility: 3
    },
    
    // Auto-Mod Settings
    automod: {
        maxMentions: 5,
        maxEmojis: 10,
        maxCaps: 70, // percentage
        maxLinks: 3,
        spamThreshold: 5,
        spamInterval: 5000 // ms
    },
    
    // Premium Features
    premium: {
        maxReactionRoles: 50,
        maxAutoResponders: 100,
        maxCustomCommands: 50,
        maxPlaylists: 20,
        maxPlaylistSongs: 500
    },
    
    // Free Tier Limits
    free: {
        maxReactionRoles: 10,
        maxAutoResponders: 20,
        maxCustomCommands: 10,
        maxPlaylists: 5,
        maxPlaylistSongs: 100
    },
    
    // Permission Levels
    permLevels: {
        USER: 0,
        MODERATOR: 1,
        ADMINISTRATOR: 2,
        SERVER_OWNER: 3,
        BOT_OWNER: 4
    },
    
    // Emojis
    emojis: {
        success: '✅',
        error: '❌',
        warning: '⚠️',
        info: 'ℹ️',
        loading: '⏳',
        music: '🎵',
        premium: '👑',
        moderator: '🛡️',
        settings: '⚙️',
        logs: '📝',
        welcome: '👋',
        ticket: '🎫',
        giveaway: '🎉',
        fun: '🎮',
        utility: '🔧'
    },
    
    // Log Types
    logTypes: [
        'messageDelete',
        'messageUpdate',
        'messageDeleteBulk',
        'memberJoin',
        'memberLeave',
        'memberUpdate',
        'memberBan',
        'memberUnban',
        'roleCreate',
        'roleDelete',
        'roleUpdate',
        'channelCreate',
        'channelDelete',
        'channelUpdate',
        'voiceStateUpdate',
        'inviteCreate',
        'inviteDelete',
        'emojiCreate',
        'emojiDelete',
        'emojiUpdate',
        'stickerCreate',
        'stickerDelete',
        'stickerUpdate',
        'guildUpdate',
        'threadCreate',
        'threadDelete',
        'threadUpdate'
    ]
};
