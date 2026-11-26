/* Página: Primeiro acesso (guia em 4 passos, tela cheia) */
(function () {
  const { esc, icone, on, toast } = App.ui;
  const PASSOS = ['Conectar contas', 'Primeiros itens', 'Árvore sugerida', 'Plano'];
  const RESUMO = {
    gratis: 'Árvore, importação e busca por título e tags',
    pro: 'Relatório semanal de links e busca com IA',
    promax: 'Mais IA, busca no conteúdo e reorganização mensal',
  };

  function corpo(passo, st, u) {
    const e = st.estado;
    if (passo === 1) {
      return `<p>Conecte as plataformas onde ficam seus arquivos (só leitura). Dá para fazer isso depois.</p>
        <ul class="lista">${Object.entries(App.CONTAS).map(([id, conta]) => {
          const c = e.contas[id];
          return `<li class="lista-linha">${icone(conta.icone)}
            <div class="cresce"><strong>${conta.nome}</strong><div class="suave pequeno">${c.conectado ? 'Conectado como ' + esc(c.email) : 'Não conectado'}</div></div>
            <button class="btn pequeno ${c.conectado ? 'secundario' : 'primario'}" data-conectar="${id}" data-ligar="${!c.conectado}">${c.conectado ? 'Desconectar' : 'Conectar'}</button></li>`;
        }).join('')}</ul>`;
    }
    if (passo === 2) {
      const entrada = st.itensDoNo('n0');
      return `<p>Cole links de peças e referências. Eles vão para a Caixa de entrada.</p>
        <form id="f-link" class="linha"><input name="url" type="url" required placeholder="https://..." aria-label="Link"><button class="btn primario">Adicionar</button></form>
        <ul class="lista">${entrada.map((i) => `<li class="lista-linha">${icone(App.TIPO_ICONE[i.tipo])}<span class="cresce">${esc(i.titulo)}</span></li>`).join('')}</ul>
        <p class="suave pequeno">Arquivos e pastas inteiras entram pela tela Adicionar itens.</p>`;
    }
    if (passo === 3) {
      const sugestoes = e.sugestoes.filter((s) => st.item(s.itemId) && st.no(s.paraNoId));
      return `<p>A IA sugere onde colocar os itens, no modelo cliente → campanha → peça. Nada é aplicado sem o seu aceite.</p>
        ${sugestoes.length ? `<ul class="lista">${sugestoes.map((s) => `<li class="lista-linha">
            <div class="cresce"><strong>${esc(st.item(s.itemId).titulo)}</strong><div class="suave pequeno">→ ${esc(st.caminhoTexto(s.paraNoId))}</div></div>
            <button class="btn pequeno primario" data-aceitar="${s.id}">Aceitar</button><button class="btn pequeno fantasma" data-recusar="${s.id}">Recusar</button></li>`).join('')}</ul>`
          : '<p class="suave">Nenhuma sugestão pendente. Você pode editar a árvore quando quiser.</p>'}`;
    }
    return `<p>Escolha um plano para começar. Dá para mudar depois.</p>
      <div class="opcoes">${Object.values(App.PLANOS).map((p) => `<label class="opcao${u.planoEscolhido === p.id ? ' ativa' : ''}">
        <input type="radio" name="plano" value="${p.id}"${u.planoEscolhido === p.id ? ' checked' : ''}><strong>${p.nome}</strong><span class="suave pequeno">${RESUMO[p.id]}</span></label>`).join('')}</div>`;
  }

  App.paginas['primeiro-acesso'] = {
    titulo: 'Primeiro acesso',
    telaCheia: true,
    render(el) {
      const st = App.store;
      const u = App.uiEstado;
      const passo = u.passo;
      el.innerHTML = `<div class="auth"><div class="auth-cartao largo">
        <div class="marca"><span class="marca-logo">&amp;</span>&amp;Marca</div>
        <h1>Olá, ${esc(st.estado.usuario.nome)}! Vamos preparar sua conta</h1>
        <ol class="passos">${PASSOS.map((p, i) => `<li class="${i + 1 === passo ? 'atual' : i + 1 < passo ? 'feito' : ''}"${i + 1 === passo ? ' aria-current="step"' : ''}>
          <span class="passo-num">${i + 1 < passo ? icone('check', 'mini') : i + 1}</span>${p}</li>`).join('')}</ol>
        <div class="passo-corpo">${corpo(passo, st, u)}</div>
        <div class="form-acoes">${passo > 1 ? '<button class="btn fantasma" id="voltar">Voltar</button>' : ''}
          <button class="btn primario" id="seguir">${passo === 4 ? 'Concluir' : 'Continuar'}</button></div>
      </div></div>`;

      on(el, 'click', '[data-conectar]', (ev, b) => st.conectarConta(b.dataset.conectar, b.dataset.ligar === 'true'));
      on(el, 'click', '[data-aceitar]', (ev, b) => st.aceitarSugestao(b.dataset.aceitar));
      on(el, 'click', '[data-recusar]', (ev, b) => st.recusarSugestao(b.dataset.recusar));
      on(el, 'change', 'input[name="plano"]', (ev, r) => { u.planoEscolhido = r.value; App.rerender(); });
      const fLink = el.querySelector('#f-link');
      if (fLink) fLink.addEventListener('submit', (ev) => {
        ev.preventDefault();
        const r = st.adicionarLink({ url: new FormData(fLink).get('url'), noId: 'n0' });
        if (r.erro) toast(r.erro, 'aviso');
        else if (r.duplicado) toast(`Esse item já está no app: "${r.duplicado.titulo}".`, 'aviso');
      });
      on(el, 'click', '#voltar', () => { u.passo -= 1; App.rerender(); });
      on(el, 'click', '#seguir', () => {
        if (passo < 4) { u.passo += 1; App.rerender(); return; }
        st.concluirPrimeiroAcesso(u.planoEscolhido);
        u.passo = 1;
        location.hash = '#/arvore';
      });
    },
  };
})();
