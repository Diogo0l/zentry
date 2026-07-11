const {
    AttachmentBuilder,
    SlashCommandBuilder,
    ActionRowBuilder,
    StringSelectMenuBuilder,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle
} = require('discord.js');

const { createCanvas, loadImage } = require('canvas');
const fs = require('fs');
const path = require('path');

const {
    obterUsuario,
    salvarUsuario,
    formatarMoedas,
    calcularNivel,
    backgroundsPerfil
} = require('../sistemas/economia');

let TEMA = '#9B59B6';

function hexToRgb(hex) {
    hex = String(hex || '#9B59B6').replace('#', '');

    if (hex.length === 3) {
        hex = hex.split('').map(c => c + c).join('');
    }

    const num = parseInt(hex, 16);

    return {
        r: (num >> 16) & 255,
        g: (num >> 8) & 255,
        b: num & 255
    };
}

function rgba(hex, alpha = 1) {
    const { r, g, b } = hexToRgb(hex);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function misturar(hex1, hex2, peso = 0.5) {
    const a = hexToRgb(hex1);
    const b = hexToRgb(hex2);

    const r = Math.round(a.r * (1 - peso) + b.r * peso);
    const g = Math.round(a.g * (1 - peso) + b.g * peso);
    const bl = Math.round(a.b * (1 - peso) + b.b * peso);

    return `rgb(${r}, ${g}, ${bl})`;
}

function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
}

function fillRoundRect(ctx, x, y, w, h, r) {
    roundRect(ctx, x, y, w, h, r);
    ctx.fill();
}

function strokeRoundRect(ctx, x, y, w, h, r) {
    roundRect(ctx, x, y, w, h, r);
    ctx.stroke();
}

function text(ctx, value, x, y, size, color = '#FFFFFF', weight = 'normal', align = 'left') {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px Arial`;
    ctx.textAlign = align;
    ctx.fillText(String(value), x, y);
}

function fitFont(ctx, value, maxWidth, startSize = 76, minSize = 22, weight = 'bold') {
    let size = startSize;

    while (size > minSize) {
        ctx.font = `${weight} ${size}px Arial`;

        if (ctx.measureText(String(value)).width <= maxWidth) {
            return `${weight} ${size}px Arial`;
        }

        size--;
    }

    return `${weight} ${minSize}px Arial`;
}

function drawFitText(ctx, value, x, y, maxWidth, startSize = 29, color = '#FFFFFF', weight = 'normal') {
    ctx.fillStyle = color;
    ctx.font = fitFont(ctx, value, maxWidth, startSize, 18, weight);
    ctx.textAlign = 'left';
    ctx.fillText(String(value), x, y);
}

function glow(ctx, color = TEMA, blur = 16) {
    ctx.shadowColor = color;
    ctx.shadowBlur = blur;
}

function noGlow(ctx) {
    ctx.shadowBlur = 0;
}

function iconTag(ctx, x, y, s, color = '#FFFFFF') {
    ctx.save();

    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = s * 0.075;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.beginPath();
    ctx.moveTo(x + s * 0.18, y + s * 0.22);
    ctx.lineTo(x + s * 0.58, y + s * 0.12);
    ctx.quadraticCurveTo(x + s * 0.68, y + s * 0.1, x + s * 0.76, y + s * 0.18);
    ctx.lineTo(x + s * 0.92, y + s * 0.34);
    ctx.quadraticCurveTo(x + s, y + s * 0.42, x + s * 0.92, y + s * 0.52);
    ctx.lineTo(x + s * 0.52, y + s * 0.92);
    ctx.quadraticCurveTo(x + s * 0.43, y + s, x + s * 0.34, y + s * 0.92);
    ctx.lineTo(x + s * 0.18, y + s * 0.76);
    ctx.quadraticCurveTo(x + s * 0.1, y + s * 0.68, x + s * 0.12, y + s * 0.58);
    ctx.closePath();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x + s * 0.57, y + s * 0.31, s * 0.075, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
}

function iconBadge(ctx, x, y, s, color = '#FFFFFF') {
    ctx.save();

    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = s * 0.07;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const cx = x + s * 0.5;

    ctx.beginPath();
    ctx.moveTo(cx, y + s * 0.08);
    ctx.quadraticCurveTo(x + s * 0.76, y + s * 0.16, x + s * 0.83, y + s * 0.36);
    ctx.quadraticCurveTo(x + s * 0.88, y + s * 0.57, cx, y + s * 0.78);
    ctx.quadraticCurveTo(x + s * 0.12, y + s * 0.57, x + s * 0.17, y + s * 0.36);
    ctx.quadraticCurveTo(x + s * 0.24, y + s * 0.16, cx, y + s * 0.08);
    ctx.closePath();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx - s * 0.12, y + s * 0.42);
    ctx.lineTo(cx - s * 0.02, y + s * 0.53);
    ctx.lineTo(cx + s * 0.16, y + s * 0.32);
    ctx.stroke();

    ctx.restore();
}

function iconWallet(ctx, x, y, s, color = '#FFFFFF') {
    ctx.save();

    ctx.strokeStyle = color;
    ctx.lineWidth = s * 0.08;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.beginPath();
    ctx.roundRect(x, y + s * 0.2, s * 0.9, s * 0.62, s * 0.12);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x + s * 0.08, y + s * 0.22);
    ctx.lineTo(x + s * 0.65, y + s * 0.05);
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(x + s * 0.52, y + s * 0.38, s * 0.34, s * 0.22, s * 0.08);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x + s * 0.65, y + s * 0.49, s * 0.025, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();

    ctx.restore();
}

function iconBank(ctx, x, y, s, color = '#FFFFFF') {
    ctx.save();

    ctx.strokeStyle = color;
    ctx.lineWidth = s * 0.06;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.beginPath();
    ctx.moveTo(x + s * 0.08, y + s * 0.38);
    ctx.lineTo(x + s * 0.5, y + s * 0.12);
    ctx.lineTo(x + s * 0.92, y + s * 0.38);
    ctx.closePath();
    ctx.stroke();

    for (let i = 0; i < 4; i++) {
        const px = x + s * (0.2 + i * 0.2);
        ctx.beginPath();
        ctx.moveTo(px, y + s * 0.45);
        ctx.lineTo(px, y + s * 0.78);
        ctx.stroke();
    }

    ctx.beginPath();
    ctx.moveTo(x + s * 0.12, y + s * 0.84);
    ctx.lineTo(x + s * 0.88, y + s * 0.84);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x + s * 0.05, y + s * 0.95);
    ctx.lineTo(x + s * 0.95, y + s * 0.95);
    ctx.stroke();

    ctx.restore();
}

function iconTrophy(ctx, x, y, s, color = '#FFFFFF') {
    ctx.save();

    ctx.strokeStyle = color;
    ctx.lineWidth = s * 0.07;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.beginPath();
    ctx.roundRect(x + s * 0.28, y + s * 0.12, s * 0.44, s * 0.35, s * 0.05);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x + s * 0.23, y + s * 0.25, s * 0.15, Math.PI * 0.5, Math.PI * 1.5);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x + s * 0.77, y + s * 0.25, s * 0.15, Math.PI * 1.5, Math.PI * 0.5);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x + s * 0.5, y + s * 0.47);
    ctx.lineTo(x + s * 0.5, y + s * 0.72);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x + s * 0.35, y + s * 0.75);
    ctx.lineTo(x + s * 0.65, y + s * 0.75);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x + s * 0.25, y + s * 0.9);
    ctx.lineTo(x + s * 0.75, y + s * 0.9);
    ctx.stroke();

    ctx.restore();
}

function iconStar(ctx, x, y, s, color = '#FFFFFF') {
    ctx.save();

    ctx.strokeStyle = color;
    ctx.lineWidth = s * 0.07;
    ctx.lineJoin = 'round';

    ctx.beginPath();

    for (let i = 0; i < 10; i++) {
        const a = Math.PI * 2 * i / 10 - Math.PI / 2;
        const r = i % 2 === 0 ? s * 0.48 : s * 0.2;
        const px = x + s / 2 + Math.cos(a) * r;
        const py = y + s / 2 + Math.sin(a) * r;

        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
    }

    ctx.closePath();
    ctx.stroke();

    ctx.restore();
}

function iconSparkle(ctx, x, y, s, color = '#FFFFFF') {
    ctx.save();

    ctx.fillStyle = color;

    ctx.beginPath();
    ctx.moveTo(x + s * 0.5, y);
    ctx.lineTo(x + s * 0.62, y + s * 0.38);
    ctx.lineTo(x + s, y + s * 0.5);
    ctx.lineTo(x + s * 0.62, y + s * 0.62);
    ctx.lineTo(x + s * 0.5, y + s);
    ctx.lineTo(x + s * 0.38, y + s * 0.62);
    ctx.lineTo(x, y + s * 0.5);
    ctx.lineTo(x + s * 0.38, y + s * 0.38);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
}

function iconMedal(ctx, x, y, s, color = '#FFFFFF') {
    ctx.save();

    ctx.strokeStyle = color;
    ctx.lineWidth = s * 0.07;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.beginPath();
    ctx.arc(x + s * 0.5, y + s * 0.38, s * 0.22, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x + s * 0.38, y + s * 0.57);
    ctx.lineTo(x + s * 0.28, y + s * 0.9);
    ctx.lineTo(x + s * 0.5, y + s * 0.75);
    ctx.lineTo(x + s * 0.72, y + s * 0.9);
    ctx.lineTo(x + s * 0.62, y + s * 0.57);
    ctx.stroke();

    ctx.restore();
}

function drawIconTile(ctx, x, y, size, iconFn) {
    ctx.fillStyle = rgba(TEMA, 0.78);
    fillRoundRect(ctx, x, y, size, size, 14);

    ctx.strokeStyle = rgba(TEMA, 0.35);
    ctx.lineWidth = 1.2;
    strokeRoundRect(ctx, x, y, size, size, 14);

    glow(ctx, rgba(TEMA, 0.75), 8);
    iconFn(ctx, x + size * 0.22, y + size * 0.22, size * 0.56, '#FFFFFF');
    noGlow(ctx);
}

function drawSmallIconText(ctx, iconFn, label, value, x, y) {
    glow(ctx, rgba(TEMA, 0.55), 5);
    iconFn(ctx, x, y - 27, 30, '#FFFFFF');
    noGlow(ctx);

    text(ctx, label, x + 46, y, 30, TEMA, 'bold');

    const labelWidth = ctx.measureText(label).width;
    drawFitText(ctx, value, x + 46 + labelWidth + 8, y, 530 - labelWidth, 30, '#FFFFFF');
}

function drawLine(ctx, iconFn, content, x, y, maxWidth = 260) {
    iconFn(ctx, x, y - 29, 32, '#FFFFFF');
    drawFitText(ctx, content, x + 54, y, maxWidth, 29, '#FFFFFF');
}

function drawCard(ctx, x, y, w, h, title, iconFn, lines) {
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
    fillRoundRect(ctx, x, y, w, h, 26);
    ctx.restore();

    ctx.strokeStyle = rgba(TEMA, 0.28);
    ctx.lineWidth = 1.3;
    strokeRoundRect(ctx, x, y, w, h, 26);

    drawIconTile(ctx, x + 24, y + 22, 78, iconFn);
    text(ctx, title, x + 122, y + 72, 34, '#FFFFFF', 'bold');

    let lineY = y + 152;

    for (const line of lines) {
        drawLine(ctx, line.icon, line.text, x + 30, lineY, w - 100);
        lineY += 68;
    }
}

function procurarArquivoBadge(possiveisNomes) {
    for (const nome of possiveisNomes) {
        const caminho = path.join(__dirname, '..', 'assets', nome);

        if (fs.existsSync(caminho)) {
            return caminho;
        }
    }

    return null;
}

async function obterBadgesDiscord(usuario) {
    const flags = await usuario.fetchFlags().catch(() => null);
    const badges = [];

    const donos = process.env.DONO_ID?.split(',').map(id => id.trim()) || [];

    if (donos.includes(usuario.id)) {
        const arquivoDeveloper = procurarArquivoBadge([
            'owner.png'
        ]);

        if (arquivoDeveloper) {
            badges.push({
                nome: 'Owner',
                arquivo: arquivoDeveloper
            });
        }
    }

    if (!flags) return badges;

    const badgesPossiveis = [
        {
            flag: 'HypeSquadOnlineHouse1',
            nome: 'HypeSquad Bravery',
            arquivos: ['bravery.png', 'hypesquad_bravery.png', 'hypesquad-bravery.png']
        },
        {
            flag: 'HypeSquadOnlineHouse2',
            nome: 'HypeSquad Brilliance',
            arquivos: ['brilliance.png']
        },
        {
            flag: 'HypeSquadOnlineHouse3',
            nome: 'HypeSquad Balance',
            arquivos: ['balance.png', 'hypesquad_balance.png', 'hypesquad-balance.png']
        },
        {
            flag: 'PremiumEarlySupporter',
            nome: 'Early Supporter',
            arquivos: ['early_supporter.png', 'earlysupporter.png', 'early-supporter.png']
        },
        {
            flag: 'BugHunterLevel1',
            nome: 'Bug Hunter 1',
            arquivos: ['bug_hunter_1.png', 'bughunter1.png', 'bug-hunter-1.png']
        },
        {
            flag: 'BugHunterLevel2',
            nome: 'Bug Hunter 2',
            arquivos: ['bug_hunter_2.png', 'bughunter2.png', 'bug-hunter-2.png']
        },
        {
            flag: 'Hypesquad',
            nome: 'HypeSquad Events',
            arquivos: ['hypesquad_events.png', 'hypesquad.png', 'hypesquad-events.png']
        },
        {
            flag: 'Partner',
            nome: 'Partner',
            arquivos: ['partner.png', 'partnered_server_owner.png', 'partnered.png']
        }
    ];

    for (const badge of badgesPossiveis) {
        if (!flags.has(badge.flag)) continue;

        const arquivo = procurarArquivoBadge(badge.arquivos);

        if (arquivo) {
            badges.push({
                nome: badge.nome,
                arquivo
            });
        }
    }

    return badges.slice(0, 9);
}

async function drawDiscordBadges(ctx, badges, startX, startY) {
    const slotSize = 92;
    const gapX = 24;
    const gapY = 24;

    for (let i = 0; i < 9; i++) {
        const col = i % 3;
        const row = Math.floor(i / 3);

        const x = startX + col * (slotSize + gapX);
        const y = startY + row * (slotSize + gapY);

        ctx.fillStyle = 'rgba(0, 0, 0, 0.26)';
        fillRoundRect(ctx, x, y, slotSize, slotSize, 16);

        ctx.strokeStyle = rgba(TEMA, 0.22);
        ctx.lineWidth = 1.1;
        strokeRoundRect(ctx, x, y, slotSize, slotSize, 16);

        if (!badges[i]) continue;

        try {
            const img = await loadImage(badges[i].arquivo);

            ctx.save();
            glow(ctx, rgba(TEMA, 0.38), 8);
            ctx.drawImage(img, x + 16, y + 16, slotSize - 32, slotSize - 32);
            ctx.restore();
            noGlow(ctx);
        } catch { }
    }
}

async function desenharBackgroundPersonalizado(ctx, canvas, caminhoImagem, corBase) {
    if (!caminhoImagem || !fs.existsSync(caminhoImagem)) {
        return false;
    }

    try {
        const imagem = await loadImage(caminhoImagem);

        const canvasRatio = canvas.width / canvas.height;
        const imgRatio = imagem.width / imagem.height;

        let drawWidth;
        let drawHeight;
        let drawX;
        let drawY;

        if (imgRatio > canvasRatio) {
            drawHeight = canvas.height;
            drawWidth = imagem.width * (canvas.height / imagem.height);
            drawX = (canvas.width - drawWidth) / 2;
            drawY = 0;
        } else {
            drawWidth = canvas.width;
            drawHeight = imagem.height * (canvas.width / imagem.width);
            drawX = 0;
            drawY = (canvas.height - drawHeight) / 2;
        }

        ctx.drawImage(imagem, drawX, drawY, drawWidth, drawHeight);

        const overlay = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
        overlay.addColorStop(0, 'rgba(0, 0, 0, 0.28)');
        overlay.addColorStop(0.5, 'rgba(0, 0, 0, 0.16)');
        overlay.addColorStop(1, 'rgba(0, 0, 0, 0.34)');

        ctx.fillStyle = overlay;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.fillStyle = rgba(corBase, 0.07);
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        return true;
    } catch (erro) {
        console.error('Erro ao carregar background personalizado:', erro);
        return false;
    }
}

function obterFundosDisponiveis(dados) {
    const listaFundos = Array.isArray(backgroundsPerfil) && backgroundsPerfil.length
        ? backgroundsPerfil
        : [
            {
                id: 'padrao',
                nome: 'Roxo Padrão',
                cor: '#9B59B6'
            }
        ];

    if (!dados.backgrounds) dados.backgrounds = { padrao: true };
    if (!dados.backgrounds.padrao) dados.backgrounds.padrao = true;

    return listaFundos.filter(bg => dados.backgrounds[bg.id]);

    if (dados.backgroundPersonalizado) {
        fundos.push({
            id: 'personalizado',
            nome: 'Personalizado',
            cor: '#9B59B6'
        });
    }

    return fundos;
}

function criarMenuPerfil(usuarioId, desativado = false) {
    const menu = new StringSelectMenuBuilder()
        .setCustomId(`perfil_menu_${usuarioId}`)
        .setPlaceholder('Personalizar perfil')
        .setMinValues(1)
        .setMaxValues(1)
        .setDisabled(desativado)
        .addOptions([
            {
                label: 'Customizar cor',
                description: 'Alterar a cor principal do perfil',
                value: 'customizar_cor',
                emoji: '🎨'
            },
            {
                label: 'Alterar título',
                description: 'Alterar o título exibido no perfil',
                value: 'alterar_titulo',
                emoji: '🏷️'
            }
        ]);

    return new ActionRowBuilder().addComponents(menu);
}

function criarMenuCores(usuarioId, dados, desativado = false) {
    const fundos = obterFundosDisponiveis(dados);

    const menu = new StringSelectMenuBuilder()
        .setCustomId(`perfil_cor_${usuarioId}`)
        .setPlaceholder('Escolha a cor do perfil')
        .setMinValues(1)
        .setMaxValues(1)
        .setDisabled(desativado);

    menu.addOptions([
        {
            label: 'Voltar ao menu',
            description: 'Voltar para as opções de personalização',
            value: 'voltar_menu',
            emoji: '↩️'
        },
        ...fundos.map(bg => ({
            label: bg.nome,
            description: bg.id === 'personalizado' ? 'Background enviado por imagem' : `Cor ${bg.cor}`,
            value: bg.id,
            default: dados.corPerfil === bg.id
        }))
    ]);

    return new ActionRowBuilder().addComponents(menu);
}

function criarMenuCores(usuarioId, dados, desativado = false) {
    const fundos = obterFundosDisponiveis(dados).slice(0, 24);

    const menu = new StringSelectMenuBuilder()
        .setCustomId(`perfil_cor_${usuarioId}`)
        .setPlaceholder('Escolha a cor do perfil')
        .setMinValues(1)
        .setMaxValues(1)
        .setDisabled(desativado);

    menu.addOptions([
        {
            label: 'Voltar ao menu',
            description: 'Voltar para as opções de personalização',
            value: 'voltar_menu',
            emoji: '↩️'
        },
        ...fundos.map(bg => ({
            label: bg.nome,
            description: bg.id === 'personalizado' ? 'Background enviado por imagem' : `Cor ${bg.cor}`,
            value: bg.id,
            default: dados.corPerfil === bg.id
        }))
    ]);

    return new ActionRowBuilder().addComponents(menu);
}

async function gerarPerfil(base, usuario) {
    const membro = await base.guild.members.fetch(usuario.id).catch(() => null);
    const dados = obterUsuario(usuario.id);

    if (!dados.background) dados.background = 'padrao';
    if (!dados.backgrounds) dados.backgrounds = { padrao: true };
    if (!dados.backgrounds.padrao) dados.backgrounds.padrao = true;

    salvarUsuario(usuario.id, dados);

    const listaFundos = Array.isArray(backgroundsPerfil) && backgroundsPerfil.length
        ? backgroundsPerfil
        : [
            {
                id: 'padrao',
                nome: 'Roxo Padrão',
                cor: '#9B59B6'
            }
        ];

    if (!dados.corPerfil) dados.corPerfil = 'padrao';

    const corAtual =
        listaFundos.find(bg => bg.id === dados.corPerfil) ||
        listaFundos.find(bg => bg.id === 'padrao') ||
        listaFundos[0];

    const corBase = corAtual?.cor || '#9B59B6';

    TEMA = corBase;

    const xpInfo = calcularNivel(dados.xp || 0);

    const canvas = createCanvas(1680, 945);
    const ctx = canvas.getContext('2d');

    const usouPersonalizado = dados.background === 'personalizado'
        ? await desenharBackgroundPersonalizado(ctx, canvas, dados.backgroundPersonalizado, corBase)
        : false;

    if (!usouPersonalizado) {
        const backgroundAtual =
            listaFundos.find(bg => bg.id === dados.background) ||
            listaFundos.find(bg => bg.id === 'padrao') ||
            listaFundos[0];

        const corFundo = backgroundAtual?.cor || corBase;

        const bg = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
        bg.addColorStop(0, misturar(corFundo, '#000000', 0.82));
        bg.addColorStop(0.45, misturar(corFundo, '#000000', 0.38));
        bg.addColorStop(1, misturar(corFundo, '#000000', 0.88));

        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    const nomePerfil = membro?.displayName || usuario.username;
    const carteira = dados.carteira || 0;
    const banco = dados.banco || 0;
    const total = carteira + banco;

    let status = 'Começando';

    if (total >= 1_000_000_000) status = 'Magnata Supremo';
    else if (total >= 1_000_000) status = 'Milionário';
    else if (total >= 100_000) status = 'Rico em ascensão';
    else if (total >= 10_000) status = 'Investidor iniciante';

    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    fillRoundRect(ctx, 42, 92, 1596, 726, 38);
    ctx.restore();

    ctx.strokeStyle = rgba(corBase, 0.38);
    ctx.lineWidth = 2;
    strokeRoundRect(ctx, 42, 92, 1596, 726, 38);

    const avatar = await loadImage(usuario.displayAvatarURL({ extension: 'png', size: 512 }));

    ctx.save();
    glow(ctx, rgba(corBase, 0.8), 18);
    ctx.fillStyle = corBase;
    ctx.beginPath();
    ctx.arc(220, 272, 147, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.arc(220, 272, 133, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(avatar, 87, 139, 266, 266);
    ctx.restore();

    ctx.font = fitFont(ctx, nomePerfil, 690, 78);
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'left';
    ctx.fillText(nomePerfil, 416, 205);

    drawSmallIconText(ctx, iconTag, 'Título:', dados.titulo || 'Nenhum', 418, 277);
    drawSmallIconText(ctx, iconBadge, 'Status:', status, 418, 337);

    drawCard(ctx, 380, 392, 382, 250, 'Economia', iconWallet, [
        {
            icon: iconWallet,
            text: `Carteira: ${formatarMoedas(carteira)}`
        },
        {
            icon: iconBank,
            text: `Banco: ${formatarMoedas(banco)}`
        }
    ]);

    drawCard(ctx, 804, 392, 382, 250, 'Evolução', iconStar, [
        {
            icon: iconTrophy,
            text: `Nível: ${xpInfo.nivel}/100`
        },
        {
            icon: iconSparkle,
            text: `XP: ${xpInfo.xpAtual}/${xpInfo.xpNecessario}`
        }
    ]);

    text(ctx, 'Progresso de XP', 78, 688, 33, '#FFFFFF');

    ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
    fillRoundRect(ctx, 66, 708, 1110, 84, 24);

    ctx.strokeStyle = rgba(corBase, 0.20);
    ctx.lineWidth = 1.3;
    strokeRoundRect(ctx, 66, 708, 1110, 84, 24);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    fillRoundRect(ctx, 88, 727, 1068, 46, 12);

    const porcentagem = xpInfo.nivel >= 100
        ? 1
        : Math.max(0, Math.min(xpInfo.xpAtual / xpInfo.xpNecessario, 1));

    const xpWidth = Math.max(12, 1068 * porcentagem);

    const xpGradient = ctx.createLinearGradient(88, 727, 88 + xpWidth, 727);
    xpGradient.addColorStop(0, misturar(corBase, '#FFFFFF', 0.05));
    xpGradient.addColorStop(1, misturar(corBase, '#FFFFFF', 0.35));

    ctx.save();
    glow(ctx, rgba(corBase, 0.28), 8);
    ctx.fillStyle = xpGradient;
    fillRoundRect(ctx, 88, 727, xpWidth, 46, 12);
    ctx.restore();

    text(ctx, `${xpInfo.xpAtual} / ${xpInfo.xpNecessario} XP`, 622, 760, 28, '#FFFFFF', 'normal', 'center');

    const badgePanelX = 1198;
    const badgePanelY = 145;
    const badgePanelW = 380;
    const badgePanelH = 635;

    ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
    fillRoundRect(ctx, badgePanelX, badgePanelY, badgePanelW, badgePanelH, 28);

    ctx.strokeStyle = rgba(corBase, 0.24);
    ctx.lineWidth = 1.4;
    strokeRoundRect(ctx, badgePanelX, badgePanelY, badgePanelW, badgePanelH, 28);

    drawIconTile(ctx, badgePanelX + 24, badgePanelY + 28, 55, iconMedal);
    text(ctx, 'Badges', badgePanelX + 96, badgePanelY + 66, 34, '#FFFFFF', 'bold');

    const badgesDiscord = await obterBadgesDiscord(usuario);

    await drawDiscordBadges(ctx, badgesDiscord, badgePanelX + 30, badgePanelY + 105);

    if (!badgesDiscord.length) {
        text(ctx, 'Nenhuma badge', badgePanelX + badgePanelW / 2, badgePanelY + 410, 26, 'rgba(255,255,255,0.70)', 'normal', 'center');
        text(ctx, 'encontrada', badgePanelX + badgePanelW / 2, badgePanelY + 448, 24, 'rgba(255,255,255,0.48)', 'normal', 'center');
    }

    return new AttachmentBuilder(canvas.toBuffer('image/png'), {
        name: 'perfil.png'
    });
}

async function enviarPerfilComMenu(ctx, usuario) {
    const dados = obterUsuario(usuario.id);

    if (!dados.background) dados.background = 'padrao';
    if (!dados.backgrounds) dados.backgrounds = { padrao: true };
    if (!dados.backgrounds.padrao) dados.backgrounds.padrao = true;

    salvarUsuario(usuario.id, dados);

    const arquivo = await gerarPerfil({ guild: ctx.guild }, usuario);

    const resposta = await ctx.reply({
        files: [arquivo],
        components: [
            criarMenuPerfil(usuario.id)
        ]
    });

    const coletor = resposta.createMessageComponentCollector({
        time: 5 * 60 * 1000
    });

    coletor.on('collect', async interacao => {
        if (interacao.user.id !== usuario.id) {
            return interacao.reply({
                content: '❌ Apenas o dono deste perfil pode personalizar.',
                ephemeral: true
            });
        }

        const valorSelecionado = interacao.values[0];

        if (interacao.customId === `perfil_menu_${usuario.id}`) {
            if (valorSelecionado === 'customizar_cor') {
                const dadosAtualizados = obterUsuario(usuario.id);

                if (!dadosAtualizados.backgrounds) dadosAtualizados.backgrounds = { padrao: true };
                if (!dadosAtualizados.backgrounds.padrao) dadosAtualizados.backgrounds.padrao = true;

                return interacao.update({
                    components: [
                        criarMenuCores(usuario.id, dadosAtualizados)
                    ]
                });
            }

            if (valorSelecionado === 'alterar_titulo') {
                const dadosAtualizados = obterUsuario(usuario.id);

                const modalId = `perfil_titulo_${usuario.id}_${Date.now()}`;

                const modal = new ModalBuilder()
                    .setCustomId(modalId)
                    .setTitle('Alterar título do perfil');

                const inputTitulo = new TextInputBuilder()
                    .setCustomId('novo_titulo')
                    .setLabel('Novo título')
                    .setPlaceholder('Ex: Magnata Supremo')
                    .setStyle(TextInputStyle.Short)
                    .setRequired(false)
                    .setMaxLength(32)
                    .setValue(dadosAtualizados.titulo || '');

                const row = new ActionRowBuilder().addComponents(inputTitulo);

                modal.addComponents(row);

                await interacao.showModal(modal);

                const modalInteracao = await interacao.awaitModalSubmit({
                    time: 60 * 1000,
                    filter: i => i.customId === modalId && i.user.id === usuario.id
                }).catch(() => null);

                if (!modalInteracao) return;

                const novoTitulo = modalInteracao.fields
                    .getTextInputValue('novo_titulo')
                    .trim();

                dadosAtualizados.titulo = novoTitulo || 'Nenhum';

                salvarUsuario(usuario.id, dadosAtualizados);

                const novoArquivo = await gerarPerfil({ guild: ctx.guild }, usuario);

                await modalInteracao.deferUpdate();

                return resposta.edit({
                    files: [novoArquivo],
                    components: [
                        criarMenuPerfil(usuario.id)
                    ]
                });
            }
        }

        if (interacao.customId === `perfil_cor_${usuario.id}`) {
            if (valorSelecionado === 'voltar_menu') {
                return interacao.update({
                    components: [
                        criarMenuPerfil(usuario.id)
                    ]
                });
            }

            const novaCor = valorSelecionado;
            const dadosAtualizados = obterUsuario(usuario.id);

            if (!dadosAtualizados.backgrounds) dadosAtualizados.backgrounds = { padrao: true };
            if (!dadosAtualizados.backgrounds.padrao) dadosAtualizados.backgrounds.padrao = true;

            if (!dadosAtualizados.backgrounds[novaCor]) {
                return interacao.reply({
                    content: '❌ Você ainda não possui essa cor.',
                    ephemeral: true
                });
            }

            if (novaCor === 'personalizado' && !dadosAtualizados.backgroundPersonalizado) {
                return interacao.reply({
                    content: '❌ Você ainda não possui um background personalizado.',
                    ephemeral: true
                });
            }

            dadosAtualizados.corPerfil = novaCor;
            dadosAtualizados.background = novaCor;

            salvarUsuario(usuario.id, dadosAtualizados);

            const novoArquivo = await gerarPerfil({ guild: ctx.guild }, usuario);

            return interacao.update({
                files: [novoArquivo],
                components: [
                    criarMenuCores(usuario.id, dadosAtualizados)
                ]
            });
        }
    });

    coletor.on('end', async () => {
        resposta.edit({
            components: [
                criarMenuPerfil(usuario.id, true)
            ]
        }).catch(() => { });
    });
}

module.exports = {
    nome: 'perfil',

    data: new SlashCommandBuilder()
        .setName('perfil')
        .setDescription('Mostra o perfil de um usuário.')
        .addUserOption(option =>
            option
                .setName('usuario')
                .setDescription('Usuário para ver o perfil.')
                .setRequired(false)
        ),

    async executarPrefixo(mensagem, args) {
        let usuario = mensagem.mentions.users.first();

        if (!usuario && args[0]) {
            const id = args[0].replace(/[<@!>]/g, '');
            usuario = await mensagem.client.users.fetch(id).catch(() => null);
        }

        if (!usuario) usuario = mensagem.author;

        return enviarPerfilComMenu({
            guild: mensagem.guild,
            user: mensagem.author,
            reply: payload => mensagem.reply(payload)
        }, usuario);
    },

    async executarSlash(interacao) {
        await interacao.deferReply();

        const usuario = interacao.options.getUser('usuario') || interacao.user;

        return enviarPerfilComMenu({
            guild: interacao.guild,
            user: interacao.user,
            reply: payload => interacao.editReply(payload)
        }, usuario);
    },

    async executar(mensagem, args) {
        return this.executarPrefixo(mensagem, args);
    }
};