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


async function executarComando(ctx, escolha, quantiaTexto) {
    escolha = (escolha || '').toLowerCase();

    const dados = economia.obterUsuario(ctx.guild.id, ctx.user.id);
    const quantia = economia.lerQuantia(quantiaTexto, dados.carteira);

    if (!['cara', 'coroa'].includes(escolha) || !quantia) {
        return ctx.reply({ embeds: [economia.embedAviso(`${E.icons_warning} Uso incorreto`, 'Use: `coinflip cara quantia` ou `coinflip coroa quantia`.')] });
    }

    if (quantia > dados.carteira) {
        return ctx.reply({ embeds: [economia.embedErro(`${E.error} Saldo insuficiente`, 'Você não tem essa quantia na carteira.')] });
    }

    const resultado = Math.random() < 0.5 ? 'cara' : 'coroa';
    const venceu = escolha === resultado;

    dados.carteira += venceu ? quantia : -quantia;
    economia.salvarUsuario(ctx.guild.id, ctx.user.id, dados);

    const embed = new EmbedBuilder()
        .setColor(venceu ? '#57F287' : '#ED4245')
        .setTitle('🪙 Cara ou coroa')
        .setDescription(`${E.icons_info} **| Resultado:** **${resultado}**\n${venceu ? E.Sucess : E.error} **| Você ${venceu ? `ganhou **${economia.formatarMoedas(quantia)}**` : `perdeu **${economia.formatarMoedas(quantia)}**`}.**`)
        .setTimestamp();

    return ctx.reply({ embeds: [embed] });
}

module.exports = {
    nome: 'coinflip',

    data: new SlashCommandBuilder()
        .setName('coinflip')
        .setDescription('Aposte em cara ou coroa.')
        .addStringOption(option =>
            option.setName('escolha')
                .setDescription('Escolha cara ou coroa')
                .setRequired(true)
                .addChoices(
                    { name: 'Cara', value: 'cara' },
                    { name: 'Coroa', value: 'coroa' }
                )
        )
        .addStringOption(option =>
            option.setName('quantia').setDescription('Quantia para apostar').setRequired(true)
        ),

    async executarPrefixo(mensagem, args) {
        return executarComando(criarContextoPrefixo(mensagem, args), args[0], args[1]);
    },

    async executarSlash(interacao) {
        return executarComando(criarContextoSlash(interacao), interacao.options.getString('escolha'), interacao.options.getString('quantia'));
    }
};
