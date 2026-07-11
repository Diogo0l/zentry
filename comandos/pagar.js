const {
    SlashCommandBuilder,
    ContainerBuilder,
    TextDisplayBuilder,
    SeparatorBuilder,
    MessageFlags,
    SeparatorSpacingSize
} = require('discord.js');

const economia = require('../sistemas/economia');
const E = require('../sistemas/emojis');

const COR_SUCESSO = 0x57F287;
const COR_ERRO = 0xED4245;
const COR_AVISO = 0xFAA61A;

function criarLinha() {
    return new SeparatorBuilder()
        .setSpacing(SeparatorSpacingSize.Small)
        .setDivider(true);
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

async function executarComando(ctx, alvo, quantiaTexto) {
    if (!alvo || alvo.bot || alvo.id === ctx.user.id) {
        return ctx.reply(
            criarPainel({
                cor: COR_AVISO,
                titulo: `## ${E.icons_warning || '⚠️'} Uso incorreto`,
                descricao:
`> **Como usar:** \`.pagar @usuário quantia\`
> **Exemplo:** \`.pagar @Diogo 500\`
> **Exemplo:** \`.pagar @Diogo 1k\`

> No slash, use **/pagar usuario quantia**.`
            })
        );
    }

    const dadosAutor = economia.obterUsuario(ctx.guild.id, ctx.user.id);
    const quantia = economia.lerQuantia(quantiaTexto, dadosAutor.carteira);

    if (!quantia) {
        return ctx.reply(
            criarPainel({
                cor: COR_AVISO,
                titulo: `## ${E.icons_warning || '⚠️'} Quantia inválida`,
                descricao: `> Informe uma quantia válida para transferir.`
            })
        );
    }

    if (quantia > dadosAutor.carteira) {
        return ctx.reply(
            criarPainel({
                cor: COR_ERRO,
                titulo: `## ${E.error || '❌'} Saldo insuficiente`,
                descricao:
`> Você não tem essa quantia na carteira.

> **Sua carteira:** \`R$${economia.formatarMoedas(dadosAutor.carteira)}\`
> **Tentou pagar:** \`R$${economia.formatarMoedas(quantia)}\``
            })
        );
    }

    const dadosAlvo = economia.obterUsuario(ctx.guild.id, alvo.id);

    dadosAutor.carteira -= quantia;
    dadosAlvo.carteira += quantia;

    economia.salvarUsuario(ctx.guild.id, ctx.user.id, dadosAutor);
    economia.salvarUsuario(ctx.guild.id, alvo.id, dadosAlvo);

    return ctx.reply(
        criarPainel({
            cor: COR_SUCESSO,
            titulo: `## ${E.wallet || '💰'} Transferência enviada`,
            descricao:
`> **Enviado por:** ${ctx.user}
> **Recebido por:** ${alvo}
> **Valor:** \`R$${economia.formatarMoedas(quantia)}\`
`,
            rodape: `Transferido por ${ctx.user.tag}`
        })
    );
}

module.exports = {
    nome: 'pagar',

    data: new SlashCommandBuilder()
        .setName('pagar')
        .setDescription('Transfere moedas para outro usuário.')
        .addUserOption(option =>
            option
                .setName('usuario')
                .setDescription('Usuário que receberá o pagamento.')
                .setRequired(true)
        )
        .addStringOption(option =>
            option
                .setName('quantia')
                .setDescription('Quantia para pagar. Ex: 500, 1k, tudo.')
                .setRequired(true)
        ),

    async executarPrefixo(mensagem, args) {
        return executarComando({
            guild: mensagem.guild,
            user: mensagem.author,
            reply: payload => mensagem.reply(payload)
        }, mensagem.mentions.users.first(), args[1]);
    },

    async executarSlash(interacao) {
        return executarComando({
            guild: interacao.guild,
            user: interacao.user,
            reply: payload => interacao.reply(payload)
        }, interacao.options.getUser('usuario'), interacao.options.getString('quantia'));
    },

    async executar(mensagem, args) {
        return this.executarPrefixo(mensagem, args);
    }
};