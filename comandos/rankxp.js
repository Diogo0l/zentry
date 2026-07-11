const { EmbedBuilder, SlashCommandBuilder } = require('discord.js');
const economia = require('../sistemas/economia');
const E = require('../sistemas/emojis');

function criarEmbed(guild) {
    const ranking = economia.rankingXP().slice(0, 10);

    if (!ranking.length) {
        return { erro: '❌ Nenhum usuário no ranking global de XP ainda.' };
    }

    const lista = ranking.map((item, i) => {
        const info = economia.calcularNivel(item.xp || 0);
        return `**${i + 1}.** <@${item.id}>\n${E.xp} **| Nível:** ${info.nivel}/100\n✨ **| XP:** ${(item.xp || 0).toLocaleString('pt-BR')}`;
    }).join('\n\n');

    return {
        embed: new EmbedBuilder()
            .setColor('#5865F2')
            .setTitle('🏆 Ranking Global de XP')
            .setDescription(lista)
            .setFooter({ text: `${guild.name} • Top 10 XP Global`, iconURL: guild.iconURL() })
            .setTimestamp()
    };
}

module.exports = {
    nome: 'rankxp',

    data: new SlashCommandBuilder()
        .setName('rankxp')
        .setDescription('Mostra o ranking global de XP.'),

    async executarPrefixo(mensagem) {
        const res = criarEmbed(mensagem.guild);
        if (res.erro) return mensagem.reply(res.erro);
        return mensagem.reply({ embeds: [res.embed] });
    },

    async executarSlash(interacao) {
        const res = criarEmbed(interacao.guild);
        if (res.erro) return interacao.reply(res.erro);
        return interacao.reply({ embeds: [res.embed] });
    },

    async executar(mensagem, args) {
        return this.executarPrefixo(mensagem, args);
    }
};
