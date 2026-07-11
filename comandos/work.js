const {
    SlashCommandBuilder,
    ContainerBuilder,
    TextDisplayBuilder,
    SeparatorBuilder,
    MessageFlags,
    SeparatorSpacingSize
} = require('discord.js');

const E = require('../sistemas/emojis');
const { obterConfig } = require('../sistemas/configServidor');

const {
    obterUsuario,
    salvarUsuario,
    empregos,
    numeroAleatorio,
    formatarMoedas,
    calcularNivel
} = require('../sistemas/economia');

const COR_PADRAO = 0x9B59B6;
const COR_ERRO = 0xED4245;

function criarLinha() {
    return new SeparatorBuilder()
        .setSpacing(SeparatorSpacingSize.Small)
        .setDivider(true);
}

function formatarTempo(ms) {
    const segundos = Math.ceil(ms / 1000);
    const minutos = Math.floor(segundos / 60);
    const resto = segundos % 60;

    if (minutos <= 0) return `${resto}s`;
    return `${minutos}m ${resto}s`;
}

function criarPainelErro(titulo, descricao) {
    const container = new ContainerBuilder()
        .setAccentColor(COR_ERRO)
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                `## ${E.error || '❌'} ${titulo}`
            )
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

function criarPainelSucesso({ guild, autor, emprego, ganho, xpTexto, nivelAntes, nivelDepois, subiuNivel, xpAtivo }) {
    const container = new ContainerBuilder()
        .setAccentColor(COR_PADRAO)

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                `## ${E.dw_computer || '💼'} Trabalho concluído`
            )
        )

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                `> ${autor} trabalhou como **${emprego.nome}**.`
            )
        )

        .addSeparatorComponents(criarLinha())

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
`### Resultado do trabalho

> **Emprego:** ${emprego.emoji} **${emprego.nome}**
> **Recebeu:** **R$${formatarMoedas(ganho)}**
> **XP ganho:** ${xpTexto}
> **Nível:** \`${nivelAntes}\` → \`${nivelDepois}\``
            )
        )

        .addSeparatorComponents(criarLinha())

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                subiuNivel
                    ? `${E.tada || '🎉'} **Você subiu de nível! Novos empregos podem ter sido desbloqueados.**`
                    : xpAtivo
                        ? `${E.icon_clock || '⏰'} **Trabalhe novamente em 10 minutos.**`
                        : `${E.icon_clock || '⏰'} **Trabalhe novamente em 10 minutos. O XP está desativado neste servidor.**`
            )
        )

        .addSeparatorComponents(criarLinha())

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                `**${guild.name}**`
            )
        );

    return {
        components: [container],
        flags: MessageFlags.IsComponentsV2
    };
}

async function executarComando({ guild, autor, reply }) {
    const configServidor = obterConfig(guild.id);
    const xpAtivo = !!configServidor.xpAtivo;

    const dados = obterUsuario(guild.id, autor.id);

    if (!dados.cooldowns) {
        dados.cooldowns = {};
    }

    if (!dados.emprego) {
        return reply(
            criarPainelErro(
                'Você está desempregado',
                `> Use **/empregos** ou \`.empregos\` para ver os empregos disponíveis.\n> Depois use **/emprego** ou \`.emprego id\` para escolher um.`
            )
        );
    }

    const emprego = empregos.find(e => e.id === dados.emprego);

    if (!emprego) {
        dados.emprego = null;
        salvarUsuario(guild.id, autor.id, dados);

        return reply(
            criarPainelErro(
                'Emprego inválido',
                `> Seu emprego antigo não existe mais.\n> Escolha outro usando **/empregos** ou \`.empregos\`.`
            )
        );
    }

    const cooldown = 10 * 60 * 1000;
    const agora = Date.now();
    const ultimo = dados.cooldowns.work || 0;

    if (agora - ultimo < cooldown) {
        const falta = cooldown - (agora - ultimo);

        return reply(
            criarPainelErro(
                'Aguarde um pouco',
                `> Você poderá trabalhar novamente em **${formatarTempo(falta)}**.`
            )
        );
    }

    const nivelAntes = calcularNivel(dados.xp || 0).nivel;

    const ganho = numeroAleatorio(emprego.min, emprego.max);
    const xpGanho = xpAtivo ? emprego.xp : 0;

    dados.carteira += ganho;

    if (xpAtivo) {
        dados.xp += xpGanho;
    }

    dados.cooldowns.work = agora;

    const nivelDepois = calcularNivel(dados.xp || 0).nivel;

    salvarUsuario(guild.id, autor.id, dados);

    const subiuNivel = xpAtivo && nivelDepois > nivelAntes;
    const xpTexto = xpAtivo ? `\`${xpGanho}\`` : '`XP desativado`';

    return reply(
        criarPainelSucesso({
            guild,
            autor,
            emprego,
            ganho,
            xpTexto,
            nivelAntes,
            nivelDepois,
            subiuNivel,
            xpAtivo
        })
    );
}

module.exports = {
    nome: 'work',

    data: new SlashCommandBuilder()
        .setName('work')
        .setDescription('Trabalha para ganhar moedas e XP.'),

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