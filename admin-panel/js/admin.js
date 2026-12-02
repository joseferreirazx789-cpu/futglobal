const formulario = document.getElementById('login-form');
const mensagem = document.getElementById('mensagem');

formulario.addEventListener('submit', async event => {
  event.preventDefault();
  mensagem.textContent = 'Verificando acesso...';

  try {
    const resposta = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: document.getElementById('email').value,
        senha: document.getElementById('senha').value
      })
    });

    const dados = await resposta.json();

    if (!resposta.ok) {
      mensagem.textContent = dados.erro || 'Acesso negado.';
      return;
    }

    location.href = '/dashboard';
  } catch {
    mensagem.textContent = 'Erro de conexão.';
  }
});
