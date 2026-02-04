const { EmbedBuilder } = require('discord.js');
const config = require('../../config/config');
const { exec } = require('child_process');
const util = require('util');
const execPromise = util.promisify(exec);

module.exports = {
    name: 'exec',
    description: 'Execute shell commands',
    aliases: ['shell', 'terminal', 'sh', 'bash'],
    category: 'owner',
    usage: '<command>',
    ownerOnly: true,
    cooldown: 0,
    
    async execute(client, message, args, guildSettings) {
        // Double check owner
        const ownerIds = process.env.OWNER_IDS?.split(',') || [];
        if (!ownerIds.includes(message.author.id)) {
            return message.reply('❌ This command is owner only!');
        }
        
        const command = args.join(' ');
        
        if (!command) {
            return message.reply('❌ Please provide a command to execute!');
        }
        
        const statusMsg = await message.reply({
            embeds: [new EmbedBuilder()
                .setColor(config.colors.warning)
                .setDescription('⏳ Executing...')
            ]
        });
        
        try {
            const { stdout, stderr } = await execPromise(command, { timeout: 60000 });
            
            let output = stdout || stderr || 'No output';
            
            // Truncate if too long
            if (output.length > 1900) {
                output = output.substring(0, 1900) + '\n... (truncated)';
            }
            
            const embed = new EmbedBuilder()
                .setColor(stdout ? config.colors.success : config.colors.warning)
                .addFields(
                    { name: '📥 Command', value: `\`\`\`bash\n${command}\n\`\`\`` },
                    { name: '📤 Output', value: `\`\`\`\n${output}\n\`\`\`` }
                )
                .setTimestamp();
            
            statusMsg.edit({ embeds: [embed] });
            
        } catch (error) {
            let errorOutput = error.stderr || error.message || 'Unknown error';
            
            if (errorOutput.length > 1900) {
                errorOutput = errorOutput.substring(0, 1900) + '\n... (truncated)';
            }
            
            const embed = new EmbedBuilder()
                .setColor(config.colors.error)
                .addFields(
                    { name: '📥 Command', value: `\`\`\`bash\n${command}\n\`\`\`` },
                    { name: '❌ Error', value: `\`\`\`\n${errorOutput}\n\`\`\`` }
                )
                .setTimestamp();
            
            statusMsg.edit({ embeds: [embed] });
        }
    }
};
