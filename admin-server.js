require('dotenv').config();

const express = require('express');
const session = require('express-session');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = 3001;

const arquivo = path.join(__dirname, 'data', 'noticias.json');
const pastaUploads = path.join(__dirname, 'uploads');

fs.mkdirSync(pastaUploads, { recursive: true });

if (
  !process.env.SESSION_SECRET ||
  !process.env.ADMIN_EMAIL ||
  !process.env.ADMIN_PASSWORD_HASH
) {
  throw new Error('Configure o arquivo .env primeiro.');
}

const extensoes = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp'
};

const armazenamento = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, pastaUploads);
  },
  filename: (req, file, cb) => {
    cb(null, crypto.randomUUID() + extensoes[file.mimetype]);
  }
});

const upload = multer({
  storage: armazenamento,
  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 1
  },
  fileFilter: (req, file, cb) => {
    if (!extensoes[file.mimetype]) {
      return cb(new Error('Formato inválido. Use JPG, PNG ou WebP.'));
    }
    cb(null, true);
  }
});

app.use(helmet());
app.use(express.json({ limit: '10kb' }));

app.use(session({
  name: 'futglobal_admin',
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: false,
    sameSite: 'strict',
    maxAge: 2 * 60 * 60 * 1000
  }
}));

app.use('/css', express.static(path.join(__dirname, 'admin-panel/css')));
app.use('/js', express.static(path.join(__dirname, 'admin-panel/js')));
app.use('/uploads', express.static(pastaUploads));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'admin-panel/index.html'));
});

function proteger(req, res, next) {
  if (req.session.admin !== true) {
    return res.status(401).json({ erro: 'Acesso não autorizado.' });
  }
  next();
}

app.get('/dashboard', proteger, (req, res) => {
  res.sendFile(path.join(__dirname, 'admin-panel/dashboard.html'));
});

const limiteLogin = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false
});

app.post('/api/login', limiteLogin, async (req, res) => {
  const { email, senha } = req.body || {};

  if (typeof email !== 'string' || typeof senha !== 'string') {
    return res.status(400).json({ erro: 'Dados inválidos.' });
  }

  const emailCorreto =
    email.trim().toLowerCase() === process.env.ADMIN_EMAIL.trim().toLowerCase();

  const senhaCorreta = await bcrypt.compare(
    senha,
    process.env.ADMIN_PASSWORD_HASH
  );

  if (!emailCorreto || !senhaCorreta) {
    return res.status(401).json({ erro: 'E-mail ou senha incorretos.' });
  }

  req.session.regenerate(err => {
    if (err) return res.status(500).json({ erro: 'Erro na sessão.' });

    req.session.admin = true;
    res.json({ sucesso: true });
  });
});

app.get('/api/sessao', (req, res) => {
  res.json({ autenticado: req.session.admin === true });
});

app.get('/api/noticias', proteger, (req, res) => {
  try {
    res.json(JSON.parse(fs.readFileSync(arquivo, 'utf8')));
  } catch {
    res.status(500).json({ erro: 'Erro ao carregar notícias.' });
  }
});

app.post('/api/noticias', proteger, (req, res, next) => {
  upload.single('foto')(req, res, err => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({ erro: 'A imagem ultrapassa 10 MB.' });
      }
      return res.status(400).json({ erro: err.message });
    }
    next();
  });
}, (req, res) => {
  const { titulo, resumo, conteudo, categoria, imagem } = req.body || {};

  if (
    typeof titulo !== 'string' || !titulo.trim() ||
    titulo.length > 150 ||
    typeof resumo !== 'string' || resumo.length > 300 ||
    typeof conteudo !== 'string' || !conteudo.trim() ||
    conteudo.length > 20000 ||
    !['Brasil', 'Europa', 'Libertadores', 'Mercado da Bola'].includes(categoria)
  ) {
    if (req.file) fs.unlinkSync(req.file.path);
    return res.status(400).json({ erro: 'Confira os campos da notícia.' });
  }

  if (req.file && imagem) {
    fs.unlinkSync(req.file.path);
    return res.status(400).json({
      erro: 'Escolha uma foto ou um link, não os dois.'
    });
  }

  if (imagem && (
    typeof imagem !== 'string' ||
    !/^https:\/\/\S+$/i.test(imagem) ||
    imagem.length > 1000
  )) {
    if (req.file) fs.unlinkSync(req.file.path);
    return res.status(400).json({
      erro: 'Imagem deve ter um endereço HTTPS válido.'
    });
  }

  try {
    const noticias = JSON.parse(fs.readFileSync(arquivo, 'utf8'));

    const noticia = {
      id: crypto.randomUUID(),
      titulo: titulo.trim(),
      resumo: resumo.trim(),
      conteudo: conteudo.trim(),
      categoria,
      imagem: req.file
        ? '/uploads/' + req.file.filename
        : imagem || '',
      data: new Date().toISOString()
    };

    noticias.unshift(noticia);
    fs.writeFileSync(arquivo, JSON.stringify(noticias, null, 2));

    res.status(201).json({ sucesso: true, noticia });
  } catch {
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({
      erro: 'Não foi possível salvar a notícia.'
    });
  }
});

app.post('/api/logout', (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('futglobal_admin');
    res.json({ sucesso: true });
  });
});

app.listen(PORT, '127.0.0.1', () => {
  console.log('FUTGLOBAL ADMIN iniciado!');
  console.log(`http://127.0.0.1:${PORT}`);
});
