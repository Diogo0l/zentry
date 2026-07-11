const {
    SlashCommandBuilder,
    ContainerBuilder,
    TextDisplayBuilder,
    SeparatorBuilder,
    MessageFlags,
    SeparatorSpacingSize
} = require('discord.js');

const E = require('../sistemas/emojis');

const {
    obterUsuario,
    salvarUsuario,
    calcularNivel
} = require('../sistemas/economia');

const COR_PADRAO = 0x9B59B6;
const COR_SUCESSO = 0x57F287;
const COR_ERRO = 0xED4245;
const COR_AVISO = 0xFAA61A;

function criarLinha() {
    return new SeparatorBuilder()
        .setSpacing(SeparatorSpacingSize.Small)
        .setDivider(true);
}

function xpTotalParaNivel(nivelDesejado) {
    let xp = 0;

    for (let nivel = 0; nivel < nivelDesejado; nivel++) {
        const grupo = Math.floor(nivel / 10);
        xp += 500 + (grupo * 100);
    }

    return xp;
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

async function executarComando({ guild, autor, usuario, nivel, reply }) {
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

    if (!usuario || isNaN(nivel)) {
        return reply(
            criarPainel({
                cor: COR_AVISO,
                titulo: `## ${E.icons_warning || '⚠️'} Uso incorreto`,
                descricao:
`> **Como usar:** \`.setlvl @usuário nível\`
> **Exemplo:** \`.setlvl @Diogo 10\`

> O nível precisa estar entre \`0\` e \`100\`.`
            })
        );
    }

    if (nivel < 0 || nivel > 100) {
        return reply(
            criarPainel({
                cor: COR_ERRO,
                titulo: `## ${E.error || '❌'} Nível inválido`,
                descricao: `> O nível deve estar entre \`0\` e \`100\`.`
            })
        );
    }

    const dados = obterUsuario(guild.id, usuario.id);

    dados.xp = xpTotalParaNivel(nivel);

    salvarUsuario(guild.id, usuario.id, dados);

    const info = calcularNivel(dados.xp);

    return reply(
        criarPainel({
            cor: COR_SUCESSO,
            titulo: `## ${E.Sucess || '✅'} Nível definido`,
            descricao:
`> **Usuário:** ${usuario}
> **Novo nível:** \`${info.nivel}\`
> **XP total:** \`${dados.xp.toLocaleString('pt-BR')}\``,
            rodape: `${guild.name} • Alterado por ${autor.tag}`
        })
    );
}

module.exports = {
    nome: 'setlvl',

    data: new SlashCommandBuilder()
        .setName('setlvl')
        .setDescription('Define o nível de um usuário. Apenas dono.')
        .addUserOption(option =>
            option
                .setName('usuario')
                .setDescription('Usuário que terá o nível definido.')
                .setRequired(true)
        )
        .addIntegerOption(option =>
            option
                .setName('nivel')
                .setDescription('Nível entre 0 e 100.')
                .setMinValue(0)
                .setMaxValue(100)
                .setRequired(true)
        ),

    async executarPrefixo(mensagem, args) {
        return executarComando({
            guild: mensagem.guild,
            autor: mensagem.author,
            usuario: mensagem.mentions.users.first(),
            nivel: parseInt(args[1]),
            reply: payload => mensagem.reply(payload)
        });
    },

    async executarSlash(interacao) {
        return executarComando({
            guild: interacao.guild,
            autor: interacao.user,
            usuario: interacao.options.getUser('usuario'),
            nivel: interacao.options.getInteger('nivel'),
            reply: payload => interacao.reply(payload)
        });
    },

    async executar(mensagem, args) {
        return this.executarPrefixo(mensagem, args);
    }
};