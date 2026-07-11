const {
    SlashCommandBuilder,
    ContainerBuilder,
    TextDisplayBuilder,
    SeparatorBuilder,
    MessageFlags,
    SeparatorSpacingSize
} = require('discord.js');

const { obterUsuario } = require('../sistemas/economia');
const E = require('../sistemas/emojis');

const COR_PADRAO = 0x9B59B6;

function criarLinha() {
    return new SeparatorBuilder()
        .setSpacing(SeparatorSpacingSize.Small)
        .setDivider(true);
}

function tempoRestante(cooldown, ultimoUso) {
    if (!ultimoUso) return 'Disponível';

    const passou = Date.now() - ultimoUso;
    const falta = cooldown - passou;

    if (falta <= 0) return 'Disponível';

    const segundos = Math.floor(falta / 1000);
    const minutos = Math.floor(segundos / 60);
    const horas = Math.floor(minutos / 60);
    const dias = Math.floor(horas / 24);

    if (dias > 0) return `Em ${dias} dia${dias > 1 ? 's' : ''}`;
    if (horas > 0) return `Em ${horas} hora${horas > 1 ? 's' : ''}`;
    if (minutos > 0) return `Em ${minutos} minuto${minutos > 1 ? 's' : ''}`;

    return `Em ${segundos} segundo${segundos > 1 ? 's' : ''}`;
}

function criarPainel(ctx) {
    const dados = obterUsuario(ctx.guild.id, ctx.user.id);

    const cooldowns = {
        daily: 24 * 60 * 60 * 1000,
        work: 10 * 60 * 1000,
        roubar: 30 * 60 * 1000,
        crime: 20 * 60 * 1000,
        payday: 7 * 24 * 60 * 60 * 1000
    };

    const ultimo = dados.cooldowns || {};

    const container = new ContainerBuilder()
        .setAccentColor(COR_PADRAO)

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                `## ${E.icon_clock || '⏰'} Suas Recompensas`
            )
        )

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                `> Cooldowns atuais das suas recompensas e ações.`
            )
        )

        .addSeparatorComponents(criarLinha())

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
`> ${E.icons_gift || '🎁'} **Daily:** \`${tempoRestante(cooldowns.daily, ultimo.daily)}\`
> 💼 **Work:** \`${tempoRestante(cooldowns.work, ultimo.work)}\`
> 🦹 **Roubar:** \`${tempoRestante(cooldowns.roubar, ultimo.roubar)}\`
> 🔫 **Crime:** \`${tempoRestante(cooldowns.crime, ultimo.crime)}\`
> ${E.white_money || '💰'} **Payday:** \`${tempoRestante(cooldowns.payday, ultimo.payday)}\``
            )
        )

        .addSeparatorComponents(criarLinha())

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                `${ctx.guild.name}`
            )
        );

    return {
        components: [container],
        flags: MessageFlags.IsComponentsV2
    };
}

module.exports = {
    nome: 'recompensas',

    data: new SlashCommandBuilder()
        .setName('recompensas')
        .setDescription('Mostra seus cooldowns de recompensas.'),

    async executarPrefixo(mensagem) {
        const ctx = {
            guild: mensagem.guild,
            user: mensagem.author
        };

        return mensagem.reply(criarPainel(ctx));
    },

    async executarSlash(interacao) {
        const ctx = {
            guild: interacao.guild,
            user: interacao.user
        };

        return interacao.reply(criarPainel(ctx));
    },

    async executar(mensagem, args) {
        return this.executarPrefixo(mensagem, args);
    }
};