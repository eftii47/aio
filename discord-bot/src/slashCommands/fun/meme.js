const { SlashCommandBuilder, EmbedBuilder, AttachmentBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('meme')
        .setDescription('Get a random meme from Reddit'),
    
    async execute(interaction, client) {
        await interaction.deferReply();
        
        const subreddits = ['memes', 'dankmemes', 'me_irl', 'wholesomememes', 'ProgrammerHumor'];
        const subreddit = subreddits[Math.floor(Math.random() * subreddits.length)];
        
        try {
            const response = await fetch(`https://www.reddit.com/r/${subreddit}/hot.json?limit=100`);
            const data = await response.json();
            
            // Filter for image posts
            const posts = data.data.children.filter(post => 
                post.data.post_hint === 'image' &&
                !post.data.over_18 &&
                !post.data.stickied
            );
            
            if (posts.length === 0) {
                return interaction.editReply('❌ Couldn\'t find any memes. Try again!');
            }
            
            const post = posts[Math.floor(Math.random() * posts.length)].data;
            
            const embed = new EmbedBuilder()
                .setColor('#FF4500')
                .setTitle(post.title.substring(0, 256))
                .setURL(`https://reddit.com${post.permalink}`)
                .setImage(post.url)
                .setFooter({ 
                    text: `👍 ${post.ups} | 💬 ${post.num_comments} | r/${post.subreddit}`,
                    iconURL: 'https://www.redditstatic.com/desktop2x/img/favicon/android-icon-192x192.png'
                })
                .setTimestamp();
            
            await interaction.editReply({ embeds: [embed] });
            
        } catch (error) {
            console.error('Meme fetch error:', error);
            await interaction.editReply('❌ Failed to fetch meme. Try again later!');
        }
    }
};
