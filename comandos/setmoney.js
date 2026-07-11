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

const COR_SUCESSO = 0x57F287;
const COR_ERRO = 0xED4245;
const COR_AVISO = 0xFAA61A;

function criarLinha() {
    return new SeparatorBuilder()
        .setSpacing(SeparatorSpacingSize.Small)
        .setDivider(true);
}

function converterQuantia(valor) {
    if (!valor) return null;

    valor = valor.toLowerCase().replace(',', '.');

    const multiplicadores = {
        k: 1_000,
        m: 1_000_000,
        b: 1_000_000_000,
        t: 1_000_000_000_000,
        q: 1_000_000_000_000_000,
        qi: 1_000_000_000_000_000_000
    };

    const match = valor.match(/^(\d+(\.\d+)?)([kmbtq])?$/);

    if (!match) return null;

    const numero = parseFloat(match[1]);
    const sufixo = match[3];

    return Math.floor(numero * (multiplicadores[sufixo] || 1));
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

async function executarComando({ guild, autor, usuario, valor, reply }) {
    const donos = process.env.DONO_ID?.split(',').map(id => id.trim()) || [];

    if (!donos.includes(autor.id)) {
        return reply(
            criarPainel({
                cor: COR_ERRO,
                titulo: `## ${E.error || '❌'} Permissão negada`,
                descricao: `> Apenas o dono do bot pode usar este comando.`
            })
        );
    }

    const quantia = converterQuantia(valor);

    if (!usuario || quantia === null || quantia < 0) {
        return reply(
            criarPainel({
                cor: COR_AVISO,
                titulo: `## ${E.icons_warning || '⚠️'} Uso incorreto`,
                descricao:
`> **Como usar:** \`.setmoney @usuário quantia\`
> **Exemplo:** \`.setmoney @Diogo 1m\`

> Você pode usar valores como \`500k\`, \`1m\`, \`2b\`, \`5t\`.`
            })
        );
    }

    const dados = obterUsuario(guild.id, usuario.id);

    dados.carteira = quantia;

    salvarUsuario(guild.id, usuario.id, dados);

    return reply(
        criarPainel({
            cor: COR_SUCESSO,
            titulo: `## ${E.Sucess || '✅'} Dinheiro definido`,
            descricao:
`> **Usuário:** ${usuario}
> **Nova carteira:** \`R$${formatarMoedas(quantia)}\``,
            rodape: `${guild.name} • Alterado por ${autor.tag}`
        })
    );
}

module.exports = {
    nome: 'setmoney',

    data: new SlashCommandBuilder()
        .setName('setmoney')
        .setDescription('Define o dinheiro da carteira de um usuário. Apenas dono.')
        .addUserOption(option =>
            option
                .setName('usuario')
                .setDescription('Usuário que receberá o valor.')
                .setRequired(true)
        )
        .addStringOption(option =>
            option
                .setName('quantia')
                .setDescription('Valor. Exemplo: 500k, 1m, 2b.')
                .setRequired(true)
        ),

    async executarPrefixo(mensagem, args) {
        return executarComando({
            guild: mensagem.guild,
            autor: mensagem.author,
            usuario: mensagem.mentions.users.first(),
            valor: args[1],
            reply: payload => mensagem.reply(payload)
        });
    },

    async executarSlash(interacao) {
        return executarComando({
            guild: interacao.guild,
            autor: interacao.user,
            usuario: interacao.options.getUser('usuario'),
            valor: interacao.options.getString('quantia'),
            reply: payload => interacao.reply(payload)
        });
    },

    async executar(mensagem, args) {
        return this.executarPrefixo(mensagem, args);
    }
};