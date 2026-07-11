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

function criarContextoPrefixo(mensagem, args) {
    return {
        guild: mensagem.guild,
        client: mensagem.client,
        user: mensagem.author,
        member: mensagem.member,
        channel: mensagem.channel,
        args,
        isSlash: false,
        reply: payload => mensagem.reply(payload)
    };
}

function criarContextoSlash(interacao) {
    return {
        guild: interacao.guild,
        client: interacao.client,
        user: interacao.user,
        member: interacao.member,
        channel: interacao.channel,
        args: [],
        isSlash: true,
        reply: payload => interacao.reply(payload)
    };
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

async function executarComando(ctx, quantiaTexto) {
    const dados = economia.obterUsuario(ctx.guild.id, ctx.user.id);
    const quantia = economia.lerQuantia(quantiaTexto, dados.carteira);

    if (!quantia) {
        return ctx.reply(
            criarPainel({
                cor: COR_AVISO,
                titulo: `## ${E.icons_warning || '⚠️'} Uso incorreto`,
                descricao:
`> **Como usar:** \`.depositar quantia\`
> **Exemplo:** \`.depositar 1000\`
> **Exemplo:** \`.depositar 1m\`
> **Exemplo:** \`.depositar tudo\`

> No slash, use **/depositar quantia**.`
            })
        );
    }

    if (quantia > dados.carteira) {
        return ctx.reply(
            criarPainel({
                cor: COR_ERRO,
                titulo: `## ${E.error || '❌'} Saldo insuficiente`,
                descricao:
`> Você não tem essa quantia na carteira.

> **Sua carteira:** \`R$${economia.formatarMoedas(dados.carteira)}\`
> **Tentou depositar:** \`R$${economia.formatarMoedas(quantia)}\``
            })
        );
    }

    dados.carteira -= quantia;
    dados.banco += quantia;

    economia.salvarUsuario(ctx.guild.id, ctx.user.id, dados);

    return ctx.reply(
        criarPainel({
            cor: COR_SUCESSO,
            titulo: `## ${E.Sucess || '✅'} Depósito realizado`,
            descricao:
`> **Valor depositado:** \`R$${economia.formatarMoedas(quantia)}\`
> **Carteira atual:** \`R$${economia.formatarMoedas(dados.carteira)}\`
> **Banco atual:** \`R$${economia.formatarMoedas(dados.banco)}\``,
            rodape: `Depositado por ${ctx.user.tag}`
        })
    );
}

module.exports = {
    nome: 'depositar',

    data: new SlashCommandBuilder()
        .setName('depositar')
        .setDescription('Deposita moedas da carteira no banco.')
        .addStringOption(option =>
            option
                .setName('quantia')
                .setDescription('Quantia para depositar. Ex: 1000, 1m ou tudo.')
                .setRequired(true)
        ),

    async executarPrefixo(mensagem, args) {
        return executarComando(
            criarContextoPrefixo(mensagem, args),
            args[0]
        );
    },

    async executarSlash(interacao) {
        return executarComando(
            criarContextoSlash(interacao),
            interacao.options.getString('quantia')
        );
    },

    async executar(mensagem, args) {
        return this.executarPrefixo(mensagem, args);
    }
};