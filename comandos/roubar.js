const { EmbedBuilder, SlashCommandBuilder } = require('discord.js');
const economia = require('../sistemas/economia');
const E = require('../sistemas/emojis');

async function executarComando(ctx, alvo) {
    if (!alvo || alvo.bot || alvo.id === ctx.user.id) {
        return ctx.reply({ embeds: [economia.embedAviso(`${E.icons_warning} Uso incorreto`, 'Use: `.roubar @usuário`.')] });
    }

    const agora = Date.now();
    const cooldown = 2 * 60 * 60 * 1000;
    const autor = economia.obterUsuario(ctx.guild.id, ctx.user.id);

    if (autor.cooldowns.roubar && agora - autor.cooldowns.roubar < cooldown) {
        const restante = Math.ceil((cooldown - (agora - autor.cooldowns.roubar)) / 1000);
        return ctx.reply({ embeds: [economia.embedAviso(`${E.icon_clock} Cooldown ativo`, `Você poderá tentar roubar novamente <t:${Math.floor((agora + restante * 1000) / 1000)}:R>.`)] });
    }

    const vitima = economia.obterUsuario(ctx.guild.id, alvo.id);

    if (vitima.carteira < 200) {
        return ctx.reply({ embeds: [economia.embedAviso(`${E.icons_warning} Alvo pobre demais`, 'Esse usuário precisa ter pelo menos R$200 na carteira.')] });
    }

    if (!autor.inventario || !autor.inventario.arma) {
        return ctx.reply({
            embeds: [new EmbedBuilder()
                .setColor('#9B59B6')
                .setTitle(`${E.icons_warning} Item obrigatório`)
                .setDescription(`🔫 **Você precisa comprar uma Ferramenta de Roubo para usar \`.roubar\`.**\n\n${E.cart_store} ** Compre na** \`.loja\``)]
        });
    }

    autor.cooldowns.roubar = agora;
    const sucesso = Math.random() < 0.38;
    let texto;

    if (sucesso) {
        const valor = economia.numeroAleatorio(100, Math.min(1000, vitima.carteira));
        vitima.carteira -= valor;
        autor.carteira += valor;
        texto = `Você roubou **${economia.formatarMoedas(valor)}** de ${alvo}.`;
    } else {
        const multa = Math.min(500, autor.carteira);
        autor.carteira -= multa;
        texto = `Você foi pego e pagou multa de **${economia.formatarMoedas(multa)}**.`;
    }

    economia.salvarUsuario(ctx.guild.id, ctx.user.id, autor);
    economia.salvarUsuario(ctx.guild.id, alvo.id, vitima);

    const embed = new EmbedBuilder()
        .setColor(sucesso ? '#57F287' : '#ED4245')
        .setTitle(sucesso ? '🦹 Roubo bem-sucedido' : '🚨 Roubo falhou')
        .setDescription(texto)
        .setTimestamp();

    return ctx.reply({ embeds: [embed] });
}

module.exports = {
    nome: 'roubar',

    data: new SlashCommandBuilder()
        .setName('roubar')
        .setDescription('Tenta roubar moedas de um usuário.')
        .addUserOption(option => option.setName('usuario').setDescription('Usuário que você quer roubar.').setRequired(true)),

    async executarPrefixo(mensagem) {
        return executarComando({ guild: mensagem.guild, user: mensagem.author, reply: (o) => mensagem.reply(o) }, mensagem.mentions.users.first());
    },

    async executarSlash(interacao) {
        return executarComando({ guild: interacao.guild, user: interacao.user, reply: (o) => interacao.reply(o) }, interacao.options.getUser('usuario'));
    },

    async executar(mensagem, args) { return this.executarPrefixo(mensagem, args); }
};
