const {
    SlashCommandBuilder,
    ContainerBuilder,
    TextDisplayBuilder,
    SeparatorBuilder,
    MessageFlags,
    SeparatorSpacingSize
} = require('discord.js');

const {
    obterUsuario,
    salvarUsuario,
    formatarMoedas
} = require('../sistemas/economia');

const E = require('../sistemas/emojis');

const COR_PADRAO = 0x9B59B6;
const COR_ERRO = 0xED4245;
const COR_AVISO = 0xFAA61A;

function criarLinha() {
    return new SeparatorBuilder()
        .setSpacing(SeparatorSpacingSize.Small)
        .setDivider(true);
}

function converterQuantia(valor) {
    if (!valor) return null;

    valor = String(valor).toLowerCase().replace(',', '.');

    const multiplicadores = {
        k: 1_000,
        m: 1_000_000,
        b: 1_000_000_000,
        t: 1_000_000_000_000,
        q: 1_000_000_000_000_000
    };

    const match = valor.match(/^(\d+(\.\d+)?)([kmbtq])?$/);

    if (!match) return null;

    return Math.floor(parseFloat(match[1]) * (multiplicadores[match[3]] || 1));
}

function criarPainel({ cor, titulo, descricao, rodape }) {
    const container = new ContainerBuilder()
        .setAccentColor(cor)
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(titulo)
        )
        .addSeparatorComponents(criarLinha())
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(descricao)
        );

    if (rodape) {
        container
            .addSeparatorComponents(criarLinha())
            .addTextDisplayComponents(
                new TextDisplayBuilder().setContent(rodape)
            );
    }

    return {
        components: [container],
        flags: MessageFlags.IsComponentsV2
    };
}

async function executarComando(ctx, usuario, quantiaTexto) {
    const donos = process.env.DONO_ID?.split(',').map(id => id.trim()) || [];

    if (!donos.includes(ctx.user.id)) {
        return ctx.reply(
            criarPainel({
                cor: COR_ERRO,
                titulo: `## ${E.error || '❌'} Permissão negada`,
                descricao: `> Apenas o dono do bot pode usar este comando.`
            })
        );
    }

    const quantia = converterQuantia(quantiaTexto);

    if (!usuario || quantia === null || quantia <= 0) {
        return ctx.reply(
            criarPainel({
                cor: COR_AVISO,
                titulo: `## ${E.icons_warning || '⚠️'} Uso incorreto`,
                descricao:
`> **Como usar:** \`.removemoney @usuário quantia\`
> **Exemplo:** \`.removemoney @Diogo 500k\`
> **Exemplo:** \`.removemoney @Diogo 1m\`

> No slash, use **/removemoney usuario quantia**.`
            })
        );
    }

    const dados = obterUsuario(ctx.guild.id, usuario.id);

    const antes = dados.carteira || 0;
    dados.carteira = Math.max(0, antes - quantia);

    salvarUsuario(ctx.guild.id, usuario.id, dados);

    return ctx.reply(
        criarPainel({
            cor: COR_PADRAO,
            titulo: `## ${E.wallet || '💰'} Dinheiro removido`,
            descricao:
`> **Usuário:** ${usuario}
> **Antes:** \`R$${formatarMoedas(antes)}\`
> **Quantia removida:** \`R$${formatarMoedas(quantia)}\`
> **Carteira atual:** \`R$${formatarMoedas(dados.carteira)}\``,
            rodape: `Alterado por ${ctx.user.tag}`
        })
    );
}

module.exports = {
    nome: 'removemoney',

    data: new SlashCommandBuilder()
        .setName('removemoney')
        .setDescription('Remove dinheiro da carteira de um usuário.')
        .addUserOption(option =>
            option
                .setName('usuario')
                .setDescription('Usuário que perderá dinheiro.')
                .setRequired(true)
        )
        .addStringOption(option =>
            option
                .setName('quantia')
                .setDescription('Quantia para remover. Ex: 500k, 1m, 2b.')
                .setRequired(true)
        ),

    async executarPrefixo(mensagem, args) {
        return executarComando({
            guild: mensagem.guild,
            user: mensagem.author,
            reply: payload => mensagem.reply(payload)
        }, mensagem.mentions.users.first(), args[1]);
    },

    async executarSlash(interacao) {
        return executarComando({
            guild: interacao.guild,
            user: interacao.user,
            reply: payload => interacao.reply(payload)
        }, interacao.options.getUser('usuario'), interacao.options.getString('quantia'));
    },

    async executar(mensagem, args) {
        return this.executarPrefixo(mensagem, args);
    }
};