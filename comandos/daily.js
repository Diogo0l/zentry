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
const { obterConfig } = require('../sistemas/configServidor');

const COR_SUCESSO = 0x9B59B6;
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

async function executarComando(ctx) {
    const guildId = ctx.guild.id;
    const userId = ctx.user.id;
    const configServidor = obterConfig(guildId);
    const xpAtivo = !!configServidor.xpAtivo;

    const agora = Date.now();
    const cooldown = 24 * 60 * 60 * 1000;

    const dados = economia.obterUsuario(guildId, userId);

    if (!dados.cooldowns) {
        dados.cooldowns = {};
    }

    if (dados.cooldowns.daily && agora - dados.cooldowns.daily < cooldown) {
        const restante = cooldown - (agora - dados.cooldowns.daily);
        const timestamp = Math.floor((agora + restante) / 1000);

        return ctx.reply(
            criarPainel({
                cor: COR_AVISO,
                titulo: `## ${E.icon_clock || '⏰'} Recompensa indisponível`,
                descricao:
`> Você já coletou sua recompensa diária.

> **Disponível novamente:** <t:${timestamp}:R>`
            })
        );
    }

    const recompensa = economia.numeroAleatorio(1200, 2800);
    const xpGanho = xpAtivo ? economia.numeroAleatorio(10, 30) : 0;
    const xpTexto = xpAtivo ? `\`${xpGanho}\`` : '`XP desativado`';

    dados.carteira += recompensa;
    dados.cooldowns.daily = agora;

    if (xpAtivo) {
        dados.xp += xpGanho;
    }

    economia.salvarUsuario(guildId, userId, dados);

    return ctx.reply(
        criarPainel({
            cor: COR_SUCESSO,
            titulo: `## ${E.Discord_gift || '🎁'} Recompensa diária coletada`,
            descricao:
`> **Você recebeu:** \`R$${economia.formatarMoedas(recompensa)}\`
> **XP ganho:** ${xpTexto}
> **Novo saldo na carteira:** \`R$${economia.formatarMoedas(dados.carteira)}\``,
            rodape: xpAtivo
                ? `Coletado por ${ctx.user.tag}`
                : `Coletado por ${ctx.user.tag} • XP desativado neste servidor`
        })
    );
}

module.exports = {
    nome: 'daily',

    data: new SlashCommandBuilder()
        .setName('daily')
        .setDescription('Coleta sua recompensa diária.'),

    async executarPrefixo(mensagem, args) {
        return executarComando(
            criarContextoPrefixo(mensagem, args)
        );
    },

    async executarSlash(interacao) {
        return executarComando(
            criarContextoSlash(interacao)
        );
    },

    async executar(mensagem, args) {
        return this.executarPrefixo(mensagem, args);
    }
};