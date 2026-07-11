const { EmbedBuilder, SlashCommandBuilder } = require('discord.js');
const { obterUsuario, salvarUsuario } = require('../sistemas/economia');

const E = require('../sistemas/emojis');
const COR_PADRAO = 0x9B59B6;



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


const pets = {
    lobo: { nome: 'Lobo Sombrio', emoji: '🐺' },
    raposa: { nome: 'Raposa Mística', emoji: '🦊' },
    dragao: { nome: 'Dragão Ancestral', emoji: '🐉' },
    gato: { nome: 'Gato Arcano', emoji: '🐱' },
    fenix: { nome: 'Fênix Celestial', emoji: '🦅' }
};

async function executarComando(ctx, escolha) {
    escolha = escolha?.toLowerCase();

    if (!escolha || !pets[escolha]) {
        return ctx.reply(`${E.icons_warning} Use: \`adotar lobo\`, \`adotar raposa\`, \`adotar dragao\`, \`adotar gato\` ou \`adotar fenix\`.`);
    }

    const dados = obterUsuario(ctx.guild.id, ctx.user.id);

    if (dados.pet) {
        return ctx.reply(`${E.error} Você já tem um pet. Use \`petinfo\` para vê-lo.`);
    }

    dados.pet = {
        id: escolha,
        nome: pets[escolha].nome,
        emoji: pets[escolha].emoji,
        nivel: 1,
        xp: 0,
        fome: 80,
        felicidade: 80
    };

    salvarUsuario(ctx.guild.id, ctx.user.id, dados);

    const embed = new EmbedBuilder()
        .setColor('#9B59B6')
        .setTitle('🐾 Pet adotado')
        .setDescription(
`${dados.pet.emoji} Pet: **${dados.pet.nome}**
${E.xp} Nível: ${dados.pet.nivel}
❤️ Felicidade: ${dados.pet.felicidade}%`
        )
        .setTimestamp();

    return ctx.reply({ embeds: [embed] });
}

module.exports = {
    nome: 'adotar',

    data: new SlashCommandBuilder()
        .setName('adotar')
        .setDescription('Adota um pet.')
        .addStringOption(option =>
            option.setName('pet')
                .setDescription('Pet que deseja adotar')
                .setRequired(true)
                .addChoices(
                    { name: 'Lobo Sombrio', value: 'lobo' },
                    { name: 'Raposa Mística', value: 'raposa' },
                    { name: 'Dragão Ancestral', value: 'dragao' },
                    { name: 'Gato Arcano', value: 'gato' },
                    { name: 'Fênix Celestial', value: 'fenix' }
                )
        ),

    async executarPrefixo(mensagem, args) {
        return executarComando(criarContextoPrefixo(mensagem, args), args[0]);
    },

    async executarSlash(interacao) {
        return executarComando(criarContextoSlash(interacao), interacao.options.getString('pet'));
    }
};
