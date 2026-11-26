/* Página: Equipe (só nos planos de empresa) */
(function () {
  const { esc, on, toast, confirmar } = App.ui;
  const PAPEIS = { Administrador: 'Gerencia pessoas e o plano', Editor: 'Organiza e adiciona itens', Leitor: 'Só consulta' };

  App.paginas.equipe = {
    titulo: 'Equipe',
    render(el) {
      const st = App.store;
      const e = st.estado;
      if (e.conta.tipo !== 'empresa') {
        el.innerHTML = `<section class="painel bloqueio">
          <h2>Equipe é dos planos de empresa</h2>
          <p>Nos planos de empresa, várias pessoas usam o mesmo repositório, cada uma com sua permissão.</p>
          <div class="acoes"><a class="btn primario" href="#/planos">Ver planos de empresa</a><button class="btn secundario" id="virar-empresa">Testar como empresa</button></div>
        </section>`;
        on(el, 'click', '#virar-empresa', () => st.definirTipoConta('empresa'));
        return;
      }
      el.innerHTML = `<section class="painel">
          <h2>Pessoas no repositório</h2>
          <div class="tabela-rolagem"><table class="tabela">
            <thead><tr><th>Nome</th><th>E-mail</th><th>Permissão</th><th>Recebe o relatório</th><th>Responsável</th><th><span class="sr">Ação</span></th></tr></thead>
            <tbody>${e.equipe.map((m) => `<tr>
              <td><strong>${esc(m.nome)}</strong>${m.id === e.usuario.id ? ' <span class="suave">(você)</span>' : ''}</td>
              <td>${esc(m.email)}</td>
              <td><select data-papel="${m.id}" aria-label="Permissão de ${esc(m.nome)}">${Object.keys(PAPEIS).map((p) => `<option${m.papel === p ? ' selected' : ''}>${p}</option>`).join('')}</select></td>
              <td><input type="checkbox" data-relatorio="${m.id}"${m.recebeRelatorio ? ' checked' : ''} aria-label="${esc(m.nome)} recebe o relatório"></td>
              <td><input type="radio" name="responsavel" data-responsavel="${m.id}"${e.conta.responsavelId === m.id ? ' checked' : ''} aria-label="${esc(m.nome)} é o responsável"></td>
              <td class="direita">${m.id === e.usuario.id ? '' : `<button class="btn pequeno fantasma perigo-texto" data-remover="${m.id}">Remover</button>`}</td></tr>`).join('')}</tbody>
          </table></div>
        </section>
        <section class="painel">
          <h2>Convidar pessoa</h2>
          <form id="f-convite" class="linha">
            <input name="nome" required placeholder="Nome" aria-label="Nome">
            <input name="email" type="email" required placeholder="E-mail" aria-label="E-mail">
            <select name="papel" aria-label="Permissão">${Object.keys(PAPEIS).map((p) => `<option${p === 'Editor' ? ' selected' : ''}>${p}</option>`).join('')}</select>
            <button class="btn primario">Convidar</button>
          </form>
        </section>`;

      on(el, 'change', '[data-papel]', (ev, s) => st.atualizarMembro(s.dataset.papel, { papel: s.value }));
      on(el, 'change', '[data-relatorio]', (ev, c) => st.atualizarMembro(c.dataset.relatorio, { recebeRelatorio: c.checked }));
      on(el, 'change', '[data-responsavel]', (ev, r) => { st.definirResponsavel(r.dataset.responsavel); toast('Responsável alterado.'); });
      on(el, 'click', '[data-remover]', async (ev, b) => {
        const m = e.equipe.find((x) => x.id === b.dataset.remover);
        if (await confirmar(`Remover ${m.nome}?`, 'A pessoa perde o acesso a este repositório.', 'Remover', true)) st.removerMembro(m.id);
      });
      el.querySelector('#f-convite').addEventListener('submit', (ev) => {
        ev.preventDefault();
        const f = new FormData(ev.target);
        st.convidar({ nome: f.get('nome').trim(), email: f.get('email').trim(), papel: f.get('papel') });
        toast(`Convite enviado para ${f.get('email')} (simulado).`);
      });
    },
  };
})();
