const express = require('express');
const session = require('express-session');
const passport = require('passport');
const DiscordStrategy = require('passport-discord').Strategy;
const MongoStore = require('connect-mongo');
const path = require('path');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

class Dashboard {
    constructor(client) {
        this.client = client;
        this.app = express();
        this.port = process.env.DASHBOARD_PORT || 3000;
    }
    
    async start() {
        // Security middleware
        this.app.use(helmet({
            contentSecurityPolicy: false,
            crossOriginEmbedderPolicy: false
        }));
        
        // Rate limiting
        const limiter = rateLimit({
            windowMs: 15 * 60 * 1000,
            max: 100
        });
        this.app.use(limiter);
        
        // Body parser
        this.app.use(express.json());
        this.app.use(express.urlencoded({ extended: true }));
        
        // Static files
        this.app.use('/static', express.static(path.join(__dirname, 'public')));
        
        // View engine
        this.app.set('view engine', 'ejs');
        this.app.set('views', path.join(__dirname, 'views'));
        
        // Session
        this.app.use(session({
            secret: process.env.SESSION_SECRET || 'your-secret-key',
            resave: false,
            saveUninitialized: false,
            store: MongoStore.create({
                mongoUrl: process.env.MONGODB_URI,
                ttl: 7 * 24 * 60 * 60
            }),
            cookie: {
                maxAge: 7 * 24 * 60 * 60 * 1000,
                secure: process.env.NODE_ENV === 'production'
            }
        }));
        
        // Passport
        this.app.use(passport.initialize());
        this.app.use(passport.session());
        
        this.setupPassport();
        this.setupRoutes();
        
        this.app.listen(this.port, () => {
            console.log(`[Dashboard] Running on port ${this.port}`);
        });
    }
    
    setupPassport() {
        passport.serializeUser((user, done) => done(null, user));
        passport.deserializeUser((obj, done) => done(null, obj));
        
        passport.use(new DiscordStrategy({
            clientID: process.env.CLIENT_ID,
            clientSecret: process.env.CLIENT_SECRET,
            callbackURL: process.env.CALLBACK_URL || `http://localhost:${this.port}/callback`,
            scope: ['identify', 'guilds']
        }, (accessToken, refreshToken, profile, done) => {
            process.nextTick(() => done(null, profile));
        }));
    }
    
    setupRoutes() {
        // Make client available to routes
        this.app.use((req, res, next) => {
            req.client = this.client;
            res.locals.user = req.user;
            res.locals.path = req.path;
            next();
        });
        
        // Import routes
        const mainRoutes = require('./routes/main');
        const apiRoutes = require('./routes/api');
        const guildRoutes = require('./routes/guild');
        
        this.app.use('/', mainRoutes);
        this.app.use('/api', apiRoutes);
        this.app.use('/dashboard', guildRoutes);
        
        // Auth routes
        this.app.get('/login', passport.authenticate('discord'));
        
        this.app.get('/callback', 
            passport.authenticate('discord', { failureRedirect: '/' }),
            (req, res) => res.redirect('/dashboard')
        );
        
        this.app.get('/logout', (req, res) => {
            req.logout(() => {
                res.redirect('/');
            });
        });
        
        // 404
        this.app.use((req, res) => {
            res.status(404).render('error', {
                title: '404',
                message: 'Page not found',
                client: this.client
            });
        });
        
        // Error handler
        this.app.use((err, req, res, next) => {
            console.error(err);
            res.status(500).render('error', {
                title: 'Error',
                message: 'Something went wrong!',
                client: this.client
            });
        });
    }
}

module.exports = Dashboard;
