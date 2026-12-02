const form = document.getElementById('noticia-form');
const campoFoto = document.getElementById('foto');
const campoImagem = document.getElementById('imagem');
const status = document.getElementById('status');
const publicacoes = document.getElementById('publicacoes');
const previa = document.getElementById('previa');

campoFoto.addEventListener('change', () => {
  const arquivo = campoFoto.files[0];

  if (!arquivo) {
    previa.style.display = 'none';
    return;
  }

  if (arquivo.size > 10 * 1024 * 1024) {
    alert('A imagem ultrapassa 10 MB.');
    campoFoto.value = '';
    previa.style.display = 'none';
    return;
  }

  previa.src = URL.createObjectURL(arquivo);
  previa.style.display = 'block';
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const dados = new FormData();

  dados.append('titulo', document.getElementById('titulo').value);
  dados.append('categoria', document.getElementById('categoria').value);
  dados.append('resumo', document.getElementById('resumo').value);
  dados.append('conteudo', document.getElementById('conteudo').value);

  if (campoFoto.files[0]) {
    dados.append('foto', campoFoto.files[0]);
  } else {
    dados.append('imagem', campoImagem.value);
  }

  status.textContent = 'Publicando notícia...';

  try {
    const resposta = await fetch('/api/noticias', {
      method: 'POST',
      body: dados
    });

    const resultado = await resposta.json();

    if (!resposta.ok) {
      throw new Error(resultado.erro || 'Erro ao publicar.');
    }

    status.textContent = 'Notícia publicada com sucesso!';
    form.reset();
    previa.style.display = 'none';
    carregarNoticias();
  } catch (erro) {
    status.textContent = erro.message;
  }
});

async function carregarNoticias() {
  try {
    const resposta = await fetch('/api/noticias');
    if (!resposta.ok) throw new Error();

    const noticias = await resposta.json();
    publicacoes.innerHTML = '';

    noticias.forEach(n => {
      const item = document.createElement('article');
      item.className = 'publicacao';

      const titulo = document.createElement('h3');
      titulo.textContent = n.titulo;

      const resumo = document.createElement('p');
      resumo.textContent = n.resumo;

      item.append(titulo, resumo);

      if (n.imagem) {
        const img = document.createElement('img');
        img.src = n.imagem;
        img.alt = 'Imagem da notícia';
        img.style.maxWidth = '100%';
        img.style.maxHeight = '180px';
        item.appendChild(img);
      }

      publicacoes.appendChild(item);
    });
  } catch {
    publicacoes.textContent = 'Não foi possível carregar as publicações.';
  }
}

async function sair() {
  await fetch('/api/logout', { method: 'POST' });
  location.href = '/';
}

document.addEventListener('DOMContentLoaded', carregarNoticias);
document.getElementById('sair-btn').addEventListener('click', sair);
