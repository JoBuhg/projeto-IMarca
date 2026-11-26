/* Página: Busca (título e tags, com IA ou no conteúdo dos arquivos) */
(function () {
  const { esc, icone, on, miniatura, badgeStatus, chipPlano, cartaoItem } = App.ui;
  const CAMPOS = { titulo: 'título', tags: 'tags', descricao: 'descrição', legenda: 'legenda do post', conteudo: 'conteúdo do arquivo' };
  const MODOS = [['simples', 'Título e tags', null], ['ia', 'Com IA', 'pro'], ['conteudo', 'No conteúdo', 'promax']];
  const EXEMPLOS = ['a arte da Black Friday da loja X aprovada em azul', 'cronograma', 'boleto'];

  function resultados(st, b) {
    const r = b.resultado;
    if (!r) return '';
    if (r.erro) return `<div class="aviso aviso-amarelo">${icone('alerta')}<div>${esc(r.erro)}${r.verPlanos ? ' Troque o plano no topo para testar.' : ''}</div></div>`;
    if (!r.resultados.length) return `<div class="vazio">Nada encontrado para "${esc(b.texto)}".</div>`;
    return `<p class="suave">${r.resultados.length} resultado(s), do mais para o menos relevante.</p>
      <ul class="lista-resultados">${r.resultados.map((x) => (x.tipo === 'item'
        ? `<li><a class="resultado" href="#/item/${x.item.id}">${miniatura(x.item)}
            <div class="cresce"><div class="resultado-titulo">${esc(x.item.titulo)}</div>
            <div class="suave pequeno">${esc(st.caminhoTexto(x.item.noId))}</div>
            <div class="pequeno">Encontrado em: ${x.onde.map((o) => CAMPOS[o]).join(', ')}</div></div>
            ${x.item.plataforma === 'arquivo' ? '' : badgeStatus(x.item.status)}</a></li>`
        : `<li><div class="resultado privado">${icone('privado')}
            <div class="cresce"><div class="resultado-titulo">${esc(x.no.nome)}</div>
            <div class="suave pequeno">${esc(x.no.descricao || 'Sem descrição')}</div>
            <div class="pequeno">Nó privado com ${x.quantidade} item(ns): o conteúdo não é analisado.</div></div></div></li>`)).join('')}</ul>`;
  }

  // Embaixo dos resultados: prévia dos itens iguais (mesmo nome) e parecidos com os primeiros resultados.
  function iguaisEParecidos(st, r) {
    const itens = r && r.resultados ? r.resultados.filter((x) => x.tipo === 'item').map((x) => x.item) : [];
    if (!itens.length) return '';
    const { iguais, parecidos } = st.iguaisEParecidos(itens.slice(0, 5), new Set(itens.map((i) => i.id)));
    const cartao = (rotulo, cor, motivo, it) => `<div class="parecido">
        <div class="parecido-motivo"><span class="badge ${cor}">${rotulo}</span><span class="suave pequeno">${motivo}</span></div>
        ${cartaoItem(it)}
        <div class="suave pequeno parecido-onde">${icone('pasta', 'mini')}<span>${esc(st.caminhoTexto(it.noId))}</span></div>
      </div>`;
    const lista = [
      ...iguais.map((x) => cartao('Igual', 'alerta', `Mesmo nome de "${esc(x.de.titulo)}"${x.outroFormato ? ', em outro formato' : ''}`, x.item)),
      ...parecidos.map((x) => cartao('Parecido', 'claro', `Parecido com "${esc(x.de.titulo)}": ${[
        x.palavras.length ? `palavras em comum (${esc(x.palavras.join(', '))})` : '',
        x.tags.length ? `tags em comum (${esc(x.tags.join(', '))})` : '',
      ].filter(Boolean).join(' e ')}`, x.item)),
    ];
    return `<section class="painel parecidos" aria-label="Itens iguais e parecidos">
        <h2>${icone('copiar')} Iguais e parecidos</h2>
        ${lista.length ? `<div class="grade-itens">${lista.join('')}</div>` : '<p class="suave">Nenhum item igual ou parecido com os resultados.</p>'}
      </section>`;
  }

  App.paginas.busca = {
    titulo: 'Busca',
    render(el) {
      const st = App.store;
      const b = App.uiEstado.busca;
      const p = st.plano();
      const usado = st.estado.cotas.ia;

      el.innerHTML = `<section class="painel">
          <form id="f-busca" class="busca-form" role="search">
            <div class="busca-campo">${icone('busca')}<input name="q" value="${esc(b.texto)}" aria-label="O que você procura"
              placeholder="${b.modo === 'simples' ? 'Busque pelo título ou por uma tag' : 'Descreva o que procura'}" autocomplete="off"></div>
            <button class="btn primario">Buscar</button>
          </form>
          <div class="segmentado" role="radiogroup" aria-label="Tipo de busca">${MODOS.map(([id, rotulo, plano]) =>
            `<button type="button" class="seg${b.modo === id ? ' ativo' : ''}" role="radio" aria-checked="${b.modo === id}" data-modo="${id}">${rotulo}${plano ? ' ' + chipPlano(plano) : ''}</button>`).join('')}</div>
          ${b.modo !== 'simples' ? `<div class="cota">${p.cotaIA
            ? `<span class="pequeno">Buscas com IA este mês: <strong>${Math.min(usado, p.cotaIA)} de ${p.cotaIA}</strong></span><div class="barra"><div style="width:${Math.min(100, (usado / p.cotaIA) * 100)}%"></div></div>`
            : '<span class="suave pequeno">O plano Grátis não tem busca com IA.</span>'}</div>` : ''}
          <p class="suave pequeno">Exemplos: ${EXEMPLOS.map((q) => `<button type="button" class="link" data-exemplo="${esc(q)}">${esc(q)}</button>`).join(' · ')}</p>
        </section>
        <section>${resultados(st, b)}</section>
        ${iguaisEParecidos(st, b.resultado)}`;

      const buscar = (texto) => {
        b.texto = texto;
        b.resultado = st.buscar(texto, b.modo);
        App.rerender();
      };
      el.querySelector('#f-busca').addEventListener('submit', (ev) => { ev.preventDefault(); buscar(ev.target.elements.q.value); });
      on(el, 'click', '[data-modo]', (ev, botao) => { b.modo = botao.dataset.modo; b.resultado = null; App.rerender(); });
      on(el, 'click', '[data-exemplo]', (ev, botao) => buscar(botao.dataset.exemplo));
    },
  };
})();
