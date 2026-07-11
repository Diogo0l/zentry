const {
    SlashCommandBuilder,
    ChannelType,
    ContainerBuilder,
    TextDisplayBuilder,
    SeparatorBuilder,
    MessageFlags,
    SeparatorSpacingSize
} = require('discord.js');

const E = require('../sistemas/emojis');

const COR_PADRAO = 0x9B59B6;
const COR_SUCESSO = 0x57F287;
const COR_ERRO = 0xED4245;
const COR_AVISO = 0xFAA61A;

function criarLinha() {
    return new SeparatorBuilder()
        .setSpacing(SeparatorSpacingSize.Small)
        .setDivider(true);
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

function dividirTexto(texto, limite = 3500) {
    const paginas = [];

    while (texto.length > 0) {
        paginas.push(texto.slice(0, limite));
        texto = texto.slice(limite);
    }

    return paginas;
}

async function executarComando({ client, autor, canal, reply }) {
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

    await reply(
        criarPainel({
            cor: COR_AVISO,
            titulo: `## ${E.folder || '🌐'} Servidores do Bot`,
            descricao: `> Procurando servidores e gerando convites...`
        })
    );

    let texto = '';
    const guilds = [...client.guilds.cache.values()];

    for (const guild of guilds) {
        let convite = 'Sem permissão';

        try {
            const canais = guild.channels.cache.filter(c =>
                c.type === ChannelType.GuildText &&
                c.permissionsFor(guild.members.me)?.has('CreateInstantInvite')
            );

            const canalConvite = canais.first();

            if (canalConvite) {
                const invite = await canalConvite.createInvite({
                    maxAge: 0,
                    maxUses: 0,
                    unique: false,
                    reason: 'Painel do dono do bot'
                });

                convite = invite.url;
            }
        } catch {}

        texto +=
`### ${guild.name}

> **ID:** \`${guild.id}\`
> **Membros:** \`${guild.memberCount}\`
> **Convite:** ${convite}

`;
    }

    if (!texto) {
        texto = '> Nenhum servidor encontrado.';
    }

    const paginas = dividirTexto(texto);

    for (let i = 0; i < paginas.length; i++) {
        const painelDM = criarPainel({
            cor: COR_PADRAO,
            titulo: `## ${E.folder || '🌐'} Servidores do Bot (${i + 1}/${paginas.length})`,
            descricao: paginas[i],
            rodape: `Total de servidores: ${guilds.length}`
        });

        await autor.send(painelDM);
    }

    return canal.send(
        criarPainel({
            cor: COR_SUCESSO,
            titulo: `## ${E.Sucess || '✅'} Lista enviada`,
            descricao: `> A lista de servidores foi enviada na sua DM.`
        })
    ).catch(() => {});
}

module.exports = {
    nome: 'servidores',

    data: new SlashCommandBuilder()
        .setName('servidores')
        .setDescription('Envia na DM a lista de servidores do bot. Apenas dono.'),

    async executarPrefixo(mensagem) {
        return executarComando({
            client: mensagem.client,
            autor: mensagem.author,
            canal: mensagem.channel,
            reply: payload => mensagem.reply(payload)
        });
    },

    async executarSlash(interacao) {
        return executarComando({
            client: interacao.client,
            autor: interacao.user,
            canal: interacao.channel,
            reply: payload => interacao.reply(payload)
        });
    },

    async executar(mensagem, args) {
        return this.executarPrefixo(mensagem, args);
    }
};