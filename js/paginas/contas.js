/* Página: Contas conectadas (plataformas, bot do Google Drive, pastas e o que cada plataforma verifica) */
(function () {
  const { esc, icone, on, toast, confirmar } = App.ui;
  const CONTAS = App.CONTAS;

  App.paginas.contas = {
    titulo: 'Contas conectadas',
    render(el) {
      const st = App.store;
      const e = st.estado;
      el.innerHTML = `<section class="painel">
          <h2>Plataformas</h2>
          <ul class="lista">${Object.entries(CONTAS).map(([id, c]) => {
            const conta = e.contas[id];
            return `<li class="lista-linha">${icone(c.icone)}
              <div class="cresce"><strong>${c.nome}</strong><div class="suave pequeno">${conta.conectado ? 'Conectado como ' + esc(conta.email) : 'Não conectado'} · ${c.desc}</div></div>
              ${conta.conectado ? `<button class="btn pequeno secundario" data-desconectar="${id}">Desconectar</button>` : `<button class="btn pequeno primario" data-conectar="${id}">Conectar</button>`}</li>`;
          }).join('')}</ul>
        </section>
        <section class="painel">
          <h2>Bot do Google Drive</h2>
          <p>Compartilhe uma pasta com este e-mail, como Leitor, para o app acompanhar tudo o que estiver nela.</p>
          <div class="copiar"><code>${esc(e.botEmail)}</code><button class="btn pequeno secundario" id="copiar-bot">Copiar</button></div>
        </section>
        <section class="painel">
          <div class="painel-topo"><h2>Pastas conectadas</h2><a class="btn pequeno secundario" href="#/adicionar" id="nova-pasta">${icone('mais')} Conectar pasta</a></div>
          ${e.pastas.length ? `<ul class="lista">${e.pastas.map((p) => `<li class="lista-linha">${icone('pasta')}
              <div class="cresce"><strong>${esc(p.nome)}</strong><div class="suave pequeno">${CONTAS[p.plataforma].nome} · ${p.via === 'bot' ? 'pelo bot' : 'pela sua conta'}</div></div>
              <button class="btn pequeno fantasma" data-remover="${p.id}">Desconectar</button></li>`).join('')}</ul>`
            : '<p class="suave">Nenhuma pasta conectada.</p>'}
        </section>
        <section class="painel">
          <h2>O que cada plataforma permite verificar</h2>
          <div class="tabela-rolagem"><table class="tabela">
            <thead><tr><th>Plataforma</th><th>Como verifica</th><th>Limitação</th></tr></thead>
            <tbody>${Object.entries(App.PLATAFORMAS).filter(([k]) => k !== 'arquivo').map(([, p]) => `<tr><td><strong>${p.nome}</strong></td><td>${esc(p.comoVerifica)}</td><td class="suave">${esc(p.limitacao)}</td></tr>`).join('')}</tbody>
          </table></div>
        </section>`;

      on(el, 'click', '[data-conectar]', (ev, b) => { st.conectarConta(b.dataset.conectar, true); toast(`${CONTAS[b.dataset.conectar].nome} conectado (simulado).`); });
      on(el, 'click', '[data-desconectar]', async (ev, b) => {
        const nome = CONTAS[b.dataset.desconectar].nome;
        if (await confirmar(`Desconectar ${nome}?`, 'O app revoga o acesso. Os itens continuam na árvore, mas o status dos links deixa de ser atualizado.', 'Desconectar', true)) {
          st.conectarConta(b.dataset.desconectar, false);
        }
      });
      on(el, 'click', '[data-remover]', (ev, b) => st.removerPasta(b.dataset.remover));
      on(el, 'click', '#nova-pasta', () => { App.uiEstado.adicionarAba = 'pasta'; });
      on(el, 'click', '#copiar-bot', () => {
        navigator.clipboard.writeText(e.botEmail).then(() => toast('E-mail do bot copiado.'), () => toast('Não deu para copiar; selecione o e-mail.', 'aviso'));
      });
    },
  };
})();
