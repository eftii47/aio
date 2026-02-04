const mongoose = require('mongoose');

const playlistSchema = new mongoose.Schema({
    odId: { type: String, required: true },
    name: { type: String, required: true },
    description: { type: String, default: null },
    isPublic: { type: Boolean, default: false },
    songs: [{
        title: { type: String, required: true },
        author: { type: String },
        uri: { type: String, required: true },
        duration: { type: Number },
        thumbnail: { type: String },
        addedAt: { type: Date, default: Date.now }
    }],
    createdAt: { type: Date, default: Date.now }
});

playlistSchema.index({ odId: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('Playlist', playlistSchema);
