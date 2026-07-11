const {
    ContainerBuilder,
    TextDisplayBuilder,
    SeparatorBuilder,
    ActionRowBuilder,
    StringSelectMenuBuilder,
    SlashCommandBuilder,
    MessageFlags,
    SeparatorSpacingSize
} = require('discord.js');

const E = require('../sistemas/emojis');

const COR_PADRAO = 0x9B59B6;

function emojiObj(emoji) {
    if (!emoji) return undefined;

    const match = emoji.match(/^<(a?):([a-zA-Z0-9_]+):(\d+)>$/);

    if (!match) return emoji;

    return {
        animated: match[1] === 'a',
        name: match[2],
        id: match[3]
    };
}

function criarLinha() {
    return new SeparatorBuilder()
        .setSpacing(SeparatorSpacingSize.Small)
        .setDivider(true);
}

function criarMenu(categoriaAtual = 'inicio') {
    return new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
            .setCustomId('menu_help')
            .setPlaceholder('Selecione uma categoria')
            .setMinValues(1)
            .setMaxValues(1)
            .addOptions(
                {
                    label: 'Início',
                    description: 'Página principal do help',
                    value: 'inicio',
                    emoji: emojiObj(E.menu),
                    default: categoriaAtual === 'inicio'
                },
                {
                    label: 'Informações',
                    description: 'Comandos de informações gerais',
                    value: 'info',
                    emoji: emojiObj(E.info_info),
                    default: categoriaAtual === 'info'
                },
                {
                    label: 'Administração',
                    description: 'Comandos administrativos',
                    value: 'admin',
                    emoji: emojiObj(E.shield_white),
                    default: categoriaAtual === 'admin'
                },
                {
                    label: 'Economia',
                    description: 'Comandos de dinheiro e perfil',
                    value: 'economia',
                    emoji: emojiObj(E.white_money),
                    default: categoriaAtual === 'economia'
                },
                {
                    label: 'Investimentos',
                    description: 'Comandos de investimento',
                    value: 'investimento',
                    emoji: emojiObj(E.investimento),
                    default: categoriaAtual === 'investimento'
                },
                {
                    label: 'Loja',
                    description: 'Loja, inventário e insígnias',
                    value: 'loja',
                    emoji: emojiObj(E.cart_store),
                    default: categoriaAtual === 'loja'
                },
                {
                    label: 'Diversão e Extras',
                    description: 'Tradução, clima, calc e diversão',
                    value: 'diversao',
                    emoji: emojiObj(E.tada),
                    default: categoriaAtual === 'diversao'
                },
                {
                    label: 'Pets',
                    description: 'Adote e cuide de pets',
                    value: 'pets',
                    emoji: '🐾',
                    default: categoriaAtual === 'pets'
                }
            )
    );
}

function criarTextoCategoria(categoria, ctx) {
    const categorias = {
        inicio: {
            titulo: `${E.menu} Central de Comandos`,
            descricao:
`Olá, ${ctx.user}!

Bem-vindo à **Central de Comandos**. Escolha uma categoria no menu abaixo para visualizar os comandos disponíveis.

> **Prefixo padrão:** \`!\` Caso queira alterar o prefixo, use o comando \`/setprefix\` ou \`!setprefix\` (Administração).

> ${E.info_info} **Informações** — usuários, servidor e bot
> ${E.shield_white} **Administração** — gerenciamento do servidor
> ${E.white_money} **Economia** — dinheiro, perfil, trabalho e rankings
> ${E.investimento} **Investimentos** — cotações, carteira e aplicações financeiras
> ${E.cart_store} **Loja** — compras, inventário e insígnias
> ${E.tada} **Diversão e Extras** — jogos, apostas e utilidades
> 🐾 **Pets** — adoção, treino e alimentação`
        },

        info: {
            titulo: `${E.info_info} Categoria: Informações`,
            descricao:
`> **/userinfo** ou \`!userinfo [@usuário]\` — Informações de usuário
> **/serverinfo** ou \`!serverinfo\` — Informações do servidor
> **/avatar** ou \`!avatar [@usuário]\` — Mostra avatar
> **/botinfo** ou \`!botinfo\` — Informações do bot
> **/stats** ou \`!stats\` — Estatísticas gerais
> **/uptime** ou \`!uptime\` — Tempo online`
        },

        admin: {
            titulo: `${E.shield_white} Categoria: Administração`,
            descricao:
`> **/clear** ou \`!clear <1-100>\` — Limpa mensagens
> **/setprefix** ou \`!setprefix <prefixo>\` — Muda prefixo
> **/setautorole** ou \`!setautorole @cargo\` — Cargo automático
> **/setxp** ou \`!setxp\` — Liga ou desliga o sistema de xp do servidor`
        },

        economia: {
            titulo: `${E.white_money} Categoria: Economia`,
            descricao:
`> **/saldo** ou \`!saldo [@usuário]\` — Mostra saldo
> **/daily** ou \`!daily\` — Recompensa diária
> **/payday** ou \`!payday\` — Recompensa semanal
> **/work** ou \`!work\` — Trabalhar por moedas
> **/crime** ou \`!crime\` — Realiza uma ação criminosa
> **/depositar** ou \`!depositar <quantia>\` — Deposita dinheiro
> **/sacar** ou \`!sacar <quantia>\` — Saca dinheiro
> **/pagar** ou \`!pagar @usuário <quantia>\` — Transfere moedas
> **/rank** ou \`!rank\` — Ranking de riqueza
> **/perfil** ou \`!perfil [@usuário]\` — Perfil
> **/alterarbg** ou \`!alterarbg <imagem>\` — Altera imagem de fundo do perfil
> **/xp** ou \`!xp [@usuário]\` — Mostra XP e nível
> **/rankxp** ou \`!rankxp\` — Ranking de XP
> **/recompensas** ou \`!recompensas\` — Mostra cooldowns`
        },

        investimento: {
            titulo: `${E.investimento} Categoria: Investimento`,
            descricao:
`> **/investir cotacoes** ou \`!investir cotacoes\` — Mostra cotações atuais
> **/investir carteira** ou \`!investir carteira\` — Ver seus investimentos atuais
> **/investir comprar** ou \`!investir comprar <ativo> <quantidade>\` — Comprar cotas
> **/investir vender** ou \`!investir vender <ativo> <quantia>\` — Vender cotas
> **/investir cdb** ou \`!investir cdb <quantia>\` — Aplicar no CDB (+5% em 24h)
> **/investir tesouro** ou \`!investir tesouro <quantia>\` — Aplicar no Tesouro (+18% em 72h)
> **/investir resgatar** ou \`!investir resgatar\` — Resgatar aplicações finalizadas`
        },

        loja: {
            titulo: `${E.cart_store} Categoria: Loja`,
            descricao:
`> **/loja** ou \`!loja\` — Abre a loja
> **/loja-bg** ou \`!loja-bg\` — Loja de backgrounds para perfil
> **/inventario** ou \`!inventario [@usuário]\` — Mostra inventário`
        },

        diversao: {
            titulo: `${E.tada} Categoria: Diversão e Extras`,
            descricao:
`> **/apostar** ou \`!apostar <quantia>\` — Aposta moedas
> **/coinflip** ou \`!coinflip <cara/coroa> <quantia>\` — Cara ou coroa
> **/roubar** ou \`!roubar @usuário\` — Tenta roubar
> **/addemoji** ou \`!addemoji nome\` — Adiciona emoji ao servidor`
        },

        pets: {
            titulo: `🐾 Categoria: Pets`,
            descricao:
`> **/pets** ou \`!pets\` — Mostra os pets disponíveis
> **/adotar** ou \`!adotar <pet>\` — Adota um pet
> **/petinfo** ou \`!petinfo [@usuário]\` — Mostra o pet
> **/alimentar** ou \`!alimentar <comida>\` — Alimenta seu pet
> **/treinar** ou \`!treinar\` — Treina seu pet`
        }
    };

    return categorias[categoria] || categorias.inicio;
}

function criarPainelHelp(categoria = 'inicio', ctx) {
    const dados = criarTextoCategoria(categoria, ctx);

    const container = new ContainerBuilder()
        .setAccentColor(COR_PADRAO)
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`## ${dados.titulo}`)
        )
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                `> Comandos disponíveis neste módulo:`
            )
        )
        .addSeparatorComponents(criarLinha())
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(dados.descricao)
        )
        .addSeparatorComponents(criarLinha())
        .addActionRowComponents(criarMenu(categoria));

    return container;
}

async function enviarHelp(ctx) {
    const payload = {
        components: [criarPainelHelp('inicio', ctx)],
        flags: MessageFlags.IsComponentsV2
    };

    let resposta;

    if (ctx.isSlash) {
        resposta = await ctx.interacao.reply({
            ...payload,
            fetchReply: true
        });
    } else {
        resposta = await ctx.mensagem.reply(payload);
    }

    const coletor = resposta.createMessageComponentCollector();

    coletor.on('collect', async interacao => {
        if (interacao.user.id !== ctx.user.id) {
            return interacao.reply({
                content: `${E.error} **| Apenas quem usou o comando pode usar este menu.**`,
                ephemeral: true
            });
        }

        const categoria = interacao.values[0];

        await interacao.update({
            components: [criarPainelHelp(categoria, ctx)]
        });
    });
}

module.exports = {
    nome: 'help',

    data: new SlashCommandBuilder()
        .setName('help')
        .setDescription('Mostra a central de comandos.'),

    async executarPrefixo(mensagem) {
        return enviarHelp({
            mensagem,
            isSlash: false,
            user: mensagem.author,
            guild: mensagem.guild,
            client: mensagem.client
        });
    },

    async executarSlash(interacao) {
        return enviarHelp({
            interacao,
            isSlash: true,
            user: interacao.user,
            guild: interacao.guild,
            client: interacao.client
        });
    },

    async executar(mensagem, args) {
        return this.executarPrefixo(mensagem, args);
    }
};