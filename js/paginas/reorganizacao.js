/* Página: Reorganização mensal (Pro Max) — proposta da IA com antes e depois */
(function () {
  const { esc, icone, on, toast, bloqueio, opcoesNos } = App.ui;

  // Monta as colunas "Antes" e "Depois" a partir das escolhas atuais da tabela
  function antesDepois(st, validas, escolhas) {
    const antes = {};
    const depois = {};
    validas.forEach(({ m, it }) => {
      const e = escolhas[m.id];
      const destino = e.marcado ? e.paraNoId : it.noId;
      (antes[it.noId] = antes[it.noId] || []).push({ titulo: it.titulo, mudou: false });
      (depois[destino] = depois[destino] || []).push({ titulo: it.titulo, mudou: destino !== it.noId });
    });
    const bloco = (mapa) => Object.entries(mapa).map(([noId, itens]) => `<div class="ad-no">
        <div class="ad-caminho">${icone('pasta', 'mini')} ${esc(st.caminhoTexto(noId))}</div>
        <ul>${itens.map((i) => `<li${i.mudou ? ' class="mudou"' : ''}>${esc(i.titulo)}</li>`).join('')}</ul></div>`).join('');
    return `<section class="painel"><h3>Antes</h3>${bloco(antes)}</section><section class="painel"><h3>Depois</h3>${bloco(depois)}</section>`;
  }

  App.paginas.reorganizacao = {
    titulo: 'Reorganização mensal',
    render(el) {
      const st = App.store;
      const r = st.estado.reorganizacao;
      if (!st.plano().reorganizacao) {
        el.innerHTML = bloqueio('Reorganização mensal', 'Uma vez por mês, a IA propõe uma árvore mais organizada. Você vê o antes e depois e escolhe o que aceitar.', 'promax');
        return;
      }
      if (r.estado !== 'pendente') {
        el.innerHTML = `<section class="painel bloqueio">
          <div class="bloqueio-icone">${icone(r.estado === 'aplicada' ? 'check' : 'x')}</div>
          <h2>${r.estado === 'aplicada' ? `Proposta de ${r.mes} aplicada` : `Proposta de ${r.mes} recusada`}</h2>
          <p>${r.estado === 'aplicada' ? 'Para desfazer, use o Histórico.' : 'Nada mudou na árvore.'} A próxima proposta chega no mês que vem.</p>
          <div class="acoes"><a class="btn secundario" href="#/historico">Ver histórico</a><button class="btn fantasma" id="reabrir">Ver a proposta de novo (demonstração)</button></div>
        </section>`;
        on(el, 'click', '#reabrir', () => st.reabrirReorganizacao());
        return;
      }

      const { validas, deFora } = st.propostaReorganizacao();
      const escolhas = {};
      validas.forEach(({ m }) => { escolhas[m.id] = { marcado: true, paraNoId: m.paraNoId }; });

      el.innerHTML = `<section class="painel">
          <h2>Proposta de ${r.mes}</h2>
          <p class="suave">A IA sugere ${validas.length} mudança(s).</p>
          ${validas.length ? `<div class="tabela-rolagem"><table class="tabela">
            <thead><tr><th><span class="sr">Aceitar</span></th><th>Item</th><th>Antes</th><th>Depois</th><th>Por quê</th></tr></thead>
            <tbody>${validas.map(({ m, it }) => `<tr>
              <td><input type="checkbox" class="escolha" data-id="${m.id}" checked aria-label="Aceitar a mudança de ${esc(it.titulo)}"></td>
              <td><strong>${esc(it.titulo)}</strong></td><td class="suave">${esc(st.caminhoTexto(it.noId))}</td>
              <td><select class="destino" data-id="${m.id}" aria-label="Novo lugar de ${esc(it.titulo)}">${opcoesNos(m.paraNoId)}</select></td>
              <td class="suave">${esc(m.motivo)}</td></tr>`).join('')}</tbody>
          </table></div>` : '<div class="vazio">Sem mudanças a propor este mês.</div>'}
          ${deFora.length ? `<p class="suave pequeno">${icone('pin', 'mini')} Ficaram de fora: ${deFora.map(({ it }) => esc(it.titulo)).join(', ')}. Itens fixados e nós privados nunca entram na proposta.</p>` : ''}
          <div class="form-acoes">
            <button class="btn fantasma" id="recusar">Recusar tudo</button>
            <button class="btn secundario" id="aceitar-selecionadas"${validas.length ? '' : ' disabled'}>Aceitar selecionadas</button>
            <button class="btn primario" id="aceitar-tudo"${validas.length ? '' : ' disabled'}>Aceitar tudo</button>
          </div>
        </section>
        <div class="antes-depois" id="antes-depois">${antesDepois(st, validas, escolhas)}</div>`;

      const atualizar = () => { el.querySelector('#antes-depois').innerHTML = antesDepois(st, validas, escolhas); };
      on(el, 'change', '.escolha', (ev, c) => { escolhas[c.dataset.id].marcado = c.checked; atualizar(); });
      on(el, 'change', '.destino', (ev, s) => { escolhas[s.dataset.id].paraNoId = s.value; atualizar(); });
      const aplicar = (todas) => {
        const lista = Object.entries(escolhas).filter(([, e]) => todas || e.marcado).map(([id, e]) => ({ id, paraNoId: e.paraNoId }));
        const n = st.aplicarReorganizacao(lista);
        toast(`${n} mudança(s) aplicada(s). Dá para desfazer no Histórico.`);
      };
      on(el, 'click', '#aceitar-tudo', () => aplicar(true));
      on(el, 'click', '#aceitar-selecionadas', () => aplicar(false));
      on(el, 'click', '#recusar', () => st.recusarReorganizacao());
    },
  };
})();
