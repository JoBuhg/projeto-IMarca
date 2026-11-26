/* Página: Árvore de nós (página inicial) */
(function () {
  const { esc, icone, on, toast, modal, confirmar, perguntar, cartaoItem, dataHora } = App.ui;
  const st = () => App.store;

  // ---------- Compartilhar por link público (RF57, RN48) ----------
  const urlPublica = (l) => `${location.href.split('#')[0]}#/publico/${l.token}`;
  function copiar(texto) {
    const feito = () => toast('Link copiado.');
    const antigo = () => {
      document.getElementById('m-link').select();
      try { document.execCommand('copy'); feito(); } catch (e) { toast('Selecione o link e copie com Ctrl+C.', 'aviso'); }
    };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(texto).then(feito, antigo);
    else antigo();
  }
  function abrirCompartilhar(sel) {
    const l = st().linkAtivo(sel.id);
    if (!l) {
      const qtd = st().itensDoNo(sel.id, true).length;
      const subnos = st().descendentes(sel.id).length - 1;
      modal({
        titulo: `Compartilhar "${sel.nome}"`,
        corpo: `<p>O link público mostra este nó e tudo o que está abaixo dele (${subnos} subnó(s) e ${qtd} item(ns)), só para leitura. Quem abre não precisa de conta e não vê o resto da árvore.</p>
          ${st().privadoEfetivo(sel.id) ? `<div class="aviso privado">${icone('privado')}<div>Este nó é privado para a IA, mas o link público mostra o conteúdo mesmo assim.</div></div>` : ''}`,
        botoes: [{ rotulo: 'Cancelar' }, { rotulo: 'Gerar link', classe: 'primario', acao: () => { st().gerarLinkPublico(sel.id); setTimeout(() => abrirCompartilhar(st().no(sel.id)), 0); } }],
      });
      return;
    }
    const url = urlPublica(l);
    modal({
      titulo: `Link público de "${sel.nome}"`,
      corpo: `<div class="link-copiar"><input id="m-link" readonly value="${esc(url)}" aria-label="Link público"><button class="btn secundario" id="m-copiar" type="button">${icone('copiar')} Copiar</button></div>
        <p class="suave pequeno">Só leitura e sem pedir conta. Gerado por ${esc(l.criadoPor)} em ${dataHora(l.criadoEm)}. Desativar corta o acesso na hora.</p>`,
      botoes: [
        { rotulo: 'Desativar link', classe: 'perigo', acao: () => { st().desativarLinkPublico(l.id); toast('Link desativado: quem abrir verá que ele não está mais disponível.'); } },
        { rotulo: 'Abrir', classe: 'secundario', acao: () => { window.open(url, '_blank'); return false; } },
        { rotulo: 'Fechar', classe: 'primario' },
      ],
    });
    document.getElementById('m-copiar').addEventListener('click', () => copiar(url));
  }

  // ---------- Personalizar pasta (RF55): ícone, logo da empresa, cor e contorno ----------
  const EMOJIS = ['🛍️', '☕', '🏭', '🏢', '🏪', '🍔', '🍕', '👕', '💄', '💻', '📱', '🚗', '🏥', '💊', '🎓', '🏠', '🌿', '🐾', '⚽', '🎵', '✈️', '🏦', '📚', '⭐'];
  const CORES = [['#4F46E5', 'Roxo'], ['#2563EB', 'Azul'], ['#0891B2', 'Ciano'], ['#16A34A', 'Verde'], ['#CA8A04', 'Mostarda'],
    ['#EA580C', 'Laranja'], ['#DC2626', 'Vermelho'], ['#DB2777', 'Rosa'], ['#8B5E3C', 'Marrom'], ['#475569', 'Cinza']];
  // O logo é reduzido para 128 × 128 px (sem cortar), para caber no navegador; no app, ele vai para o Supabase Storage.
  function lerLogo(arquivo) {
    return new Promise((pronto, falhou) => {
      if (!arquivo || !arquivo.type.startsWith('image/')) return falhou(new Error('não é imagem'));
      const leitor = new FileReader();
      leitor.onerror = () => falhou(new Error('leitura'));
      leitor.onload = () => {
        const img = new Image();
        img.onerror = () => falhou(new Error('imagem'));
        img.onload = () => {
          const T = 128, c = document.createElement('canvas');
          c.width = c.height = T;
          const w0 = img.naturalWidth || T, h0 = img.naturalHeight || T, k = Math.min(T / w0, T / h0);
          c.getContext('2d').drawImage(img, (T - w0 * k) / 2, (T - h0 * k) / 2, w0 * k, h0 * k);
          pronto(c.toDataURL('image/png'));
        };
        img.src = leitor.result;
      };
      leitor.readAsDataURL(arquivo);
    });
  }
  function abrirPersonalizar(sel) {
    const atual = App.ui.aparencia(sel);
    const escolha = { icone: atual.icone, cor: atual.cor, contorno: atual.contorno };
    const previa = () => `${App.ui.iconeNo({ ...sel, icone: escolha.icone, cor: escolha.cor }, 'grande')}<strong>${esc(sel.nome)}</strong>`;
    const opcao = (tipo, valor, conteudo, rotulo) =>
      `<button type="button" class="emoji-op" role="radio" data-tipo="${tipo}" data-valor="${valor}" aria-label="${rotulo}" title="${rotulo}">${conteudo}</button>`;
    modal({
      titulo: `Personalizar "${sel.nome}"`,
      corpo: `<div class="icone-previa" id="m-previa">${previa()}</div>
        <p class="pequeno"><strong>Logo da empresa</strong></p>
        <div class="logo-envio">
          <button type="button" class="btn secundario pequeno" id="m-enviar-logo">${icone('upload')} Enviar logo</button>
          <input type="file" id="m-logo" accept="image/*" hidden>
          <span class="suave pequeno">PNG, JPG ou SVG. O logo aparece no lugar do ícone e deixa fácil saber de quem é a pasta.</span>
        </div>
        <p class="pequeno"><strong>Ou um ícone</strong></p>
        <div class="grade-emojis" role="radiogroup" aria-label="Ícone">
          ${opcao('padrao', '', icone('pasta'), 'Pasta (padrão)')}${opcao('iniciais', '', 'Aa', 'Iniciais do nome')}${EMOJIS.map((e) => opcao('emoji', e, e, e)).join('')}
        </div>
        <p class="pequeno"><strong>Cor</strong> <span class="suave">(fundo do ícone e do contorno)</span></p>
        <div class="grade-cores" role="radiogroup" aria-label="Cor">${CORES.map(([cor, nome]) =>
          `<button type="button" class="cor-op" role="radio" data-cor="${cor}" style="--cor:${cor}" aria-label="${nome}" title="${nome}"></button>`).join('')}</div>
        <label class="check"><input type="checkbox" id="m-contorno"${escolha.contorno ? ' checked' : ''}> Contorno tracejado na árvore, em volta desta pasta e de tudo o que está dentro dela</label>`,
      botoes: [
        { rotulo: 'Cancelar' },
        { rotulo: 'Salvar', classe: 'primario', acao: (caixa) => st().personalizarNo(sel.id, { icone: escolha.icone, cor: escolha.cor, contorno: caixa.querySelector('#m-contorno').checked }) },
      ],
    });
    const caixa = document.querySelector('.modal');
    const marcar = () => {
      const ic = escolha.icone;
      caixa.querySelectorAll('.emoji-op').forEach((b) => {
        const sim = ic ? b.dataset.tipo === ic.tipo && (ic.tipo !== 'emoji' || b.dataset.valor === ic.valor) : b.dataset.tipo === 'padrao';
        b.classList.toggle('ativo', sim); b.setAttribute('aria-checked', String(sim));
      });
      caixa.querySelectorAll('.cor-op').forEach((b) => { const sim = b.dataset.cor === escolha.cor; b.classList.toggle('ativo', sim); b.setAttribute('aria-checked', String(sim)); });
      caixa.querySelector('#m-previa').innerHTML = previa();
    };
    caixa.addEventListener('click', (ev) => {
      const e = ev.target.closest('.emoji-op');
      if (e) { escolha.icone = e.dataset.tipo === 'padrao' ? null : e.dataset.tipo === 'emoji' ? { tipo: 'emoji', valor: e.dataset.valor } : { tipo: 'iniciais' }; marcar(); }
      const c = ev.target.closest('.cor-op');
      if (c) { escolha.cor = c.dataset.cor; marcar(); }
    });
    const arquivo = caixa.querySelector('#m-logo');
    caixa.querySelector('#m-enviar-logo').addEventListener('click', () => arquivo.click());
    arquivo.addEventListener('change', () => lerLogo(arquivo.files[0])
      .then((valor) => { escolha.icone = { tipo: 'logo', valor }; marcar(); })
      .catch(() => toast('Não foi possível ler essa imagem. Tente um PNG, JPG ou SVG.', 'aviso')));
    marcar();
  }

  function linhaNo(n, nivel) {
    const u = App.uiEstado;
    const filhos = st().filhos(n.id);
    const fechado = !!u.fechados[n.id];
    const ap = App.ui.aparencia(n);
    return `<li role="treeitem"${filhos.length ? ` aria-expanded="${!fechado}"` : ''}${ap.contorno ? ` class="com-contorno" style="--cor:${esc(ap.cor)}"` : ''}>
      <div class="no-linha${u.noSelecionado === n.id ? ' selecionado' : ''}${n.privado ? ' privado' : ''}" data-no-id="${n.id}" draggable="${!n.fixo}" style="--nivel:${nivel}">
        ${filhos.length ? `<button class="no-seta${fechado ? '' : ' aberta'}" data-alternar="${n.id}" aria-label="${fechado ? 'Abrir' : 'Fechar'} ${esc(n.nome)}">${icone('seta', 'mini')}</button>` : '<span class="no-seta"></span>'}
        ${App.ui.iconeNo(n)}<span class="no-nome">${esc(n.nome)}</span>${n.privado && App.ui.temIcone(n) ? `<span class="no-publico" title="Nó privado">${icone('privado', 'mini')}</span>` : ''}${st().linkAtivo(n.id) ? `<span class="no-publico" title="Compartilhado por link público">${icone('compartilhar', 'mini')}</span>` : ''}<span class="no-qtd">${st().itensDoNo(n.id, true).length}</span>
      </div>
      ${filhos.length && !fechado ? `<ul role="group">${filhos.map((f) => linhaNo(f, nivel + 1)).join('')}</ul>` : ''}
    </li>`;
  }

  // Ações da pasta numa barra pequena, só com ícones (o nome aparece ao passar o mouse e para leitores de tela).
  function acoesNo(sel, classe = '') {
    const b = (acao, ic, rotulo, extra = '') =>
      `<button type="button" class="acao-no${extra}" data-acao-no="${acao}" aria-label="${rotulo}" title="${rotulo}">${icone(ic)}</button>`;
    return `<div class="acoes-no ${classe}" role="toolbar" aria-label="Ações de ${esc(sel.nome)}">
      <a class="acao-no primaria" href="#/adicionar?no=${sel.id}" aria-label="Adicionar item" title="Adicionar item">${icone('mais')}</a>
      ${b('novo-subno', 'novaPasta', 'Novo subnó')}
      ${sel.fixo ? '' : `${b('compartilhar', 'compartilhar', st().linkAtivo(sel.id) ? 'Ver o link público' : 'Compartilhar por link público', st().linkAtivo(sel.id) ? ' ligada' : '')}
      ${b('renomear', 'editar', 'Renomear')}
      ${b('personalizar', 'paleta', 'Personalizar pasta')}
      ${b('privado', 'privado', sel.privado ? 'Privacidade do nó' : 'Tornar privado', sel.privado ? ' ligada' : '')}
      ${b('excluir', 'lixo', 'Excluir', ' perigo')}`}
    </div>`;
  }

  function painelItens(sel) {
    const u = App.uiEstado;
    const e = st().estado;
    if (!sel) return '<div class="vazio">Crie o primeiro cliente para começar.</div>';
    const caminho = st().caminho(sel.id);
    const subnos = st().filhos(sel.id);
    let itens = st().itensDoNo(sel.id);
    if (u.filtroTag) itens = itens.filter((i) => i.tags.includes(u.filtroTag));
    if (u.filtroStatus) itens = itens.filter((i) => i.status === u.filtroStatus);
    const podeDesfazer = e.historico.some((h) => st().catDe(h) === 'movimentos' && h.desfazer && !h.desfeito);
    const privadoAcima = !sel.privado && st().privadoEfetivo(sel.id);

    return `<button class="btn fantasma pequeno so-celular voltar-arvore" id="voltar-arvore" type="button">${icone('voltar')} Clientes</button>
      <div class="itens-topo">
        <div>
          <nav class="migalhas" aria-label="Caminho">${caminho.slice(0, -1).map((n) => `<a href="#" data-selecionar="${n.id}">${esc(n.nome)}</a>${icone('seta', 'mini')}`).join('')}</nav>
          <h2 class="titulo-no">${App.ui.temIcone(sel) ? App.ui.iconeNo(sel, 'grande') : ''}${sel.privado ? icone('privado') : ''}${esc(sel.nome)}</h2>
        </div>
        ${acoesNo(sel, 'no-painel')}
      </div>
      ${sel.privado || privadoAcima ? `<div class="aviso privado">${icone('privado')}<div><strong>Nó privado.</strong> A IA vê só o nome, a descrição e a quantidade de itens; nada aqui dentro é analisado. A checagem de links continua.
        ${sel.privado && sel.descricao ? `<br><span class="suave">Descrição que a IA vê: “${esc(sel.descricao)}”</span>` : ''}${privadoAcima ? '<br><span class="suave">A marcação vem de um nó acima.</span>' : ''}</div></div>` : ''}
      ${st().linkAtivo(sel.id) ? `<div class="aviso info">${icone('compartilhar')}<div><strong>Compartilhado por link público.</strong> Quem tem o link vê este nó e o que está abaixo dele, só para leitura. <button class="link" id="ver-link" type="button">Ver o link</button></div></div>` : ''}
      <div class="filtros">
        <select id="filtro-tag" aria-label="Filtrar por tag"><option value="">Todas as tags</option>${st().todasTags().map((t) => `<option value="${esc(t)}"${u.filtroTag === t ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>
        <select id="filtro-status" aria-label="Filtrar por status"><option value="">Todos os status</option>${Object.entries(App.STATUS).map(([k, s]) => `<option value="${k}"${u.filtroStatus === k ? ' selected' : ''}>${s.nome}</option>`).join('')}</select>
        <button class="btn fantasma pequeno" id="desfazer"${podeDesfazer ? '' : ' disabled'}>${icone('desfazer')} Desfazer último movimento</button>
      </div>
      ${subnos.length ? `<div class="subnos">${subnos.map((n) => `<button class="subno" data-selecionar="${n.id}" data-no-id="${n.id}">${App.ui.iconeNo(n)}<span>${esc(n.nome)}</span><span class="suave pequeno">${st().itensDoNo(n.id, true).length} itens</span></button>`).join('')}</div>` : ''}
      ${itens.length ? `<div class="grade-itens">${itens.map(cartaoItem).join('')}</div>`
        : `<div class="vazio">${u.filtroTag || u.filtroStatus ? 'Nenhum item com esses filtros.' : 'Nenhum item direto neste nó.'}</div>`}`;
  }

  function selecionar(id, doMapa) {
    const u = App.uiEstado;
    u.noSelecionado = id;
    u.mapaCentrar = !doMapa; // escolhido fora do mapa: o mapa traz o nó para a área visível
    u.verItens = true; // no celular, abre o conteúdo do nó (lista → detalhe)
    st().caminho(id).forEach((n) => { u.fechados[n.id] = false; });
    App.rerender();
    if (window.matchMedia('(max-width: 760px)').matches) window.scrollTo(0, 0);
  }

  App.paginas.arvore = {
    titulo: 'Árvore de nós',
    render(el) {
      const u = App.uiEstado;
      if (!st().no(u.noSelecionado)) u.noSelecionado = (st().filhos(null)[0] || {}).id;
      const sel = st().no(u.noSelecionado);

      const mapa = u.modoArvore === 'mapa';
      const modos = `<div class="segmentado" role="radiogroup" aria-label="Modo de visualização">${[['mapa', 'Mapa'], ['lista', 'Lista']].map(([id, rotulo]) =>
        `<button type="button" class="seg${u.modoArvore === id ? ' ativo' : ''}" role="radio" aria-checked="${u.modoArvore === id}" data-modo-arvore="${id}">${icone(id)} ${rotulo}</button>`).join('')}</div>`;

      el.innerHTML = `<div class="arvore-grade${mapa ? ' modo-mapa' : ''}${u.verItens ? ' mostrando-itens' : ''}">
          <section class="painel arvore-painel${mapa ? ' mapa-painel' : ''}">
            <div class="painel-topo"${mapa ? '' : ' data-no-raiz'}>
              <h2>Clientes</h2>
              <button class="btn pequeno secundario" id="novo-cliente">${icone('mais')} Cliente</button>
            </div>
            <div class="arvore-ferramentas">${modos}${mapa ? `<span class="cresce"></span>
              <button type="button" class="btn fantasma pequeno" id="abrir-tudo">${icone('expandir')} Abrir tudo</button>
              <button type="button" class="btn fantasma pequeno" id="so-clientes">${icone('recolher')} Só clientes</button>` : ''}</div>
            ${mapa ? App.mapa.html(sel && sel.id, sel ? acoesNo(sel, 'mapa-acoes') : '') : `<ul class="arvore" role="tree">${st().filhos(null).map((n) => linhaNo(n, 0)).join('')}</ul>`}
          </section>
          <div class="arvore-lado">
            <section class="painel itens-painel">${painelItens(sel)}</section>
          </div>
        </div>`;

      // Mapa interativo ou lista
      on(el, 'click', '[data-modo-arvore]', (ev, b) => { u.modoArvore = b.dataset.modoArvore; App.rerender(); });
      if (mapa) App.mapa.ligar(el, (id) => selecionar(id, true));

      // Navegação na árvore
      on(el, 'click', '[data-alternar]', (ev, b) => { u.fechados[b.dataset.alternar] = !u.fechados[b.dataset.alternar]; App.rerender(); });
      on(el, 'click', '.no-linha', (ev, linha) => { if (!ev.target.closest('[data-alternar]')) selecionar(linha.dataset.noId); });
      on(el, 'click', '[data-selecionar]', (ev, a) => { ev.preventDefault(); selecionar(a.dataset.selecionar); });


      // Ações do nó
      // Liga pelo id e também pelos botões da barra de ícones (data-acao-no), que pode aparecer no mapa e no painel.
      const clique = (id, fn) => el.querySelectorAll(`#${id}, [data-acao-no="${id}"]`).forEach((b) => b.addEventListener('click', fn));
      clique('novo-cliente', async () => { const nome = await perguntar('Novo cliente', 'Nome do cliente'); if (nome) selecionar(st().criarNo(nome, null).id); });
      clique('novo-subno', async () => { const nome = await perguntar('Novo subnó', `Nome do subnó dentro de "${sel.nome}"`); if (nome) selecionar(st().criarNo(nome, sel.id).id); });
      clique('abrir-tudo', () => App.mapa.abrirTudo(true));
      clique('so-clientes', () => App.mapa.abrirTudo(false));
      clique('voltar-arvore', () => { u.verItens = false; App.rerender(); window.scrollTo(0, 0); });
      clique('compartilhar', () => abrirCompartilhar(sel));
      clique('ver-link', () => abrirCompartilhar(sel));
      clique('personalizar', () => abrirPersonalizar(sel));
      clique('renomear', async () => { const nome = await perguntar('Renomear nó', 'Novo nome', sel.nome); if (nome) st().renomearNo(sel.id, nome); });
      clique('excluir', async () => {
        const qtd = st().itensDoNo(sel.id, true).length;
        if (await confirmar(`Excluir "${sel.nome}"?`, `O nó, os subnós e ${qtd} item(ns) saem só do app. Os arquivos na plataforma de origem não mudam.`, 'Excluir', true)) st().excluirNo(sel.id);
      });
      clique('privado', () => modal({
        titulo: 'Nó privado',
        corpo: `<label class="check"><input type="checkbox" id="m-privado"${sel.privado ? ' checked' : ''}> Marcar "${esc(sel.nome)}" como privado</label>
          <label class="campo"><span>Descrição que a IA pode ver</span><textarea id="m-desc" rows="3" placeholder="Ex.: Informações da equipe de administradores da empresa XXX">${esc(sel.descricao)}</textarea></label>
          <p class="suave pequeno">A marcação vale para tudo abaixo. A IA vê só o nome, esta descrição e a quantidade de itens.</p>`,
        botoes: [{ rotulo: 'Cancelar' }, { rotulo: 'Salvar', classe: 'primario', acao: (m) => st().definirPrivado(sel.id, m.querySelector('#m-privado').checked, m.querySelector('#m-desc').value.trim()) }],
      }));
      clique('desfazer', () => { const r = st().desfazerUltimo(); toast(r.ok ? 'Último movimento desfeito.' : r.erro, r.ok ? '' : 'aviso'); });
      on(el, 'change', '#filtro-tag', (ev, s) => { u.filtroTag = s.value; App.rerender(); });
      on(el, 'change', '#filtro-status', (ev, s) => { u.filtroStatus = s.value; App.rerender(); });

      // Arrastar e soltar (itens e nós)
      on(el, 'dragstart', '[data-item-id], .no-linha[draggable="true"]', (ev, alvo) => {
        ev.dataTransfer.setData('text/plain', alvo.dataset.itemId ? 'item:' + alvo.dataset.itemId : 'no:' + alvo.dataset.noId);
        ev.dataTransfer.effectAllowed = 'move';
        alvo.classList.add('arrastando');
      });
      on(el, 'dragend', '.arrastando', (ev, alvo) => alvo.classList.remove('arrastando'));
      const alvoDe = (ev) => ev.target.closest('[data-no-id], [data-no-raiz]');
      el.addEventListener('dragover', (ev) => {
        const a = alvoDe(ev);
        if (!a) return;
        ev.preventDefault();
        el.querySelectorAll('.alvo').forEach((x) => x !== a && x.classList.remove('alvo'));
        a.classList.add('alvo');
      });
      el.addEventListener('dragleave', (ev) => { const a = alvoDe(ev); if (a && !a.contains(ev.relatedTarget)) a.classList.remove('alvo'); });
      el.addEventListener('drop', (ev) => {
        const a = alvoDe(ev);
        if (!a) return;
        ev.preventDefault();
        a.classList.remove('alvo');
        const [tipo, id] = (ev.dataTransfer.getData('text/plain') || '').split(':');
        const destino = a.dataset.noId || null;
        if (tipo === 'item') {
          if (!destino) return toast('Itens precisam ficar dentro de um nó.', 'aviso');
          if (st().moverItem(id, destino, { manual: true })) toast('Item movido e fixado: a IA não vai movê-lo de novo.');
        } else if (tipo === 'no' && id !== destino) {
          if (!st().moverNo(id, destino)) toast('Esse nó não pode ir para lá.', 'aviso');
        }
      });
    },
  };
})();
