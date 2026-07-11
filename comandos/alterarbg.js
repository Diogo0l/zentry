const {
    SlashCommandBuilder,
    AttachmentBuilder
} = require('discord.js');

const fs = require('fs');
const path = require('path');
const economia = require('../sistemas/economia');
const E = require('../sistemas/emojis');

const pastaBackgrounds = path.join(__dirname, '..', 'assets', 'backgrounds');

function garantirPasta() {
    if (!fs.existsSync(pastaBackgrounds)) {
        fs.mkdirSync(pastaBackgrounds, { recursive: true });
    }
}

function pegarExtensao(url, contentType) {
    if (contentType?.includes('png')) return 'png';
    if (contentType?.includes('jpeg') || contentType?.includes('jpg')) return 'jpg';
    if (contentType?.includes('webp')) return 'webp';
    if (contentType?.includes('gif')) return 'gif';

    const limpa = url.split('?')[0].toLowerCase();

    if (limpa.endsWith('.png')) return 'png';
    if (limpa.endsWith('.jpg') || limpa.endsWith('.jpeg')) return 'jpg';
    if (limpa.endsWith('.webp')) return 'webp';
    if (limpa.endsWith('.gif')) return 'gif';

    return null;
}

async function baixarImagem(url, userId) {
    garantirPasta();

    const resposta = await fetch(url);

    if (!resposta.ok) {
        throw new Error('Não foi possível baixar a imagem.');
    }

    const contentType = resposta.headers.get('content-type');
    const extensao = pegarExtensao(url, contentType);

    if (!extensao) {
        throw new Error('Formato de imagem inválido.');
    }

    const formatosPermitidos = ['png', 'jpg', 'webp', 'gif'];

    if (!formatosPermitidos.includes(extensao)) {
        throw new Error('Formato não permitido.');
    }

    const buffer = Buffer.from(await resposta.arrayBuffer());

    const limite = 10 * 1024 * 1024;

    if (buffer.length > limite) {
        throw new Error('A imagem é muito pesada. Use uma imagem de até 10MB.');
    }

    const nomeArquivo = `${userId}.${extensao}`;
    const caminhoFinal = path.join(pastaBackgrounds, nomeArquivo);

    const arquivosAntigos = fs.readdirSync(pastaBackgrounds)
        .filter(arquivo => arquivo.startsWith(`${userId}.`));

    for (const arquivo of arquivosAntigos) {
        fs.unlinkSync(path.join(pastaBackgrounds, arquivo));
    }

    fs.writeFileSync(caminhoFinal, buffer);

    return caminhoFinal;
}

async function executarComando(ctx, imagemURL) {
    if (!imagemURL) {
        return ctx.reply({
            content: `${E.icons_warning || '⚠️'} **| Envie uma imagem junto com o comando.**\n\nUse: \`.alterarbg\` + imagem anexada\nOu: \`/alterarbg imagem\``,
            ephemeral: true
        });
    }

    try {
        const caminhoImagem = await baixarImagem(imagemURL, ctx.user.id);

        const dados = economia.obterUsuario(ctx.user.id);

        dados.backgroundPersonalizado = caminhoImagem;
        dados.background = 'personalizado';

        if (!dados.backgrounds) dados.backgrounds = { padrao: true };
        dados.backgrounds.padrao = true;
        dados.backgrounds.personalizado = true;

        economia.salvarUsuario(ctx.user.id, dados);

        return ctx.reply({
            content: `${E.Sucess || '✅'} **| Background personalizado aplicado com sucesso!**\nUse \`.perfil\` ou \`/perfil\` para ver o novo fundo.`,
            ephemeral: ctx.isSlash ? true : undefined
        });

    } catch (erro) {
        console.error(erro);

        return ctx.reply({
            content: `${E.error || '❌'} **| Não consegui aplicar esse background.**\n${erro.message}`,
            ephemeral: true
        });
    }
}

module.exports = {
    nome: 'alterarbg',

    data: new SlashCommandBuilder()
        .setName('alterarbg')
        .setDescription('Altera o background do seu perfil usando uma imagem.')
        .addAttachmentOption(option =>
            option
                .setName('imagem')
                .setDescription('Imagem que será usada como fundo do perfil.')
                .setRequired(true)
        ),

    async executarPrefixo(mensagem) {
        const anexo = mensagem.attachments.first();

        return executarComando({
            guild: mensagem.guild,
            user: mensagem.author,
            isSlash: false,
            reply: payload => mensagem.reply(payload)
        }, anexo?.url);
    },

    async executarSlash(interacao) {
        const imagem = interacao.options.getAttachment('imagem');

        return executarComando({
            guild: interacao.guild,
            user: interacao.user,
            isSlash: true,
            reply: payload => interacao.reply(payload)
        }, imagem?.url);
    },

    async executar(mensagem, args) {
        return this.executarPrefixo(mensagem, args);
    }
};