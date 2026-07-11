const {
    SlashCommandBuilder,
    ContainerBuilder,
    TextDisplayBuilder,
    SeparatorBuilder,
    MessageFlags,
    SeparatorSpacingSize,
    ActionRowBuilder,
    StringSelectMenuBuilder,
    ComponentType
} = require('discord.js');

const economia = require('../sistemas/economia');

const {
    obterUsuario,
    empregos,
    formatarMoedas,
    calcularNivel
} = economia;

const E = require('../sistemas/emojis');

const COR_PADRAO = 0x9B59B6;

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
        reply: payload => interacao.reply({ ...payload, fetchReply: true })
    };
}

function obterNomeEmpregoAtual(dados) {
    if (!dados.emprego) return 'Nenhum';

    const empregoAtual = empregos.find(emprego => emprego.id === dados.emprego);

    return empregoAtual ? empregoAtual.nome : dados.emprego;
}

function formatarEmpregos(listaEmpregos, dados, nivel) {
    return listaEmpregos.map(emprego => {
        const liberado = nivel >= emprego.nivel;
        const atual = dados.emprego === emprego.id;

        return (
            `### ${liberado ? E.Sucess || '✅' : '🔒'} ${atual ? '⭐ ' : ''}${emprego.emoji} ${emprego.nome}

> **Requer nível:** \`${emprego.nivel}\`
> **Ganho:** \`R$${formatarMoedas(emprego.min)} - R$${formatarMoedas(emprego.max)}\`
> **XP por trabalho:** \`${emprego.xp}\`
> **Descrição:** ${emprego.descricao}`
        );
    }).join('\n\n');
}

function dividirTexto(texto, limite = 3500) {
    const partes = [];

    while (texto.length > 0) {
        partes.push(texto.slice(0, limite));
        texto = texto.slice(limite);
    }

    return partes;
}

async function salvarEmprego(guildId, userId, dados, empregoId) {
    dados.emprego = empregoId;

    if (typeof economia.salvarUsuario === 'function') {
        await economia.salvarUsuario(guildId, userId, dados);
        return true;
    }

    if (typeof economia.definirEmprego === 'function') {
        await economia.definirEmprego(guildId, userId, empregoId);
        return true;
    }

    return false;
}

function criarContainer(ctx, dados, nivel) {
    const textoEmpregos = formatarEmpregos(empregos, dados, nivel);
    const partes = dividirTexto(textoEmpregos);

    const empregosLiberados = empregos.filter(emprego => nivel >= emprego.nivel);
    const nomeEmpregoAtual = obterNomeEmpregoAtual(dados);

    const container = new ContainerBuilder()
        .setAccentColor(COR_PADRAO)

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                `## ${E.dw_computer || '💼'} Central de Empregos`
            )
        )

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                `> **Seu nível atual:** \`${nivel}/100\`
> **Emprego atual:** \`${nomeEmpregoAtual}\`
> **Como escolher:** use o menu abaixo para escolher um emprego.`
            )
        )

        .addSeparatorComponents(criarLinha())

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                `> ${E.Sucess || '✅'} **Disponível**
> 🔒 **Bloqueado**
> ⭐ **Emprego atual**`
            )
        )

        .addSeparatorComponents(criarLinha());

    for (const parte of partes.slice(0, 6)) {
        container.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(parte)
        );
    }

    container.addSeparatorComponents(criarLinha());

    if (empregosLiberados.length > 0) {
        const selectOptions = empregosLiberados.slice(0, 25).map(emprego => ({
            label: emprego.nome,
            description: emprego.descricao?.slice(0, 100) || `Requer nível ${emprego.nivel}`,
            value: emprego.id.toString(),
            emoji: emprego.emoji || undefined,
            default: dados.emprego === emprego.id
        }));

        const selectMenu = new StringSelectMenuBuilder()
            .setCustomId(`emprego_select_${ctx.user.id}`)
            .setPlaceholder('Escolha seu emprego')
            .addOptions(selectOptions);

        const actionRow = new ActionRowBuilder().addComponents(selectMenu);

        container.addActionRowComponents(actionRow);
    } else {
        container.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                `> 🔒 Você ainda não possui nenhum emprego liberado.`
            )
        );
    }

    container
        .addSeparatorComponents(criarLinha())
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                `${ctx.guild.name} • Sistema de Empregos`
            )
        );

    return container;
}

async function executarComando(ctx) {
    const dados = obterUsuario(ctx.guild.id, ctx.user.id);
    const info = calcularNivel(dados.xp || 0);
    const nivel = info.nivel;

    const empregosLiberados = empregos.filter(emprego => nivel >= emprego.nivel);
    const container = criarContainer(ctx, dados, nivel);

    const resposta = await ctx.reply({
        components: [container],
        flags: MessageFlags.IsComponentsV2
    });

    if (!resposta || empregosLiberados.length === 0) return;

    const collector = resposta.createMessageComponentCollector({
        componentType: ComponentType.StringSelect,
        time: 120000
    });

    collector.on('collect', async interacao => {
        if (interacao.customId !== `emprego_select_${ctx.user.id}`) return;

        if (interacao.user.id !== ctx.user.id) {
            return interacao.reply({
                content: '❌ Apenas quem usou o comando pode escolher um emprego nesse menu.',
                flags: MessageFlags.Ephemeral
            });
        }

        const empregoId = interacao.values[0];
        const empregoEscolhido = empregos.find(emprego => emprego.id.toString() === empregoId);

        if (!empregoEscolhido) {
            return interacao.reply({
                content: '❌ Esse emprego não foi encontrado.',
                flags: MessageFlags.Ephemeral
            });
        }

        const dadosAtualizados = obterUsuario(ctx.guild.id, ctx.user.id);
        const nivelAtual = calcularNivel(dadosAtualizados.xp || 0).nivel;

        if (nivelAtual < empregoEscolhido.nivel) {
            return interacao.reply({
                content: `🔒 Você precisa ser nível **${empregoEscolhido.nivel}** para escolher esse emprego.`,
                flags: MessageFlags.Ephemeral
            });
        }

        const salvou = await salvarEmprego(
            ctx.guild.id,
            ctx.user.id,
            dadosAtualizados,
            empregoEscolhido.id
        );

        if (!salvou) {
            return interacao.reply({
                content: '❌ Não encontrei uma função para salvar o emprego no `economia.js`. Exporte `salvarUsuario` ou `definirEmprego`.',
                flags: MessageFlags.Ephemeral
            });
        }

        const novosDados = obterUsuario(ctx.guild.id, ctx.user.id);
        novosDados.emprego = empregoEscolhido.id;

        const novoNivel = calcularNivel(novosDados.xp || 0).nivel;
        const novoContainer = criarContainer(ctx, novosDados, novoNivel);

        await interacao.update({
            components: [novoContainer],
            flags: MessageFlags.IsComponentsV2
        });

        return interacao.followUp({
            content: `${E.Sucess || '✅'} Você agora trabalha como **${empregoEscolhido.nome}**.`,
            flags: MessageFlags.Ephemeral
        });
    });
}

module.exports = {
    nome: 'empregos',

    data: new SlashCommandBuilder()
        .setName('empregos')
        .setDescription('Mostra a lista de empregos.'),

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