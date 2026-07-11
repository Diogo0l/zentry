const { EmbedBuilder, SlashCommandBuilder } = require('discord.js');

const E = require('../sistemas/emojis');



async function executarComando({ usuario, reply }) {
    const embed = new EmbedBuilder()
        .setColor('#5865F2')
        .setAuthor({
            name: `Avatar de ${usuario.username}`,
            iconURL: usuario.displayAvatarURL({ dynamic: true })
        })
        .setImage(usuario.displayAvatarURL({ dynamic: true, size: 4096 }))
        .setDescription(
`
🔹 [Baixar](${usuario.displayAvatarURL({ extension: 'png', size: 4096 })})
`
        )
        .setFooter({ text: `ID: ${usuario.id}` })
        .setTimestamp();

    return reply({ embeds: [embed] });
}

module.exports = {
    nome: 'avatar',

    data: new SlashCommandBuilder()
        .setName('avatar')
        .setDescription('Mostra o avatar de um usuário.')
        .addUserOption(option =>
            option.setName('usuario').setDescription('Usuário para ver o avatar').setRequired(false)
        ),

    async executarPrefixo(mensagem) {
        const usuario = mensagem.mentions.users.first() || mensagem.author;
        return executarComando({ usuario, reply: payload => mensagem.reply(payload) });
    },

    async executarSlash(interacao) {
        const usuario = interacao.options.getUser('usuario') || interacao.user;
        return executarComando({ usuario, reply: payload => interacao.reply(payload) });
    }
};
