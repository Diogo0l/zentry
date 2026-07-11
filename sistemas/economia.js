const fs = require('fs');
const path = require('path');
const { EmbedBuilder } = require('discord.js');

const caminho = path.join(__dirname, '..', 'database', 'economia.json');

function garantirBanco() {
    const pasta = path.dirname(caminho);
    if (!fs.existsSync(pasta)) fs.mkdirSync(pasta, { recursive: true });
    if (!fs.existsSync(caminho)) fs.writeFileSync(caminho, JSON.stringify({}, null, 4));
}

function lerBanco() {
    garantirBanco();

    try {
        const conteudo = fs.readFileSync(caminho, 'utf8').trim();
        if (!conteudo) return {};
        return JSON.parse(conteudo);
    } catch {
        fs.writeFileSync(caminho, JSON.stringify({}, null, 4));
        return {};
    }
}

function salvarBanco(db) {
    garantirBanco();
    fs.writeFileSync(caminho, JSON.stringify(db, null, 4));
}

function modeloUsuario() {
    return {
        carteira: 0,
        banco: 0,
        divida: 0,
        xp: 0,
        emprego: null,
        titulo: null,
        corPerfil: 'padrao',
        background: 'padrao',
        backgroundPersonalizado: null,
        backgrounds: {
            padrao: true
        },
        pet: null,
        inventario: {},
        cooldowns: {},
        investimentos: {
            carteira: {
                zent: 0,
                zent_preco_medio: 0,
                btc: 0,
                btc_preco_medio: 0,
                zec: 0,
                zec_preco_medio: 0
            },
            renda_fixa: {
                cdb: {
                    valor: 0,
                    vencimento: 0
                },
                tesouro: {
                    valor: 0,
                    vencimento: 0
                }
            }
        }
    };
}

function normalizarUsuario(dados = {}) {
    const modelo = modeloUsuario();

    const investimentos = {
        carteira: {
            ...modelo.investimentos.carteira,
            ...(dados.investimentos?.carteira || {})
        },
        renda_fixa: {
            ...modelo.investimentos.renda_fixa,
            ...(dados.investimentos?.renda_fixa || {})
        }
    };

    // Garantir que todos os campos de investimentos sejam numéricos
    investimentos.carteira.zent = Number(investimentos.carteira.zent || 0);
    investimentos.carteira.zent_preco_medio = Number(investimentos.carteira.zent_preco_medio || 0);
    investimentos.carteira.btc = Number(investimentos.carteira.btc || 0);
    investimentos.carteira.btc_preco_medio = Number(investimentos.carteira.btc_preco_medio || 0);
    investimentos.carteira.zec = Number(investimentos.carteira.zec || 0);
    investimentos.carteira.zec_preco_medio = Number(investimentos.carteira.zec_preco_medio || 0);

    if (investimentos.renda_fixa.cdb) {
        investimentos.renda_fixa.cdb.valor = Number(investimentos.renda_fixa.cdb.valor || 0);
        investimentos.renda_fixa.cdb.vencimento = Number(investimentos.renda_fixa.cdb.vencimento || 0);
    }
    if (investimentos.renda_fixa.tesouro) {
        investimentos.renda_fixa.tesouro.valor = Number(investimentos.renda_fixa.tesouro.valor || 0);
        investimentos.renda_fixa.tesouro.vencimento = Number(investimentos.renda_fixa.tesouro.vencimento || 0);
    }

    return {
        ...modelo,
        ...dados,
        carteira: Number(dados.carteira || 0),
        banco: Number(dados.banco || 0),
        divida: Number(dados.divida || 0),
        xp: Number(dados.xp || 0),
        inventario: dados.inventario && typeof dados.inventario === 'object' ? dados.inventario : {},
        cooldowns: dados.cooldowns && typeof dados.cooldowns === 'object' ? dados.cooldowns : {},
        investimentos
    };
}

function resolverUserId(...args) {
    // Compatível com os dois formatos:
    // obterUsuario(userId)
    // obterUsuario(guildId, userId)
    return String(args.length >= 2 ? args[1] : args[0]);
}

function obterUsuario(...args) {
    const userId = resolverUserId(...args);
    const db = lerBanco();

    if (!db[userId]) {
        db[userId] = modeloUsuario();
    } else {
        db[userId] = normalizarUsuario(db[userId]);
    }

    salvarBanco(db);
    return db[userId];
}

function salvarUsuario(...args) {
    // Compatível com:
    // salvarUsuario(userId, dados)
    // salvarUsuario(guildId, userId, dados)
    const userId = String(args.length >= 3 ? args[1] : args[0]);
    const dados = args.length >= 3 ? args[2] : args[1];

    const db = lerBanco();
    db[userId] = normalizarUsuario(dados);
    salvarBanco(db);
}

function resetarBanco() {
    salvarBanco({});
}

function formatarNumero(numero) {
    return numero
        .toString()
        .match(/^-?\d+(?:\.\d{0,2})?/)[0]
        .replace(/\.00$/, '');
}

function formatarMoedas(valor) {
    valor = Number(valor || 0);

    if (valor >= 1_000_000_000_000_000_000) {
        const numero = formatarNumero(valor / 1_000_000_000_000_000_000);
        return `${numero} ${valor >= 2_000_000_000_000_000_000 ? 'quintilhões' : 'quintilhão'}`;
    }

    if (valor >= 1_000_000_000_000_000) {
        const numero = formatarNumero(valor / 1_000_000_000_000_000);
        return `${numero} ${valor >= 2_000_000_000_000_000 ? 'quadrilhões' : 'quadrilhão'}`;
    }

    if (valor >= 1_000_000_000_000) {
        const numero = formatarNumero(valor / 1_000_000_000_000);
        return `${numero} ${valor >= 2_000_000_000_000 ? 'trilhões' : 'trilhão'}`;
    }

    if (valor >= 1_000_000_000) {
        const numero = formatarNumero(valor / 1_000_000_000);
        return `${numero} ${valor >= 2_000_000_000 ? 'bilhões' : 'bilhão'}`;
    }

    if (valor >= 1_000_000) {
        const numero = formatarNumero(valor / 1_000_000);
        return `${numero} ${valor >= 2_000_000 ? 'milhões' : 'milhão'}`;
    }

    if (valor >= 1_000) {
        const numero = formatarNumero(valor / 1_000);
        return `${numero} mil`;
    }

    return valor.toLocaleString('pt-BR');
}

function numeroAleatorio(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function lerQuantia(valor, maximo) {
    if (!valor) return null;

    valor = String(valor).toLowerCase().replace(',', '.');

    if (['tudo', 'all'].includes(valor)) return maximo;

    const unidades = {
        k: 1_000,
        m: 1_000_000,
        b: 1_000_000_000,
        t: 1_000_000_000_000,
        q: 1_000_000_000_000_000
    };

    const match = valor.match(/^(\d+(\.\d+)?)(k|m|b|t|q)?$/);

    if (!match) return null;

    const numero = parseFloat(match[1]);
    const unidade = match[3];
    const total = Math.floor(numero * (unidades[unidade] || 1));

    if (!Number.isFinite(total) || total <= 0) return null;

    return total;
}

function ranking() {
    const db = lerBanco();

    return Object.entries(db)
        .map(([id, dados]) => ({
            id,
            total: (dados.carteira || 0) + (dados.banco || 0)
        }))
        .filter(item => item.total > 0)
        .sort((a, b) => b.total - a.total);
}

function rankingXP() {
    const db = lerBanco();

    return Object.entries(db)
        .map(([id, dados]) => ({
            id,
            xp: dados.xp || 0,
            dados
        }))
        .filter(item => item.xp > 0)
        .sort((a, b) => b.xp - a.xp);
}

function embedErro(titulo, descricao) {
    return new EmbedBuilder()
        .setColor('#ED4245')
        .setTitle(titulo)
        .setDescription(descricao)
        .setTimestamp();
}

function embedAviso(titulo, descricao) {
    return new EmbedBuilder()
        .setColor('#FAA61A')
        .setTitle(titulo)
        .setDescription(descricao)
        .setTimestamp();
}

const loja = [
    { id: 'picareta', tipo: 'item', nome: 'Picareta de Ferro', emoji: '⛏️', preco: 2500, descricao: 'Obrigatória para futuros comandos de mineração.' },
    { id: 'vara', tipo: 'item', nome: 'Vara de Pesca', emoji: '🎣', preco: 3000, descricao: 'Obrigatória para futuros comandos de pesca.' },
    { id: 'arma', tipo: 'item', nome: 'Arma', emoji: '🔫', preco: 7500, descricao: 'Obrigatória para usar o comando .roubar.' },

    { id: 'racao', tipo: 'alimento', nome: 'Ração', emoji: '🥣', preco: 250, fome: 20, felicidade: 5, descricao: 'Recupera um pouco da fome do pet.' },
    { id: 'carne', tipo: 'alimento', nome: 'Carne', emoji: '🥩', preco: 1500, fome: 30, felicidade: 15, descricao: 'Uma refeição forte para pets.' },
    { id: 'petisco', tipo: 'alimento', nome: 'Petisco Gourmet', emoji: '🦴', preco: 3500, fome: 45, felicidade: 40, descricao: 'Um petisco premium que deixa qualquer pet extremamente feliz.' },
    { id: 'banquete', tipo: 'alimento', nome: 'Banquete Divino', emoji: '🍱', preco: 500000, fome: 100, felicidade: 100, descricao: 'Comida extremamente cara que recupera tudo.' },

    { id: 'rara_dono', tipo: 'insignia', nome: 'Insígnia Rara do Dono', emoji: '🌟', preco: 0, descricao: 'Insígnia rara concedida apenas pelo dono do bot.', exclusiva: true }
];

const backgroundsPerfil = [
    {
        id: 'padrao',
        nome: 'Roxo Padrão',
        cor: '#9B59B6',
        preco: 0,
        descricao: 'Background padrão do perfil.'
    },
    {
        id: 'vermelho',
        nome: 'Vermelho Rubi',
        cor: '#ED4245',
        preco: 5000,
        descricao: 'Um fundo vermelho forte e elegante.'
    },
    {
        id: 'preto',
        nome: 'Preto Ônix',
        cor: '#111111',
        preco: 10000,
        descricao: 'Um fundo escuro, premium e discreto.'
    },
    {
        id: 'azul',
        nome: 'Azul Safira',
        cor: '#5865F2',
        preco: 7500,
        descricao: 'Um fundo azul moderno e tecnológico.'
    },
    {
        id: 'verde',
        nome: 'Verde Esmeralda',
        cor: '#57F287',
        preco: 7500,
        descricao: 'Um fundo verde vivo e raro.'
    },
    {
        id: 'amarelo',
        nome: 'Amarelo Dourado',
        cor: '#F1C40F',
        preco: 12500,
        descricao: 'Um fundo amarelo dourado de alto destaque.'
    }
];

const empregos = [
    {
        id: 'entregador',
        nome: 'Entregador Iniciante',
        emoji: '📦',
        nivel: 0,
        min: 50,
        max: 120,
        xp: 120,
        descricao: 'Um emprego simples para começar sua jornada.'
    },
    {
        id: 'garcom',
        nome: 'Garçom',
        emoji: '🍽️',
        nivel: 2,
        min: 120,
        max: 250,
        xp: 180,
        descricao: 'Atenda clientes e ganhe um dinheiro melhor.'
    },
    {
        id: 'mecanico',
        nome: 'Mecânico',
        emoji: '🔧',
        nivel: 5,
        min: 300,
        max: 600,
        xp: 250,
        descricao: 'Conserte veículos e aumente seus ganhos.'
    },
    {
        id: 'programador',
        nome: 'Programador',
        emoji: '💻',
        nivel: 10,
        min: 800,
        max: 1500,
        xp: 400,
        descricao: 'Crie sistemas e ganhe como profissional.'
    },
    {
        id: 'empresario',
        nome: 'Empresário',
        emoji: '🏢',
        nivel: 18,
        min: 2000,
        max: 4500,
        xp: 650,
        descricao: 'Administre negócios e lucre alto.'
    },
    {
        id: 'investidor',
        nome: 'Investidor',
        emoji: '📈',
        nivel: 30,
        min: 6000,
        max: 12000,
        xp: 900,
        descricao: 'Faça grandes investimentos e aumente seu patrimônio.'
    },
    {
        id: 'magnata',
        nome: 'Magnata Global',
        emoji: '🌍',
        nivel: 50,
        min: 25000,
        max: 60000,
        xp: 1400,
        descricao: 'Um emprego de elite para usuários muito avançados.'
    },
    {
        id: 'ceo',
        nome: 'CEO Supremo',
        emoji: '👑',
        nivel: 80,
        min: 100000,
        max: 250000,
        xp: 2200,
        descricao: 'O topo absoluto do mercado financeiro.'
    }
];

function xpNecessario(level) {
    if (level >= 100) return Infinity;
    const grupo = Math.floor(level / 10);
    return 500 + (grupo * 100);
}

function calcularNivel(xpTotal) {
    let nivel = 0;
    let xpAtual = Number(xpTotal || 0);

    while (nivel < 100) {
        const necessario = xpNecessario(nivel);
        if (xpAtual < necessario) break;
        xpAtual -= necessario;
        nivel++;
    }

    return {
        nivel,
        xpAtual,
        xpNecessario: nivel >= 100 ? 0 : xpNecessario(nivel),
        xpRestante: nivel >= 100 ? 0 : xpNecessario(nivel) - xpAtual
    };
}

module.exports = {
    obterUsuario,
    salvarUsuario,
    resetarBanco,
    formatarMoedas,
    numeroAleatorio,
    lerQuantia,
    ranking,
    rankingXP,
    embedErro,
    embedAviso,
    loja,
    backgroundsPerfil,
    empregos,
    xpNecessario,
    calcularNivel
};
