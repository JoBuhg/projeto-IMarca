/* Componentes e utilidades de tela usados por todas as páginas. */
(function () {
  App.paginas = {};
  // Estado só da interface (não é salvo): nó aberto, filtros, busca etc.
  App.uiEstado = {
    noSelecionado: 'n1', fechados: {}, filtroTag: '', filtroStatus: '',
    verItens: false, // no celular, a árvore funciona como lista → detalhe
    modoArvore: 'mapa', mapaVista: null, mapaCentrar: false, // mapa interativo (padrão) ou lista

    busca: { texto: '', modo: 'simples', resultado: null },
    adicionarAba: 'link', previas: {}, ultimoAdicionado: null,
    arquivosPendentes: [], // arquivos escolhidos em Adicionar, esperando a pessoa confirmar depois da prévia
    historicoFiltro: { tipo: '', pessoa: '', soDesfazer: false },
    loginModo: 'entrar', passo: 1, planoEscolhido: 'gratis', planosTipo: null,
  };

  const ICONES = {
    pasta: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
    entrada: '<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
    novaPasta: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/><line x1="12" y1="11" x2="12" y2="17"/><line x1="9" y1="14" x2="15" y2="14"/>',
    sorriso: '<circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/>',
    paleta: '<circle cx="13.5" cy="6.5" r="1"/><circle cx="17.5" cy="10.5" r="1"/><circle cx="8.5" cy="7.5" r="1"/><circle cx="6.5" cy="12.5" r="1"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.93 0 1.65-.75 1.65-1.69 0-.44-.18-.84-.44-1.13-.29-.29-.44-.65-.44-1.13a1.64 1.64 0 0 1 1.67-1.67h2c3.05 0 5.55-2.5 5.55-5.55C21.97 6.01 17.46 2 12 2z"/>',
    menos: '<line x1="5" y1="12" x2="19" y2="12"/>',
    ajustar: '<path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>',
    mapa: '<rect x="9" y="2" width="6" height="6" rx="1"/><rect x="2" y="16" width="6" height="6" rx="1"/><rect x="16" y="16" width="6" height="6" rx="1"/><path d="M5 16v-3h14v3M12 8v5"/>',
    lista: '<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>',
    mais: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    busca: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
    relatorio: '<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>',
    privado: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    imagem: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>',
    arquivo: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
    planilha: '<rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="3" x2="9" y2="21"/>',
    video: '<polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/>',
    instagram: '<rect x="2" y="2" width="20" height="20" rx="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/>',
    linkedin: '<path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/>',
    globo: '<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
    pin: '<line x1="12" y1="17" x2="12" y2="22"/><path d="M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z"/>',
    nuvem: '<path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/>',
    caixa: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><polyline points="3 8 12 13 21 8"/><line x1="12" y1="13" x2="12" y2="21"/>',
    ajuda: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    dispositivo: '<rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>',
    externo: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>',
    desfazer: '<polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/>',
    seta: '<polyline points="9 18 15 12 9 6"/>',
    voltar: '<polyline points="15 18 9 12 15 6"/>',
    menu: '<line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>',
    alerta: '<path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    lixo: '<polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    editar: '<path d="M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
    atualizar: '<polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>',
    email: '<path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>',
    ia: '<path d="M12 3l1.9 5.8L20 10l-6.1 1.2L12 17l-1.9-5.8L4 10l6.1-1.2z"/>',
    x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    historico: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    reorganizar: '<polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/>',
    contas: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    armazenamento: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>',
    equipe: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    planos: '<rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/>',
    config: '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>',
    sair: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
    compartilhar: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>',
    copiar: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    olho: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
    recolher: '<polyline points="11 17 6 12 11 7"/><polyline points="18 17 13 12 18 7"/>',
    expandir: '<polyline points="13 17 18 12 13 7"/><polyline points="6 17 11 12 6 7"/>',
  };

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const icone = (nome, classe = '') => `<svg class="ico ${classe}" viewBox="0 0 24 24" aria-hidden="true">${ICONES[nome] || ''}</svg>`;

  // Delegação de eventos: um ouvinte na raiz da página atende todos os elementos que casam com o seletor
  function on(raiz, evento, seletor, fn) {
    raiz.addEventListener(evento, (ev) => {
      const alvo = ev.target.closest(seletor);
      if (alvo && raiz.contains(alvo)) fn(ev, alvo);
    });
  }

  const dataHora = (iso) => new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  const data = (iso) => new Date(iso).toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' });
  const formatarMB = (mb) => (mb >= 1024 ? `${(mb / 1024).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} GB` : `${mb.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} MB`);

  function toast(msg, tipo = '') {
    const t = document.createElement('div');
    t.className = 'toast ' + tipo;
    t.textContent = msg;
    document.getElementById('toasts').appendChild(t);
    setTimeout(() => t.classList.add('saindo'), 3000);
    setTimeout(() => t.remove(), 3400);
  }

  // Janela de diálogo simples. botoes: [{ rotulo, classe, acao(modal) }]; acao que devolve false mantém aberta.
  function modal({ titulo, corpo, botoes = [], aoFechar }) {
    const raiz = document.getElementById('modal-raiz');
    raiz.innerHTML = `<div class="modal-fundo"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-titulo">
      <h2 id="modal-titulo">${esc(titulo)}</h2><div class="modal-corpo">${corpo}</div>
      <div class="modal-acoes">${botoes.map((b, i) => `<button class="btn ${b.classe || 'secundario'}" data-i="${i}">${esc(b.rotulo)}</button>`).join('')}</div>
    </div></div>`;
    let aberto = true;
    const fechar = () => {
      if (!aberto) return;
      aberto = false;
      raiz.innerHTML = '';
      document.removeEventListener('keydown', teclas);
      if (aoFechar) aoFechar();
    };
    const teclas = (ev) => { if (ev.key === 'Escape') fechar(); };
    document.addEventListener('keydown', teclas);
    const caixa = raiz.querySelector('.modal');
    raiz.querySelector('.modal-fundo').addEventListener('click', (ev) => { if (ev.target === ev.currentTarget) fechar(); });
    raiz.querySelectorAll('[data-i]').forEach((b) => b.addEventListener('click', () => {
      const def = botoes[+b.dataset.i];
      if (!def.acao || def.acao(caixa) !== false) fechar();
    }));
    const foco = caixa.querySelector('input, textarea, select') || caixa.querySelector('.modal-acoes .btn:last-child');
    if (foco) foco.focus();
    return fechar;
  }
  function confirmar(titulo, texto, rotuloOk = 'Confirmar', perigo = false) {
    return new Promise((resolver) => {
      let resposta = false;
      modal({
        titulo, corpo: `<p>${esc(texto)}</p>`, aoFechar: () => resolver(resposta),
        botoes: [{ rotulo: 'Cancelar' }, { rotulo: rotuloOk, classe: perigo ? 'perigo' : 'primario', acao: () => { resposta = true; } }],
      });
    });
  }
  function perguntar(titulo, rotulo, valor = '') {
    return new Promise((resolver) => {
      let resposta = null;
      const ok = (m) => {
        const v = m.querySelector('input').value.trim();
        if (!v) return false;
        resposta = v;
      };
      const fechar = modal({
        titulo, corpo: `<label class="campo"><span>${esc(rotulo)}</span><input value="${esc(valor)}"></label>`,
        aoFechar: () => resolver(resposta),
        botoes: [{ rotulo: 'Cancelar' }, { rotulo: 'Salvar', classe: 'primario', acao: ok }],
      });
      const entrada = document.querySelector('#modal-raiz input');
      entrada.select();
      entrada.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' && ok(document.querySelector('#modal-raiz .modal')) !== false) fechar();
      });
    });
  }

  const badgeStatus = (s) => `<span class="badge ${App.STATUS[s].cor}"><span class="ponto"></span>${App.STATUS[s].nome}</span>`;
  const badgeArmazenamento = (m) => `<span class="badge claro">${icone(App.ARMAZENAMENTO[m].icone, 'mini')}${App.ARMAZENAMENTO[m].nome}</span>`;
  const chipPlano = (id) => `<span class="chip-plano ${id}">${App.PLANOS[id].nome}</span>`;

  const CORES = ['#6366f1', '#0ea5e9', '#14b8a6', '#f59e0b', '#ec4899', '#8b5cf6', '#22c55e', '#ef4444'];
  function corDe(id) {
    let h = 0;
    for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return CORES[h % CORES.length];
  }
  function miniatura(it, grande = false) {
    const previa = App.uiEstado.previas[it.id];
    if (previa) return `<div class="miniatura${grande ? ' grande' : ''}"><img src="${previa}" alt=""></div>`;
    return `<div class="miniatura${grande ? ' grande' : ''}" style="--cor:${corDe(it.id)}">${icone(App.TIPO_ICONE[it.tipo] || 'arquivo')}</div>`;
  }
  const corpoCartao = (it, novo) => `${miniatura(it)}
      <div class="cartao-corpo">
        <div class="cartao-titulo" title="${esc(it.titulo)}">${it.fixado ? `<span class="fixado" title="Fixado: a IA não move este item">${icone('pin', 'mini')}</span>` : ''}${esc(it.titulo)}</div>
        <div class="cartao-meta">${esc(App.TIPOS[it.tipo])} · ${esc(App.PLATAFORMAS[it.plataforma].nome)}</div>
        <div class="cartao-badges">${novo ? '<span class="badge novo">Novo</span>' : ''}${it.plataforma === 'arquivo' ? '' : badgeStatus(it.status)}${badgeArmazenamento(it.armazenamento)}</div>
      </div>`;
  function cartaoItem(it) {
    return `<a class="cartao-item" href="#/item/${it.id}" draggable="true" data-item-id="${it.id}">${corpoCartao(it)}</a>`;
  }
  // O mesmo cartão, sem link e sem arrastar, para a prévia de Adicionar itens; novo = item que ainda vai entrar.
  const cartaoPrevia = (it, novo) => `<div class="cartao-item cartao-previa${novo ? ' novo' : ''}">${corpoCartao(it, novo)}</div>`;
  // Aparência da pasta (RF55): ícone (pasta, iniciais, emoji ou logo da empresa), cor e contorno na árvore.
  const COR_PADRAO = '#4F46E5';
  const iniciais = (nome) => nome.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
  function aparencia(n) {
    let ic = n && n.icone;
    if (ic && !ic.tipo) ic = ic.simbolo ? { tipo: 'emoji', valor: ic.simbolo } : { tipo: 'iniciais' }; // formato antigo { simbolo, cor }
    return { icone: ic || null, cor: (n && (n.cor || (n.icone && n.icone.cor))) || COR_PADRAO, contorno: !!(n && n.contorno) };
  }
  function iconeNo(n, classe = '') {
    const { icone: ic, cor } = aparencia(n);
    const cls = (extra) => `no-icone${extra}${classe ? ' ' + classe : ''}`;
    if (ic && ic.tipo === 'logo') return `<span class="${cls(' logo')}" style="--cor:${esc(cor)}" aria-hidden="true"><img src="${esc(ic.valor)}" alt=""></span>`;
    if (ic && ic.tipo === 'emoji') return `<span class="${cls('')}" style="--cor:${esc(cor)}" aria-hidden="true">${esc(ic.valor)}</span>`;
    if (ic && ic.tipo === 'iniciais') return `<span class="${cls(' iniciais')}" style="--cor:${esc(cor)}" aria-hidden="true">${esc(iniciais(n.nome))}</span>`;
    return icone(n && n.privado ? 'privado' : n && (n.fixo || n.id === 'n0') ? 'entrada' : 'pasta');
  }
  const temIcone = (n) => !!aparencia(n).icone;

  function opcoesNos(selecionado) {
    const st = App.store;
    return st.estado.nos
      .map((n) => ({ id: n.id, texto: st.caminhoTexto(n.id), empresa: st.caminho(n.id)[0] }))
      .sort((a, b) => a.texto.localeCompare(b.texto, 'pt-BR'))
      .map((n) => `<option value="${n.id}"${n.id === selecionado ? ' selected' : ''}>${n.empresa && aparencia(n.empresa).icone && aparencia(n.empresa).icone.tipo === 'emoji' ? esc(aparencia(n.empresa).icone.valor) + ' ' : ''}${esc(n.texto)}</option>`)
      .join('');
  }
  const bloqueio = (titulo, texto, planoId) => `<section class="painel bloqueio">
      <div class="bloqueio-icone">${icone('privado')}</div><h2>${esc(titulo)}</h2><p>${esc(texto)}</p>
      <p>Disponível a partir do ${chipPlano(planoId)}. Use o seletor "Plano" no topo para testar.</p></section>`;

  // No celular as tabelas viram cartões: cada célula ganha o título da coluna (data-label), mostrado pelo CSS.
  function rotularTabelas(raiz) {
    raiz.querySelectorAll('table.tabela').forEach((t) => {
      const titulos = [...t.querySelectorAll('thead th')].map((th) => (th.querySelector('.sr') ? '' : th.textContent.trim()));
      t.querySelectorAll('tbody tr').forEach((tr) => [...tr.children].forEach((td, i) => { if (titulos[i]) td.dataset.label = titulos[i]; }));
    });
  }

  App.ui = { esc, icone, iconeNo, temIcone, aparencia, on, toast, modal, confirmar, perguntar, dataHora, data, formatarMB, badgeStatus, badgeArmazenamento, chipPlano, miniatura, cartaoItem, cartaoPrevia, opcoesNos, bloqueio, rotularTabelas };
})();
