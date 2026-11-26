/* Página: Link público (o que o visitante vê: sem conta, só leitura e só o nó compartilhado) */
(function () {
  const { esc, icone, badgeStatus, miniatura } = App.ui;
  const st = () => App.store;
  const marca = '<div class="marca"><span class="marca-logo">&amp;</span>&amp;Marca</div>';

  function indisponivel() {
    return `<div class="auth"><div class="auth-cartao">
      ${marca}
      <h2>Este link não está mais disponível</h2>
      <p class="suave">Quem compartilhou pode ter desativado o link. Peça um novo a quem enviou.</p>
    </div></div>`;
  }

  function cartao(it) {
    const abrir = it.url
      ? `<a class="btn pequeno secundario" href="${esc(it.url)}" target="_blank" rel="noopener">${icone('externo', 'mini')} Abrir</a>`
      : '<span class="suave pequeno">Arquivo guardado no acervo</span>';
    return `<div class="cartao-item leitura">
      ${miniatura(it)}
      <div class="cartao-corpo">
        <div class="cartao-titulo" title="${esc(it.titulo)}">${esc(it.titulo)}</div>
        <div class="cartao-meta">${esc(App.TIPOS[it.tipo])} · ${esc(App.PLATAFORMAS[it.plataforma].nome)}</div>
        <div class="cartao-badges">${it.plataforma === 'arquivo' ? '' : badgeStatus(it.status)}${abrir}</div>
      </div>
    </div>`;
  }

  App.paginas.publico = {
    titulo: 'Link público',
    telaCheia: true,
    publica: true, // abre com ou sem login (app.js)
    render(el, params) {
      const l = st().linkPorToken(params.token);
      const raiz = l && l.ativo ? st().no(l.noId) : null;
      if (!raiz) { el.innerHTML = indisponivel(); return; }

      // O visitante só navega dentro do nó compartilhado (RN48)
      const permitidos = st().descendentes(raiz.id);
      const atual = permitidos.includes(params.no) ? st().no(params.no) : raiz;
      const caminho = st().caminho(atual.id);
      const dentro = caminho.slice(caminho.findIndex((n) => n.id === raiz.id));
      const base = `#/publico/${l.token}`;
      const subnos = st().filhos(atual.id);
      const itens = st().itensDoNo(atual.id);

      el.innerHTML = `<div class="publico">
        <header class="publico-topo">
          ${marca}
          <span class="badge claro">${icone('olho', 'mini')} Só leitura</span>
        </header>
        <section class="painel">
          <p class="suave pequeno">${esc(l.criadoPor)} compartilhou esta pasta com você.</p>
          ${dentro.length > 1 ? `<nav class="migalhas" aria-label="Caminho">${dentro.slice(0, -1).map((n) => `<a href="${base}?no=${n.id}">${esc(n.nome)}</a>${icone('seta', 'mini')}`).join('')}</nav>` : ''}
          <h2 class="titulo-no">${App.ui.temIcone(atual) ? App.ui.iconeNo(atual, 'grande') : ''}${esc(atual.nome)}</h2>
          ${subnos.length ? `<div class="subnos">${subnos.map((n) => `<a class="subno" href="${base}?no=${n.id}">${App.ui.iconeNo(n)}<span>${esc(n.nome)}</span><span class="suave pequeno">${st().itensDoNo(n.id, true).length} itens</span></a>`).join('')}</div>` : ''}
          ${itens.length ? `<div class="grade-itens">${itens.map(cartao).join('')}</div>` : '<div class="vazio">Nenhum item direto nesta pasta.</div>'}
        </section>
        <p class="publico-rodape suave pequeno">Feito com &amp;Marca · organizador de arquivos e links</p>
      </div>`;
    },
  };
})();
