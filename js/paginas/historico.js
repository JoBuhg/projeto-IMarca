/* Página: Histórico (tudo o que mudou, com filtros, desfazer e desconsiderar a partir de um ponto) */
(function () {
  const { esc, icone, on, toast, modal, dataHora } = App.ui;
  const TIPOS = [
    ['', 'Tudo'], ['movimentos', 'Movimentos'], ['pastas', 'Pastas'], ['itens', 'Itens'], ['equipe', 'Equipe e permissões'],
    ['compartilhamento', 'Links públicos'], ['privacidade', 'Privacidade e IA'], ['conta', 'Conta e integrações'],
  ];
  const NOME_TIPO = Object.assign(Object.fromEntries(TIPOS.filter(([id]) => id)), { geral: 'Geral' });

  // O que aparece na coluna de ações de cada registro.
  function acoes(st, h) {
    if (h.desfeito) return '<span class="suave pequeno">Desfeito</span>';
    if (!h.desfazer) {
      return h.motivo ? `<span class="suave pequeno nao-desfaz" title="${esc(h.motivo)}">${icone('privado', 'mini')} Não dá para desfazer aqui</span>` : '';
    }
    const n = st.pendentesDesde(h.id).length;
    return `<div class="historico-acoes">
        <button class="btn pequeno secundario" data-desfazer="${h.id}">${icone('desfazer')} Desfazer</button>
        ${n > 1 ? `<button class="btn pequeno fantasma" data-desconsiderar="${h.id}" title="Desfaz esta alteração e as ${n - 1} mais novas que ainda dá para desfazer">${icone('historico')} Desconsiderar a partir daqui (${n})</button>` : ''}
      </div>`;
  }

  function confirmarDesconsiderar(st, h) {
    const lista = st.pendentesDesde(h.id);
    modal({
      titulo: 'Desconsiderar alterações',
      corpo: `<p>Desfaz ${lista.length} alteração(ões), da mais nova até a de ${dataHora(h.data)}:</p>
        <ul class="lista-desconsiderar">${lista.map((x) => `<li><span class="suave pequeno">${dataHora(x.data)} · ${esc(x.autor)}</span><br>${esc(x.descricao)}</li>`).join('')}</ul>
        <p class="suave pequeno">O que não dá para desfazer pelo histórico (contas conectadas, aceites e plano) continua como está. Os links públicos de pastas que voltarem ficam desativados.</p>`,
      botoes: [
        { rotulo: 'Cancelar' },
        {
          rotulo: 'Desconsiderar', classe: 'perigo', acao: () => {
            const r = st.desconsiderarDesde(h.id);
            if (!r.falhas.length) { toast(`${r.feitos} alteração(ões) desconsiderada(s).`); return; }
            setTimeout(() => modal({
              titulo: `${r.feitos} de ${r.feitos + r.falhas.length} alterações desconsideradas`,
              corpo: `<p>Estas não deu para desfazer:</p><ul class="lista-desconsiderar">${r.falhas.map((f) => `<li>${esc(f.descricao)}<br><span class="suave pequeno">${esc(f.erro)}</span></li>`).join('')}</ul>`,
              botoes: [{ rotulo: 'Fechar', classe: 'primario' }],
            }), 0);
          },
        },
      ],
    });
  }

  App.paginas.historico = {
    titulo: 'Histórico',
    render(el) {
      const st = App.store;
      const f = App.uiEstado.historicoFiltro;
      const todos = st.estado.historico;
      const pessoas = [...new Set(todos.map((h) => h.autor))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
      const lista = todos.filter((h) => (!f.tipo || st.catDe(h) === f.tipo) && (!f.pessoa || h.autor === f.pessoa) && (!f.soDesfazer || (h.desfazer && !h.desfeito)));
      const qtd = (tipo) => todos.filter((h) => !tipo || st.catDe(h) === tipo).length;

      el.innerHTML = `<section class="painel">
        <div class="historico-filtros">
          <div class="segmentado" role="radiogroup" aria-label="Tipo de mudança">${TIPOS.map(([id, rotulo]) =>
            `<button type="button" class="seg${f.tipo === id ? ' ativo' : ''}" role="radio" aria-checked="${f.tipo === id}" data-tipo="${id}">${rotulo} <span class="seg-qtd">${qtd(id)}</span></button>`).join('')}</div>
          <div class="historico-filtros-linha">
            <select id="h-pessoa" aria-label="Quem fez"><option value="">Todas as pessoas</option>${pessoas.map((p) => `<option${f.pessoa === p ? ' selected' : ''}>${esc(p)}</option>`).join('')}</select>
            <label class="check"><input type="checkbox" id="h-so-desfazer"${f.soDesfazer ? ' checked' : ''}> Só o que ainda dá para desfazer</label>
          </div>
        </div>
        ${lista.length ? `<div class="tabela-rolagem"><table class="tabela">
          <thead><tr><th>Quando</th><th>Quem</th><th>O que mudou</th><th><span class="sr">Ações</span></th></tr></thead>
          <tbody>${lista.map((h) => `<tr${h.desfeito ? ' class="desfeito"' : ''}>
            <td class="sem-quebra">${dataHora(h.data)}</td><td class="sem-quebra">${esc(h.autor)}</td>
            <td class="historico-desc"><span>${esc(h.descricao)} <span class="badge claro historico-tipo">${NOME_TIPO[st.catDe(h)]}</span></span></td>
            <td class="direita">${acoes(st, h)}</td></tr>`).join('')}</tbody>
        </table></div>` : `<div class="vazio">${todos.length ? 'Nada no histórico com esses filtros.' : 'Nada no histórico ainda.'}</div>`}
      </section>`;

      on(el, 'click', '[data-tipo]', (ev, b) => { f.tipo = b.dataset.tipo; App.rerender(); });
      on(el, 'change', '#h-pessoa', (ev, s) => { f.pessoa = s.value; App.rerender(); });
      on(el, 'change', '#h-so-desfazer', (ev, c) => { f.soDesfazer = c.checked; App.rerender(); });
      on(el, 'click', '[data-desfazer]', (ev, b) => {
        const r = st.desfazer(b.dataset.desfazer);
        toast(r.ok ? 'Alteração desfeita.' : r.erro, r.ok ? '' : 'aviso');
      });
      on(el, 'click', '[data-desconsiderar]', (ev, b) => confirmarDesconsiderar(st, todos.find((h) => h.id === b.dataset.desconsiderar)));
    },
  };
})();
