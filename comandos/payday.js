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

const COR_SUCESSO = 0xF1C40F;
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

async function executarComando(ctx) {
    const dados = economia.obterUsuario(ctx.guild.id, ctx.user.id);

    if (!dados.cooldowns) {
        dados.cooldowns = {};
    }

    const agora = Date.now();
    const cooldown = 7 * 24 * 60 * 60 * 1000;

    if (dados.cooldowns.payday && agora - dados.cooldowns.payday < cooldown) {
        const disponivelEm = Math.floor((dados.cooldowns.payday + cooldown) / 1000);

        return ctx.reply(
            criarPainel({
                cor: COR_AVISO,
                titulo: `## ${E.icon_clock || '⏰'} Payday indisponível`,
                descricao:
`> Você já coletou sua recompensa semanal.

> **Disponível novamente:** <t:${disponivelEm}:R>`
            })
        );
    }

    const valor = economia.numeroAleatorio(2500, 4000);

    dados.carteira += valor;
    dados.cooldowns.payday = agora;

    economia.salvarUsuario(ctx.guild.id, ctx.user.id, dados);

    return ctx.reply(
        criarPainel({
            cor: COR_SUCESSO,
            titulo: `## ${E.white_money || '💼'} Payday recebido`,
            descricao:
`> **Você recebeu:** \`R$${economia.formatarMoedas(valor)}\`
> **Novo saldo na carteira:** \`R$${economia.formatarMoedas(dados.carteira)}\``,
            rodape: `Coletado por ${ctx.user.tag}`
        })
    );
}

module.exports = {
    nome: 'payday',

    data: new SlashCommandBuilder()
        .setName('payday')
        .setDescription('Coleta sua recompensa semanal.'),

    async executarPrefixo(mensagem) {
        return executarComando({
            guild: mensagem.guild,
            user: mensagem.author,
            reply: payload => mensagem.reply(payload)
        });
    },

    async executarSlash(interacao) {
        return executarComando({
            guild: interacao.guild,
            user: interacao.user,
            reply: payload => interacao.reply(payload)
        });
    },

    async executar(mensagem, args) {
        return this.executarPrefixo(mensagem, args);
    }
};
