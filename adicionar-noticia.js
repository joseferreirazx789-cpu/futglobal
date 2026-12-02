const fs = require('fs');
const path = require('path');
const readline = require('readline');
const { randomUUID } = require('crypto');

const arquivo = path.join(__dirname, 'data', 'noticias.json');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function perguntar(texto) {
  return new Promise(resolve => rl.question(texto, resolve));
}

async function iniciar() {
  try {
    const noticias = JSON.parse(fs.readFileSync(arquivo, 'utf8'));

    console.log('\n=== FUTGLOBAL | NOVA NOTÍCIA ===\n');

    const titulo = (await perguntar('Título: ')).trim();
    const categoria = (await perguntar('Categoria (Brasil, Europa, Libertadores, Mercado da Bola): ')).trim();
    const resumo = (await perguntar('Resumo: ')).trim();
    const conteudo = (await perguntar('Texto completo: ')).trim();
    const imagem = (await perguntar('URL HTTPS da imagem (ou ENTER para pular): ')).trim();

    const categorias = ['Brasil', 'Europa', 'Libertadores', 'Mercado da Bola'];

    if (!titulo || !resumo || !conteudo || !categorias.includes(categoria)) {
      throw new Error('Preencha título, resumo, conteúdo e uma categoria válida.');
    }

    if (imagem && (!imagem.startsWith('https://') || !URL.canParse(imagem))) {
      throw new Error('A imagem precisa ter uma URL HTTPS válida.');
    }

    noticias.unshift({
      id: randomUUID(),
      titulo,
      resumo,
      conteudo,
      categoria,
      imagem,
      data: new Date().toISOString()
    });

    fs.writeFileSync(arquivo, JSON.stringify(noticias, null, 2));

    console.log('\nNotícia cadastrada com sucesso!');
    console.log('Total de notícias: ' + noticias.length);
  } catch (erro) {
    console.log('\nErro: ' + erro.message);
  } finally {
    rl.close();
  }
}

iniciar();
