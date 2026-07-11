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

    if (!dados.divida || dados.divida <= 0) {
        return ctx.reply(
            criarPainel({
                cor: COR_AVISO,
                titulo: `## ${E.icons_warning || '⚠️'} Sem pendências`,
                descricao: `> **Você não possui nenhuma dívida ativa para pagar!**`
            })
        );
    }

    if (dados.carteira <= 0) {
        return ctx.reply(
            criarPainel({
                cor: COR_ERRO,
                titulo: `## ${E.error || '❌'} Sem dinheiro em mãos`,
                descricao: 
`> Você não tem nenhuma moeda na **carteira** para pagar a sua dívida.
>
> 🏛️ **Sua dívida atual:** \`R$${economia.formatarMoedas(dados.divida)}\`
> 💰 **Seu saldo na carteira:** \`R$${economia.formatarMoedas(dados.carteira)}\`
> 
> *Nota: Você precisa de dinheiro na carteira, não no banco. Saque dinheiro se necessário.*`
            })
        );
    }

    // O valor máximo que pode ser pago é o menor entre o dinheiro que ele tem e a própria dívida
    const limitePagar = Math.min(dados.carteira, dados.divida);
    const quantia = economia.lerQuantia(quantiaTexto, limitePagar);

    if (!quantia) {
        return ctx.reply(
            criarPainel({
                cor: COR_AVISO,
                titulo: `## ${E.icons_warning || '⚠️'} Uso incorreto`,
                descricao:
`> **Como usar:** \`.pagardivida quantia\`
> **Exemplo:** \`.pagardivida 1000\`
> **Exemplo:** \`.pagardivida tudo\`
> 
> 🏛️ **Sua dívida atual:** \`R$${economia.formatarMoedas(dados.divida)}\`
> 💰 **Seu saldo na carteira:** \`R$${economia.formatarMoedas(dados.carteira)}\``
            })
        );
    }

    if (quantia > dados.carteira) {
        return ctx.reply(
            criarPainel({
                cor: COR_ERRO,
                titulo: `## ${E.error || '❌'} Saldo insuficiente`,
                descricao:
`> Você não tem essa quantia em mãos na carteira.
> 
> **Tentou pagar:** \`R$${economia.formatarMoedas(quantia)}\`
> **Sua carteira:** \`R$${economia.formatarMoedas(dados.carteira)}\``
            })
        );
    }

    if (quantia > dados.divida) {
        return ctx.reply(
            criarPainel({
                cor: COR_ERRO,
                titulo: `## ${E.error || '❌'} Valor excessivo`,
                descricao:
`> Você tentou pagar mais do que a sua própria dívida.
> 
> **Sua dívida:** \`R$${economia.formatarMoedas(dados.divida)}\`
> **Tentou pagar:** \`R$${economia.formatarMoedas(quantia)}\`
> 
> *Dica: Use \`.pagardivida tudo\` para quitar a dívida inteira.*`
            })
        );
    }

    dados.carteira -= quantia;
    dados.divida -= quantia;

    economia.salvarUsuario(ctx.guild.id, ctx.user.id, dados);

    return ctx.reply(
        criarPainel({
            cor: COR_SUCESSO,
            titulo: `## ${E.Sucess || '✅'} Pagamento efetuado`,
            descricao:
`> **Valor pago:** \`R$${economia.formatarMoedas(quantia)}\`
> **Dívida restante:** \`R$${economia.formatarMoedas(dados.divida)}\`
> **Saldo restante na carteira:** \`R$${economia.formatarMoedas(dados.carteira)}\``,
            rodape: `Pago por ${ctx.user.tag}`
        })
    );
}

module.exports = {
    nome: 'pagardivida',

    data: new SlashCommandBuilder()
        .setName('pagardivida')
        .setDescription('Paga uma parte ou a totalidade da sua dívida.')
        .addStringOption(option =>
            option
                .setName('quantia')
                .setDescription('Quantia para pagar da dívida. Ex: 1000, 1m ou tudo.')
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
