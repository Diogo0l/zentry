const {
    SlashCommandBuilder,
    ContainerBuilder,
    TextDisplayBuilder,
    SeparatorBuilder,
    MessageFlags,
    SeparatorSpacingSize
} = require('discord.js');

function formatarTempo(ms) {
    const segundos = Math.ceil(ms / 1000);
    const minutos = Math.floor(segundos / 60);
    const resto = segundos % 60;
    if (minutos <= 0) return `${resto}s`;
    return `${minutos}m ${resto}s`;
}

const E = require('../sistemas/emojis');
const { obterUsuario, salvarUsuario, numeroAleatorio } = require('../sistemas/economia');

const COR_PADRAO = 0x9B59B6;
const COR_ERRO = 0xED4245;

function criarLinha() {
    return new SeparatorBuilder()
        .setSpacing(SeparatorSpacingSize.Small)
        .setDivider(true);
}

function criarPainel({ cor, titulo, descricao }) {
    const container = new ContainerBuilder()
        .setAccentColor(cor)
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(titulo)
        )
        .addSeparatorComponents(criarLinha())
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(descricao)
        );

    return {
        components: [container],
        flags: MessageFlags.IsComponentsV2
    };
}

function barra(valor) {
    const cheio = Math.max(0, Math.min(10, Math.floor(valor / 10)));
    return '▰'.repeat(cheio) + '▱'.repeat(10 - cheio);
}

function barraXp(valor) {
    const cheio = Math.max(0, Math.min(10, Math.floor(valor / 50))); // XP is out of 500
    return '▰'.repeat(cheio) + '▱'.repeat(10 - cheio);
}

async function executarComando({ guild, autor, reply }) {
    const dados = obterUsuario(guild.id, autor.id);
    // 0. Cooldown handling (5 min)
    if (!dados.cooldowns) {
        dados.cooldowns = {};
    }
    const now = Date.now();
    const cooldownDuration = 5 * 60 * 1000; // 5 minutes
    if (dados.cooldowns.treinar && now < dados.cooldowns.treinar) {
        const remaining = dados.cooldowns.treinar - now;
        return reply(criarPainel({
            cor: COR_ERRO,
            titulo: `## ${E.icons_warning || '⏳'} Comando em Cooldown`,
            descricao: `> **Aguarde:** \`${formatarTempo(remaining)}\` para treinar novamente.`
        }));
    }

    if (!dados.pet) {
        return reply(criarPainel({
            cor: COR_ERRO,
            titulo: `## ${E.error || '❌'} Pet não encontrado`,
            descricao: `> Você ainda não tem um pet.\n> Use **.pets** ou **/pets** para ver os pets disponíveis.`
        }));
    }

    if (dados.pet.fome < 20) {
        return reply(criarPainel({
            cor: COR_ERRO,
            titulo: `## ${E.icons_warning || '🍖'} Pet com Fome`,
            descricao: `> **${dados.pet.nome}** está com fome demais (\`${dados.pet.fome}%\`) para treinar.\n> Alimente-o usando **.alimentar** antes de prosseguir.`
        }));
    }

    const ganhoXp = numeroAleatorio(80, 160);

    dados.pet.xp += ganhoXp;
    dados.pet.fome = Math.max(0, dados.pet.fome - 15);
    dados.pet.felicidade = Math.max(0, dados.pet.felicidade - 5);

    let subiu = false;

    while (dados.pet.xp >= 500) {
        dados.pet.xp -= 500;
        dados.pet.nivel++;
        subiu = true;
    }

    // Set cooldown before persisting data
    dados.cooldowns.treinar = now + cooldownDuration;
    salvarUsuario(guild.id, autor.id, dados);

    const container = new ContainerBuilder()
        .setAccentColor(COR_PADRAO)
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`## ${dados.pet.emoji} Treino Concluído!`)
        )
        .addSeparatorComponents(criarLinha())
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
`> **Seu pet treinou arduamente e ficou mais forte!**

### Status de ${dados.pet.nome}
> ${E.user_badge || '⭐'} **Nível:** \`${dados.pet.nivel}\`
> ${E.xp || '✨'} **XP:** \`${dados.pet.xp}/500\`
> \`${barraXp(dados.pet.xp)}\` (Ganhou **+${ganhoXp}** XP)

### Indicadores de Estado
> 🍖 **Fome:** \`${dados.pet.fome}%\`
> \`${barra(dados.pet.fome)}\`
> 
> ❤️ **Felicidade:** \`${dados.pet.felicidade}%\`
> \`${barra(dados.pet.felicidade)}\`
${subiu ? `\n${E.tada || '🎉'} **Parabéns! Seu pet subiu de nível!**` : ''}`
            )
        )
        .addSeparatorComponents(criarLinha())
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                `Próximo treino disponível em 5 minutos.`
            )
        );

    return reply({
        components: [container],
        flags: MessageFlags.IsComponentsV2
    });
}

module.exports = {
    nome: 'treinar',

    data: new SlashCommandBuilder()
        .setName('treinar')
        .setDescription('Treina seu pet para ganhar XP.'),

    async executarPrefixo(mensagem) {
        return executarComando({
            guild: mensagem.guild,
            autor: mensagem.author,
            reply: payload => mensagem.reply(payload)
        });
    },

    async executarSlash(interacao) {
        return executarComando({
            guild: interacao.guild,
            autor: interacao.user,
            reply: payload => interacao.reply(payload)
        });
    },

    async executar(mensagem, args) {
        return this.executarPrefixo(mensagem, args);
    }
};
