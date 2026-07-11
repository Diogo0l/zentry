const {
    SlashCommandBuilder,
    ContainerBuilder,
    TextDisplayBuilder,
    SeparatorBuilder,
    MessageFlags,
    SeparatorSpacingSize
} = require('discord.js');

const {
    obterUsuario,
    salvarUsuario,
    calcularNivel
} = require('../sistemas/economia');

const E = require('../sistemas/emojis');

const COR_PADRAO = 0x9B59B6;
const COR_ERRO = 0xED4245;
const COR_AVISO = 0xFAA61A;

function criarLinha() {
    return new SeparatorBuilder()
        .setSpacing(SeparatorSpacingSize.Small)
        .setDivider(true);
}

function xpTotalParaNivel(nivelDesejado) {
    let xp = 0;

    for (let nivel = 0; nivel < nivelDesejado; nivel++) {
        const grupo = Math.floor(nivel / 10);
        xp += 500 + (grupo * 100);
    }

    return xp;
}

function criarPainel({ cor, titulo, descricao, rodape }) {
    const container = new ContainerBuilder()
        .setAccentColor(cor)
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(titulo)
        )
        .addSeparatorComponents(criarLinha())
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(descricao)
        );

    if (rodape) {
        container
            .addSeparatorComponents(criarLinha())
            .addTextDisplayComponents(
                new TextDisplayBuilder().setContent(rodape)
            );
    }

    return {
        components: [container],
        flags: MessageFlags.IsComponentsV2
    };
}

async function executarComando(ctx, usuario, remover) {
    const donos = process.env.DONO_ID?.split(',').map(id => id.trim()) || [];

    if (!donos.includes(ctx.user.id)) {
        return ctx.reply(
            criarPainel({
                cor: COR_ERRO,
                titulo: `## ${E.error || '❌'} Permissão negada`,
                descricao: `> Apenas o dono do bot pode usar este comando.`
            })
        );
    }

    if (!usuario || isNaN(remover) || remover <= 0) {
        return ctx.reply(
            criarPainel({
                cor: COR_AVISO,
                titulo: `## ${E.icons_warning || '⚠️'} Uso incorreto`,
                descricao:
`> **Como usar:** \`.removelvl @usuário quantidade\`
> **Exemplo:** \`.removelvl @Diogo 5\`

> No slash, use **/removelvl usuario quantidade**.`
            })
        );
    }

    const dados = obterUsuario(ctx.guild.id, usuario.id);

    const nivelAtual = calcularNivel(dados.xp || 0).nivel;

    let novoNivel = nivelAtual - remover;

    if (novoNivel < 0) {
        novoNivel = 0;
    }

    dados.xp = xpTotalParaNivel(novoNivel);

    salvarUsuario(ctx.guild.id, usuario.id, dados);

    return ctx.reply(
        criarPainel({
            cor: COR_PADRAO,
            titulo: `## ${E.xp || '📉'} Nível removido`,
            descricao:
`> **Usuário:** ${usuario}
> **Nível anterior:** \`${nivelAtual}\`
> **Níveis removidos:** \`${remover}\`
> **Novo nível:** \`${novoNivel}\`
> **XP atual:** \`${dados.xp.toLocaleString('pt-BR')}\``,
            rodape: `Alterado por ${ctx.user.tag}`
        })
    );
}

module.exports = {
    nome: 'removelvl',

    data: new SlashCommandBuilder()
        .setName('removelvl')
        .setDescription('Remove níveis de um usuário.')
        .addUserOption(option =>
            option
                .setName('usuario')
                .setDescription('Usuário que perderá níveis.')
                .setRequired(true)
        )
        .addIntegerOption(option =>
            option
                .setName('quantidade')
                .setDescription('Quantidade de níveis para remover.')
                .setRequired(true)
                .setMinValue(1)
        ),

    async executarPrefixo(mensagem, args) {
        const usuario = mensagem.mentions.users.first();
        const remover = parseInt(args[1]);

        return executarComando({
            guild: mensagem.guild,
            user: mensagem.author,
            reply: payload => mensagem.reply(payload)
        }, usuario, remover);
    },

    async executarSlash(interacao) {
        const usuario = interacao.options.getUser('usuario');
        const remover = interacao.options.getInteger('quantidade');

        return executarComando({
            guild: interacao.guild,
            user: interacao.user,
            reply: payload => interacao.reply(payload)
        }, usuario, remover);
    },

    async executar(mensagem, args) {
        return this.executarPrefixo(mensagem, args);
    }
};