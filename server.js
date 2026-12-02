const express = require('express');
const helmet = require('helmet');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

const arquivoNoticias = path.join(__dirname, 'data', 'noticias.json');

app.use(express.json({ limit: '2mb' }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use(express.static(path.join(__dirname, 'public')));

if (!fs.existsSync(arquivoNoticias)) {
  fs.writeFileSync(arquivoNoticias, '[]');
}

app.get('/api/noticias', (req, res) => {
  try {
    const noticias = JSON.parse(
      fs.readFileSync(arquivoNoticias, 'utf8')
    );
    res.json(noticias);
  } catch {
    res.status(500).json({ erro: 'Erro ao carregar notícias.' });
  }
});

app.get('/api/status', (req, res) => {
  res.json({
    portal: 'FUTGLOBAL',
    status: 'online'
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log('================================');
  console.log(' FUTGLOBAL está funcionando!');
  console.log(` http://127.0.0.1:${PORT}`);
  console.log('================================');
});
