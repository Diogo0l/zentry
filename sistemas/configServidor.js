const fs = require('fs');
const path = require('path');

const caminho = path.join(__dirname, '..', 'database', 'configServidores.json');

function garantirArquivo() {
    const pasta = path.dirname(caminho);

    if (!fs.existsSync(pasta)) {
        fs.mkdirSync(pasta, { recursive: true });
    }

    if (!fs.existsSync(caminho)) {
        fs.writeFileSync(caminho, JSON.stringify({}, null, 4));
    }
}

function lerTudo() {
    garantirArquivo();

    try {
        return JSON.parse(fs.readFileSync(caminho, 'utf8'));
    } catch {
        return {};
    }
}

function salvarTudo(db) {
    garantirArquivo();
    fs.writeFileSync(caminho, JSON.stringify(db, null, 4));
}

function modeloConfig() {
    return {
        prefixo: '!',
        autorole: null,
        xpAtivo: false
    };
}

function obterConfig(guildId) {
    const db = lerTudo();

    if (!db[guildId]) {
        db[guildId] = modeloConfig();
        salvarTudo(db);
        return db[guildId];
    }

    const configAtualizada = {
        ...modeloConfig(),
        ...db[guildId]
    };

    db[guildId] = configAtualizada;
    salvarTudo(db);

    return configAtualizada;
}

function salvarConfig(guildId, novaConfig) {
    const db = lerTudo();

    db[guildId] = {
        ...obterConfig(guildId),
        ...novaConfig
    };

    salvarTudo(db);
}

module.exports = {
    obterConfig,
    salvarConfig
};