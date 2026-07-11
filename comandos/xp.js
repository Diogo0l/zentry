const {
    SlashCommandBuilder,
    ContainerBuilder,
    TextDisplayBuilder,
    SeparatorBuilder,
    MessageFlags,
    SeparatorSpacingSize
} = require('discord.js');

const E = require('../sistemas/emojis');

const {
    obterUsuario,
    calcularNivel
} = require('../sistemas/economia');

const COR_PADRAO = 0x9B59B6;

function criarLinha() {
    return new SeparatorBuilder()
        .setSpacing(SeparatorSpacingSize.Small)
        .setDivider(true);
}

function criarBarraXp(info) {
    if (info.nivel >= 100) {
        return '▰▰▰▰▰▰▰▰▰▰';
    }

    const progresso = Math.floor((info.xpAtual / info.xpNecessario) * 10);
    return '▰'.repeat(progresso) + '▱'.repeat(10 - progresso);
}

async function executarComando({ guild, usuario, reply }) {
    const dados = obterUsuario(guild.id, usuario.id);
    const info = calcularNivel(dados.xp || 0);

    const barra = criarBarraXp(info);

    const xpTotal = (dados.xp || 0).toLocaleString('pt-BR');
    const xpAtual = (info.xpAtual || 0).toLocaleString('pt-BR');
    const xpNecessario = (info.xpNecessario || 0).toLocaleString('pt-BR');
    const xpRestante = (info.xpRestante || 0).toLocaleString('pt-BR');

    const container = new ContainerBuilder()
        .setAccentColor(COR_PADRAO)

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                `⭐ XP de ${usuario.username}`
            )
        )

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                `> Informações de nível e progresso do usuário ${usuario}.`
            )
        )

        .addSeparatorComponents(criarLinha())

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
`### ${E.user_icon || '👤'} Usuário

> **Perfil:** ${usuario}
> **ID:** \`${usuario.id}\``
            )
        )

        .addSeparatorComponents(criarLinha())

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
`### ${E.user_badge || '⭐'} Progresso

> **Nível:** \`${info.nivel}/100\`
> **XP Total:** \`${xpTotal}\`
> **XP Atual:** \`${xpAtual}/${xpNecessario}\`
> **Falta:** \`${xpRestante} XP\``
            )
        )

        .addSeparatorComponents(criarLinha())

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
`### ${E.icon_info || '📊'} Barra de XP

> \`${barra}\``
            )
        )

    return reply({
        components: [container],
        flags: MessageFlags.IsComponentsV2
    });
}

module.exports = {
    nome: 'xp',

    data: new SlashCommandBuilder()
        .setName('xp')
        .setDescription('Mostra o XP e nível de um usuário.')
        .addUserOption(option =>
            option
                .setName('usuario')
                .setDescription('Usuário que deseja consultar.')
                .setRequired(false)
        ),

    async executarPrefixo(mensagem) {
        const usuario = mensagem.mentions.users.first() || mensagem.author;

        return executarComando({
            guild: mensagem.guild,
            usuario,
            reply: payload => mensagem.reply(payload)
        });
    },

    async executarSlash(interacao) {
        const usuario = interacao.options.getUser('usuario') || interacao.user;

        return executarComando({
            guild: interacao.guild,
            usuario,
            reply: payload => interacao.reply(payload)
        });
    },

    async executar(mensagem, args) {
        return this.executarPrefixo(mensagem, args);
    }
};