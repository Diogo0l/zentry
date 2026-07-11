const { EmbedBuilder, SlashCommandBuilder } = require('discord.js');
const economia = require('../sistemas/economia');

const E = require('../sistemas/emojis');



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


async function executarComando(ctx, quantiaTexto) {
    const dados = economia.obterUsuario(ctx.guild.id, ctx.user.id);
    const quantia = economia.lerQuantia(quantiaTexto, dados.carteira);

    if (!quantia || quantia < 500) {
        return ctx.reply({ embeds: [economia.embedAviso(`${E.icons_warning} Aposta inválida`, 'Use: `apostar quantia`. Mínimo: R$500.')] });
    }

    if (quantia > dados.carteira) {
        return ctx.reply({ embeds: [economia.embedErro(`${E.error} Saldo insuficiente`, 'Você não tem essa quantia na carteira.')] });
    }

    const venceu = Math.random() < 0.48;
    dados.carteira += venceu ? quantia : -quantia;

    economia.salvarUsuario(ctx.guild.id, ctx.user.id, dados);

    const embed = new EmbedBuilder()
        .setColor(venceu ? '#57F287' : '#ED4245')
        .setTitle(venceu ? `${E.tada} Você ganhou!` : `${E.error} Você perdeu!`)
        .setDescription(venceu ? `${E.wallet} Lucro: **R$${economia.formatarMoedas(quantia)}**` : `${E.wallet} Perda: **R$${economia.formatarMoedas(quantia)}**`)
        .setTimestamp();

    return ctx.reply({ embeds: [embed] });
}

module.exports = {
    nome: 'apostar',

    data: new SlashCommandBuilder()
        .setName('apostar')
        .setDescription('Aposte uma quantidade de moedas.')
        .addStringOption(option =>
            option.setName('quantia').setDescription('Quantia para apostar. Ex: 500, 1k, 1m').setRequired(true)
        ),

    async executarPrefixo(mensagem, args) {
        return executarComando(criarContextoPrefixo(mensagem, args), args[0]);
    },

    async executarSlash(interacao) {
        return executarComando(criarContextoSlash(interacao), interacao.options.getString('quantia'));
    }
};
