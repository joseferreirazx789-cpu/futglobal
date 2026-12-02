const lista = document.getElementById('lista-noticias');

const categoriaAtual = new URLSearchParams(
  window.location.search
).get('categoria');

function escapar(texto) {
  return String(texto || '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[c]);
}

async function carregarNoticias() {
  try {
    const resposta = await fetch('/api/noticias');

    if (!resposta.ok) throw new Error('Erro na API');

    const noticias = await resposta.json();

    const filtradas = categoriaAtual
      ? noticias.filter(n =>
          n.categoria?.toLowerCase() === categoriaAtual.toLowerCase()
        )
      : noticias;

    if (!filtradas.length) {
      lista.innerHTML = `
        <div class="vazio">
          <h3>${categoriaAtual ? escapar(categoriaAtual) : 'Últimas notícias'}</h3>
          <p>Ainda não existem notícias publicadas nesta categoria.</p>
        </div>`;
      return;
    }

    lista.innerHTML = filtradas.map(n => `
      <article class="vazio">
        ${n.imagem ? `<img src="${escapar(n.imagem)}" alt="" style="width:100%;max-height:240px;object-fit:cover;border-radius:8px">` : ''}
        <p>${escapar(n.categoria)}</p>
        <h3>${escapar(n.titulo)}</h3>
        <p>${escapar(n.resumo)}</p>
      </article>
    `).join('');

  } catch (erro) {
    lista.innerHTML = '<div class="vazio">Não foi possível carregar as notícias.</div>';
  }
}

carregarNoticias();
