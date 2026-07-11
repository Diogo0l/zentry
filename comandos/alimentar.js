const { EmbedBuilder, SlashCommandBuilder } = require('discord.js');
const { obterUsuario, salvarUsuario, loja } = require('../sistemas/economia');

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


async function executarComando(ctx, id) {
    id = id?.toLowerCase();

    if (!id) {
        return ctx.reply(`${E.icons_warning} Use: \`alimentar id_da_comida\`\n${E.cart_store} Veja as comidas em: \`loja\``);
    }

    const comida = loja.find(i => i.id === id && i.tipo === 'alimento');

    if (!comida) {
        return ctx.reply(`${E.error} Essa comida não existe.`);
    }

    const dados = obterUsuario(ctx.guild.id, ctx.user.id);

    if (!dados.pet) {
        return ctx.reply(`${E.error} Você ainda não tem pet. Use \`pets\`.`);
    }

    if (!dados.inventario || !dados.inventario[comida.id]) {
        return ctx.reply(`${E.error} Você não possui essa comida. Compre em \`loja\`.`);
    }

    dados.inventario[comida.id]--;

    if (dados.inventario[comida.id] <= 0) delete dados.inventario[comida.id];

    dados.pet.fome = Math.min(100, dados.pet.fome + comida.fome);
    dados.pet.felicidade = Math.min(100, dados.pet.felicidade + comida.felicidade);

    salvarUsuario(ctx.guild.id, ctx.user.id, dados);

    const embed = new EmbedBuilder()
        .setColor('#9B59B6')
        .setTitle('🍖 Pet alimentado')
        .setDescription(
`${dados.pet.emoji} Pet: **${dados.pet.nome}**
${comida.emoji} Comida: **${comida.nome}**
🍖 Fome: ${dados.pet.fome}%
❤️ Felicidade: ${dados.pet.felicidade}%`
        )
        .setTimestamp();

    return ctx.reply({ embeds: [embed] });
}

module.exports = {
    nome: 'alimentar',

    data: new SlashCommandBuilder()
        .setName('alimentar')
        .setDescription('Alimenta seu pet.')
        .addStringOption(option =>
            option.setName('comida').setDescription('ID da comida').setRequired(true)
        ),

    async executarPrefixo(mensagem, args) {
        return executarComando(criarContextoPrefixo(mensagem, args), args[0]);
    },

    async executarSlash(interacao) {
        return executarComando(criarContextoSlash(interacao), interacao.options.getString('comida'));
    }
};
