/* Página: Configurações (perfil, e-mail do relatório e sair) */
(function () {
  const { esc, icone, on, toast, confirmar } = App.ui;

  App.paginas.configuracoes = {
    titulo: 'Configurações',
    render(el) {
      const st = App.store;
      const eu = st.estado.usuario;
      el.innerHTML = `<section class="painel">
          <h2>Perfil</h2>
          <form id="f-perfil" class="form estreito">
            <label class="campo"><span>Nome</span><input name="nome" value="${esc(eu.nome)}" required autocomplete="name"></label>
            <label class="campo"><span>E-mail</span><input name="email" type="email" value="${esc(eu.email)}" required autocomplete="email"></label>
            <div class="form-acoes"><button class="btn primario">Salvar</button></div>
          </form>
        </section>
        <section class="painel">
          <h2>Notificações</h2>
          <label class="check"><input type="checkbox" id="email-relatorio"${st.meuEmailRelatorio() ? ' checked' : ''}> Receber o relatório de links por e-mail toda segunda-feira</label>
          <p class="suave pequeno">O relatório é dos planos Pro e Pro Max.</p>
        </section>
        <section class="painel">
          <h2>Dicas</h2>
          <label class="check"><input type="checkbox" id="dicas-ativas"${(st.estado.dicas || {}).ativas ? ' checked' : ''}> Mostrar as dicas de cada tela na primeira vez que eu abrir</label>
          <button class="btn secundario alinhar-esquerda" id="dicas-de-novo">Ver todas as dicas de novo</button>
        </section>
        <section class="painel">
          <h2>Protótipo</h2>
          <p class="suave">Volta todos os dados para o exemplo inicial.</p>
          <button class="btn secundario alinhar-esquerda" id="restaurar">Restaurar dados de exemplo</button>
        </section>
        <button class="btn fantasma alinhar-esquerda" id="sair">${icone('sair')} Sair da conta</button>`;

      el.querySelector('#f-perfil').addEventListener('submit', (ev) => {
        ev.preventDefault();
        const f = new FormData(ev.target);
        st.atualizarPerfil({ nome: f.get('nome').trim(), email: f.get('email').trim() });
        toast('Perfil salvo.');
      });
      on(el, 'change', '#email-relatorio', (ev, c) => st.definirMeuEmailRelatorio(c.checked));
      on(el, 'change', '#dicas-ativas', (ev, c) => { st.ligarDicas(c.checked); toast(c.checked ? 'As dicas aparecem na primeira vez que você abrir cada tela.' : 'Dicas desligadas. O botão "?" no topo continua mostrando a dica da tela.'); });
      on(el, 'click', '#dicas-de-novo', () => { st.ligarDicas(true); toast('Pronto: cada tela mostra as dicas de novo na próxima vez que você abrir.'); App.rerender(); });
      on(el, 'click', '#restaurar', async () => {
        if (await confirmar('Restaurar dados de exemplo?', 'Tudo o que você mudou no protótipo volta ao início.', 'Restaurar')) st.resetar();
      });
      on(el, 'click', '#sair', () => { st.sair(); location.hash = '#/login'; });
    },
  };
})();
