const fs = require('fs');
const path = require('path');
const { REST, Routes } = require('discord.js');
require('dotenv').config();

const comandos = [];
const pastaComandos = path.join(__dirname, 'comandos');
const arquivosComandos = fs.readdirSync(pastaComandos).filter(arquivo => arquivo.endsWith('.js'));

for (const arquivo of arquivosComandos) {
    const comando = require(path.join(pastaComandos, arquivo));

    if (comando.data) {
        comandos.push(comando.data.toJSON());
        console.log(`✅ Slash carregado: ${comando.data.name}`);
    }
}

const token = process.env.TOKEN;
const clientId = process.env.CLIENT_ID || process.env.APPLICATION_ID;

if (!token) {
    console.error('❌ TOKEN não encontrado no .env');
    process.exit(1);
}

if (!clientId) {
    console.error('❌ CLIENT_ID não encontrado no .env');
    process.exit(1);
}

const rest = new REST({ version: '10' }).setToken(token);

(async () => {
    try {
        console.log(`🔄 Registrando ${comandos.length} comandos slash globais...`);

        await rest.put(
            Routes.applicationCommands(clientId),
            { body: comandos }
        );

        console.log('✅ Comandos slash globais registrados com sucesso.');
        console.log('ℹ️ Comandos globais podem demorar alguns minutos para aparecer em todos os servidores.');
    } catch (erro) {
        console.error('❌ Erro ao registrar comandos globais:');
        console.error(erro);
    }
})();
