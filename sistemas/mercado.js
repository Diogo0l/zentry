const fs = require('fs');
const path = require('path');

const caminho = path.join(__dirname, '..', 'database', 'mercado.json');

// Definições de ativos e seus limites/volatilidade
const ATIVOS = {
    zent: {
        nome: 'ZentryCoin ($ZENT)',
        emoji: '🪙',
        min: 10,
        max: 500,
        volatilidade: 0.15, // Até 15% de oscilação por tick
        precoInicial: 125
    },
    btc: {
        nome: 'Bitcoin ($BTC)',
        emoji: '⚡',
        min: 1000,
        max: 20000,
        volatilidade: 0.05, // Até 5% de oscilação por tick
        precoInicial: 4500
    },
    zec: {
        nome: 'Zentry Corp ($ZEC)',
        emoji: '🏢',
        min: 1,
        max: 20,
        volatilidade: 0.015, // Até 1.5% de oscilação por tick
        precoInicial: 8.5
    }
};

const TICK_MS = 15 * 60 * 1000; // 15 minutos em ms

function garantirBanco() {
    const pasta = path.dirname(caminho);
    if (!fs.existsSync(pasta)) fs.mkdirSync(pasta, { recursive: true });

    if (!fs.existsSync(caminho)) {
        const valores = {};
        const historico = {};
        
        for (const [id, config] of Object.entries(ATIVOS)) {
            valores[id] = config.precoInicial;
            // Inicia com um histórico simulado de 10 ticks
            historico[id] = Array.from({ length: 10 }, (_, i) => {
                const variacao = (Math.random() - 0.5) * config.volatilidade * 2;
                return Math.max(config.min, Math.min(config.max, Math.round(config.precoInicial * (1 + variacao))));
            });
            historico[id].push(config.precoInicial);
        }

        const dataInicial = {
            valores,
            historico,
            ultimo_update: Date.now()
        };

        fs.writeFileSync(caminho, JSON.stringify(dataInicial, null, 4));
    }
}

function lerBanco() {
    garantirBanco();
    try {
        const conteudo = fs.readFileSync(caminho, 'utf8').trim();
        if (!conteudo) return null;
        return JSON.parse(conteudo);
    } catch {
        return null;
    }
}

function salvarBanco(db) {
    garantirBanco();
    fs.writeFileSync(caminho, JSON.stringify(db, null, 4));
}

// Atualiza os preços com base nos ticks passados desde o último update
function obterMercado() {
    let db = lerBanco();
    if (!db) return null;

    const agora = Date.now();
    const tempoDecorrido = agora - db.ultimo_update;
    const ticksPassados = Math.floor(tempoDecorrido / TICK_MS);

    if (ticksPassados >= 1) {
        // Limita a um máximo de 24 ticks (6 horas) para evitar grandes saltos de uma vez só
        const ticksParaSimular = Math.min(ticksPassados, 24);

        for (const [id, config] of Object.entries(ATIVOS)) {
            let precoAtual = db.valores[id];
            
            for (let i = 0; i < ticksParaSimular; i++) {
                // Força de reversão à média: quanto mais longe do centro, mais o preço é atraído de volta
                const centro = (config.min + config.max) / 2;
                const amplitude = (config.max - config.min) / 2;
                const desvio = (centro - precoAtual) / amplitude; // Varia de -1 (no topo) a +1 (no fundo)
                
                // Força de atração suave para o centro
                const forcaReversao = desvio * 0.05; 
                
                // Oscilação aleatória sem viés com a força de atração
                const tendencia = (Math.random() - 0.5) + forcaReversao;
                const mudancaPercentual = tendencia * config.volatilidade;
                
                precoAtual = precoAtual * (1 + mudancaPercentual);
                // Clampa o valor entre min e max
                precoAtual = Math.max(config.min, Math.min(config.max, precoAtual));
            }

            db.valores[id] = Math.round(precoAtual * 100) / 100;

            // Adiciona ao histórico e limita a 12 registros históricos
            if (!db.historico[id]) db.historico[id] = [];
            db.historico[id].push(db.valores[id]);
            if (db.historico[id].length > 12) {
                db.historico[id].shift();
            }
        }

        // Atualiza a marcação de tempo base
        db.ultimo_update = db.ultimo_update + (ticksPassados * TICK_MS);
        salvarBanco(db);
    }

    return db;
}

// Gera um mini gráfico sparkline em unicode
function gerarGrafico(historico) {
    if (!historico || historico.length === 0) return '';
    const caracteres = [' ', '▂', '▃', '▄', '▅', '▆', '▇', '█'];
    
    const min = Math.min(...historico);
    const max = Math.max(...historico);
    const amplitude = max - min;

    return historico.map(valor => {
        if (amplitude === 0) return caracteres[4]; // meio termo
        const index = Math.floor(((valor - min) / amplitude) * (caracteres.length - 1));
        return caracteres[index];
    }).join('');
}

module.exports = {
    ATIVOS,
    obterMercado,
    gerarGrafico
};
