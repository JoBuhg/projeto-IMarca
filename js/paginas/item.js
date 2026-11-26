/* Página: Detalhe do item */
(function () {
  const { esc, icone, on, toast, confirmar, miniatura, badgeStatus, dataHora, formatarMB, opcoesNos } = App.ui;
  const CAMADAS = { 1: 'Camada 1: ID da plataforma', 2: 'Camada 2: URL padronizada', 3: 'Camada 3: hash do conteúdo' };

  // Modos de armazenamento que fazem sentido para cada origem
  function modosPermitidos(it) {
    if (it.plataforma === 'arquivo') return ['local', 'nuvem'];
    if (App.PLATAFORMAS[it.plataforma].arquivos) return ['local', 'nuvem', 'referencia'];
    return ['referencia'];
  }
  const palavras = (s) => s.toLowerCase().split(/[^a-zà-ú0-9]+/).filter((p) => p.length > 3);
  const parecido = (a, b) => palavras(a).filter((p) => palavras(b).includes(p)).length >= 2;

  function painelStatus(it) {
    const plat = App.PLATAFORMAS[it.plataforma];
    const st = App.store;
    if (!it.url) return '';
    const parecidos = it.status === 'quebrado' ? st.estado.itens.filter((o) => o.id !== it.id && parecido(o.titulo, it.titulo)).slice(0, 3) : [];
    return `<section class="painel">
      <h2>Status do link</h2>
      <div class="linha-status">${badgeStatus(it.status)}<span class="suave pequeno">Última checagem: ${dataHora(it.ultimaChecagem)}</span></div>
      <p class="url"><a href="${esc(it.url)}" target="_blank" rel="noopener">${esc(it.url)}</a></p>
      <button class="btn secundario pequeno" id="abrir">${icone('externo')} Abrir link</button>
      <div class="capacidade"><strong>O que é verificado (${plat.nome}):</strong> ${esc(plat.comoVerifica)}.<br><span class="suave">Limitação: ${esc(plat.limitacao)}.</span></div>
      ${!plat.verificavel ? `<div class="aviso aviso-amarelo">${icone('alerta')}<div>O app não consegue verificar links do ${plat.nome} automaticamente.</div></div>` : ''}
      ${it.status === 'alterado' ? `<div class="aviso aviso-amarelo">${icone('alerta')}<div>O conteúdo ou os metadados mudaram desde a última checagem. <button class="link" id="revisado">Marcar como revisado</button></div></div>` : ''}
      ${it.status === 'quebrado' ? `<div class="correcoes"><h3>Sugestões de correção</h3><ul>
          ${parecidos.length ? parecidos.map((o) => `<li>Arquivo com nome parecido: <a href="#/item/${o.id}">${esc(o.titulo)}</a></li>`).join('') : '<li class="suave">Nenhum arquivo com nome parecido.</li>'}
          <li>Versão arquivada: <a href="https://web.archive.org/web/*/${esc(it.url)}" target="_blank" rel="noopener">procurar no Wayback Machine</a></li>
        </ul>
        <form id="f-novo-link" class="linha"><input name="url" type="url" required placeholder="Cole o novo link" aria-label="Novo link"><button class="btn primario pequeno">Trocar link</button></form></div>` : ''}
    </section>`;
  }

  App.paginas.item = {
    titulo: 'Detalhe do item',
    render(el, params) {
      const st = App.store;
      const it = st.item(params.id);
      if (!it) { el.innerHTML = '<div class="vazio">Item não encontrado. <a href="#/arvore">Voltar para a árvore</a></div>'; return; }
      const plat = App.PLATAFORMAS[it.plataforma];
      const tags = [...it.tags]; // cópia de trabalho: só vai para o estado ao salvar
      const pesado = it.tamanhoMB >= 100;
      const ehPost = it.tipo === 'instagram' || it.tipo === 'linkedin';

      el.innerHTML = `<a href="#/arvore" class="voltar">${icone('voltar')} Árvore</a>
      <div class="item-grade">
        <section class="painel">
          ${miniatura(it, true)}
          ${it.tipo === 'instagram' ? `
            <label class="btn secundario pequeno">${icone('upload')} Enviar imagem de prévia<input type="file" accept="image/*" id="previa" hidden></label>` : ''}
          <dl class="dados">
            <dt>Tipo</dt><dd>${App.TIPOS[it.tipo]}</dd>
            <dt>Origem</dt><dd>${plat.nome}</dd>
            ${it.tamanhoMB ? `<dt>Tamanho</dt><dd>${formatarMB(it.tamanhoMB)}</dd>` : ''}
            <dt>Caminho</dt><dd>${esc(st.caminhoTexto(it.noId))}</dd>
            <dt>Identificação</dt><dd><code>${esc(it.chave)}</code><br><span class="suave pequeno">${CAMADAS[it.camada] || ''}</span></dd>
          </dl>
          ${it.fixado ? `<div class="aviso">${icone('pin')}<div>Fixado: a IA não move este item. <button class="link" id="liberar">Liberar para a IA</button></div></div>` : ''}
        </section>
        <div class="coluna">
          <section class="painel">
            <h2>Informações</h2>
            <form id="f-item" class="form">
              <label class="campo"><span>Título</span><input name="titulo" value="${esc(it.titulo)}" required></label>
              <label class="campo"><span>Descrição</span><textarea name="descricao" rows="2">${esc(it.descricao)}</textarea></label>
              ${ehPost ? `<label class="campo"><span>Legenda do post</span><textarea name="legenda" rows="2">${esc(it.legenda)}</textarea></label>` : ''}
              <div class="campo"><span>Tags</span>
                <div class="chips" id="chips"></div>
                <div class="linha"><select id="tag-add" aria-label="Adicionar tag"></select>
                  <input id="tag-nova" placeholder="Nova tag" aria-label="Nova tag"><button type="button" class="btn secundario pequeno" id="criar-tag">Criar</button></div>
              </div>
              <label class="campo"><span>Responsáveis</span><input name="responsaveis" value="${esc(it.responsaveis.join(', '))}" placeholder="Separe os nomes por vírgula"></label>
              <div class="form-acoes"><button class="btn primario">Salvar</button></div>
            </form>
          </section>
          ${painelStatus(it)}
          <section class="painel">
            <h2>Onde fica</h2>
            <div class="opcoes">${Object.entries(App.ARMAZENAMENTO).map(([k, m]) => {
              const permitido = modosPermitidos(it).includes(k);
              return `<label class="opcao${it.armazenamento === k ? ' ativa' : ''}${permitido ? '' : ' desativada'}"><input type="radio" name="arm" value="${k}"${it.armazenamento === k ? ' checked' : ''}${permitido ? '' : ' disabled'}>
                <span>${icone(m.icone)} <strong>${m.nome}</strong></span><span class="suave pequeno">${m.desc}</span></label>`;
            }).join('')}</div>
            ${pesado && it.armazenamento !== 'referencia' ? `<div class="aviso aviso-amarelo">${icone('alerta')}<div>Arquivo pesado: o recomendado é deixar como referência à plataforma de origem.</div></div>` : ''}
            <label class="campo"><span>Mover para</span><select id="mover">${opcoesNos(it.noId)}</select></label>
            <button class="btn fantasma pequeno perigo-texto" id="remover">${icone('lixo')} Remover do app</button>
            <span class="suave pequeno">O arquivo original não muda.</span>
          </section>
        </div>
      </div>`;

      // Tags (atualiza só a área das tags, sem redesenhar a página)
      function desenharTags() {
        el.querySelector('#chips').innerHTML = tags.length
          ? tags.map((t) => `<span class="chip">${esc(t)}<button type="button" data-tirar="${esc(t)}" aria-label="Tirar ${esc(t)}">${icone('x', 'mini')}</button></span>`).join('')
          : '<span class="suave pequeno">Sem tags.</span>';
        el.querySelector('#tag-add').innerHTML = '<option value="">Adicionar tag…</option>' +
          st.todasTags().filter((t) => !tags.includes(t)).map((t) => `<option value="${esc(t)}">${esc(t)}</option>`).join('');
      }
      desenharTags();
      on(el, 'click', '[data-tirar]', (ev, b) => { tags.splice(tags.indexOf(b.dataset.tirar), 1); desenharTags(); });
      on(el, 'change', '#tag-add', (ev, s) => { if (s.value) { tags.push(s.value); desenharTags(); } });
      el.querySelector('#criar-tag').addEventListener('click', () => {
        const campo = el.querySelector('#tag-nova');
        const tag = st.criarTag(campo.value);
        if (tag && !tags.includes(tag)) tags.push(tag);
        campo.value = '';
        desenharTags();
      });

      el.querySelector('#f-item').addEventListener('submit', (ev) => {
        ev.preventDefault();
        const f = new FormData(ev.target);
        st.atualizarItem(it.id, {
          titulo: f.get('titulo').trim(), descricao: f.get('descricao').trim(), legenda: (f.get('legenda') || it.legenda).trim(),
          tags, responsaveis: f.get('responsaveis').split(',').map((s) => s.trim()).filter(Boolean),
        });
        toast('Item salvo.');
      });

      const clique = (id, fn) => { const b = el.querySelector('#' + id); if (b) b.addEventListener('click', fn); };
      clique('abrir', () => {
        window.open(it.url, '_blank', 'noopener');
        toast(`Link checado: ${App.STATUS[st.checarLink(it.id)].nome}.`);
      });
      clique('revisado', () => st.atualizarItem(it.id, { status: 'ok', ultimaChecagem: new Date().toISOString() }));
      clique('liberar', () => { st.atualizarItem(it.id, { fixado: false }); toast('A IA pode voltar a sugerir mudanças neste item.'); });
      clique('remover', async () => {
        if (await confirmar('Remover do app?', `"${it.titulo}" sai do app. O arquivo original não muda.`, 'Remover', true)) {
          st.removerItem(it.id);
          location.hash = '#/arvore';
        }
      });
      const novoLink = el.querySelector('#f-novo-link');
      if (novoLink) novoLink.addEventListener('submit', (ev) => {
        ev.preventDefault();
        if (st.trocarLink(it.id, new FormData(ev.target).get('url'))) toast('Link trocado.');
        else toast('Link inválido.', 'aviso');
      });
      on(el, 'change', 'input[name="arm"]', (ev, r) => st.atualizarItem(it.id, { armazenamento: r.value }));
      on(el, 'change', '#mover', (ev, s) => { if (st.moverItem(it.id, s.value, { manual: true })) toast('Item movido e fixado.'); });
      on(el, 'change', '#previa', (ev, input) => {
        const arquivo = input.files[0];
        if (!arquivo) return;
        const leitor = new FileReader();
        leitor.onload = () => { App.uiEstado.previas[it.id] = leitor.result; App.rerender(); };
        leitor.readAsDataURL(arquivo);
      });
    },
  };
})();
