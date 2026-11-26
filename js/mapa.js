/* Mapa da árvore de nós: os nós desenhados como um diagrama (Clientes → cliente → campanha → peça)
   que dá para arrastar, aproximar, abrir e fechar ramo por ramo, e onde dá para soltar itens.
   No Flutter: InteractiveViewer (arrastar e zoom) + CustomPaint (as ligações entre os nós). */
(function () {
  const { esc, icone } = App.ui;
  const st = () => App.store;
  const L = 204, A = 56, DX = 64, DY = 14; // largura e altura do nó; distância entre colunas e entre linhas
  const MIN = 0.3, MAX = 1.8;

  // Posições: cada folha visível ocupa uma linha; o nó pai fica na altura do meio dos filhos.
  // Pasta com contorno: ganha folga em volta (e espaço para o rótulo) e um retângulo tracejado na cor dela.
  const FOLGA = 14, FOLGA_TOPO = 34;
  function montar() {
    const u = App.uiEstado;
    const nos = [], ligacoes = [], areas = [];
    let cursor = 0, colunas = 0;
    function posicionar(n, nivel, pai) {
      const filhos = st().filhos(n ? n.id : null);
      const aberto = !n || !u.fechados[n.id];
      const p = { n, nivel, x: nivel * (L + DX), filhos: filhos.length, aberto };
      const inicio = nos.push(p) - 1;
      colunas = Math.max(colunas, nivel + 1);
      const contorno = n && App.ui.aparencia(n).contorno;
      if (contorno) cursor += FOLGA_TOPO;
      if (filhos.length && aberto) {
        const ys = filhos.map((f) => posicionar(f, nivel + 1, p).y);
        p.y = (ys[0] + ys[ys.length - 1]) / 2;
      } else { p.y = cursor; cursor += A + DY; }
      if (contorno) {
        const grupo = nos.slice(inicio);
        const topo = Math.min(...grupo.map((q) => q.y));
        const base = Math.max(...grupo.map((q) => q.y)) + A;
        const direita = Math.max(...grupo.map((q) => q.x + L + (q.filhos ? 18 : 0)));
        areas.push({ n, x: p.x - FOLGA, y: topo - FOLGA_TOPO + 4, w: direita - p.x + 2 * FOLGA, h: base - topo + FOLGA_TOPO - 4 + FOLGA });
        cursor += FOLGA;
      }
      if (pai) ligacoes.push([pai, p]);
      return p;
    }
    posicionar(null, 0, null);
    const largura = Math.max(colunas * (L + DX) - DX, ...areas.map((a) => a.x + a.w)) + 4;
    return { nos, ligacoes, areas, largura, altura: Math.max(A, cursor - DY) };
  }

  function cartao(p, sel, caminho, acoes) {
    if (!p.n) {
      const qtd = st().filhos(null).length;
      return `<div class="mapa-no mapa-raiz" data-no-raiz style="left:${p.x}px;top:${p.y}px">
        <div class="mapa-cartao">${icone('equipe')}<span class="mapa-nome">Clientes</span><span class="mapa-qtd">${qtd}</span></div></div>`;
    }
    const n = p.n;
    const problemas = st().itensDoNo(n.id, true).filter((i) => i.status === 'quebrado' || i.status === 'alterado').length;
    const escondidos = st().descendentes(n.id).length - 1;
    const classes = ['mapa-no', sel === n.id && 'selecionado', caminho.has(n.id) && 'no-caminho', n.privado && 'privado'].filter(Boolean).join(' ');
    return `<div class="${classes}" data-no-id="${n.id}" style="left:${p.x}px;top:${p.y}px">
      <button type="button" class="mapa-cartao" data-mapa-no="${n.id}" aria-label="Abrir ${esc(n.nome)}"${sel === n.id ? ' aria-current="true"' : ''}>
        ${App.ui.iconeNo(n)}${n.privado && App.ui.temIcone(n) ? `<span class="mapa-sinal" title="Nó privado">${icone('privado', 'mini')}</span>` : ''}<span class="mapa-nome" title="${esc(n.nome)}">${esc(n.nome)}</span>
        ${st().linkAtivo(n.id) ? `<span class="mapa-sinal" title="Compartilhado por link público">${icone('compartilhar', 'mini')}</span>` : ''}
        ${problemas ? `<span class="mapa-sinal perigo" title="${problemas} link(s) com problema">${icone('alerta', 'mini')}</span>` : ''}
        <span class="mapa-qtd">${st().itensDoNo(n.id, true).length}</span>
      </button>
      ${p.filhos ? `<button type="button" class="mapa-ramo${p.aberto ? '' : ' fechado'}" data-alternar="${n.id}" aria-expanded="${p.aberto}"
        aria-label="${p.aberto ? 'Fechar' : 'Abrir'} o ramo de ${esc(n.nome)}" title="${p.aberto ? 'Fechar o ramo' : `Abrir ${escondidos} subnó(s)`}">${p.aberto ? '−' : '+' + escondidos}</button>` : ''}
      ${sel === n.id ? acoes : ''}
    </div>`;
  }

  // HTML do mapa (o painel com cabeçalho é montado pela página da árvore).
  // acoes: a barra de ícones que aparece em cima da pasta escolhida.
  function html(sel, acoes = '') {
    const m = montar();
    const caminho = new Set(sel ? st().caminho(sel).map((n) => n.id) : []);
    const curva = ([a, b]) => {
      const x1 = a.x + L, y1 = a.y + A / 2, x2 = b.x, y2 = b.y + A / 2, xm = (x1 + x2) / 2;
      return `<path${b.n && caminho.has(b.n.id) ? ' class="no-caminho"' : ''} d="M${x1} ${y1}C${xm} ${y1} ${xm} ${y2} ${x2} ${y2}"/>`;
    };
    return `<div class="mapa-viewport" id="mapa" data-largura="${m.largura}" data-altura="${m.altura}">
        <div class="mapa-palco" id="mapa-palco" style="width:${m.largura}px;height:${m.altura}px">
          ${m.areas.map((a) => `<div class="mapa-area" data-no-id="${a.n.id}" style="left:${a.x}px;top:${a.y}px;width:${a.w}px;height:${a.h}px;--cor:${esc(App.ui.aparencia(a.n).cor)}"><span class="mapa-area-rotulo">${App.ui.iconeNo(a.n)}${esc(a.n.nome)}</span></div>`).join('')}
          <svg class="mapa-ligacoes" width="${m.largura}" height="${m.altura}" aria-hidden="true">${m.ligacoes.map(curva).join('')}</svg>
          ${m.nos.map((p) => cartao(p, sel, caminho, acoes)).join('')}
        </div>
        <div class="mapa-controles">
          <button type="button" class="btn secundario pequeno" data-zoom="-1" aria-label="Afastar" title="Afastar">${icone('menos')}</button>
          <span class="mapa-zoom" id="mapa-zoom">100%</span>
          <button type="button" class="btn secundario pequeno" data-zoom="1" aria-label="Aproximar" title="Aproximar">${icone('mais')}</button>
          <button type="button" class="btn secundario pequeno" data-zoom="0" aria-label="Ajustar à tela" title="Ajustar à tela">${icone('ajustar')}</button>
        </div>
      </div>`;
  }

  // Liga arrastar, zoom (botões, Ctrl + roda e pinça) e o clique nos nós. A vista fica em App.uiEstado.mapaVista.
  function ligar(raiz, aoSelecionar) {
    const u = App.uiEstado;
    const vp = raiz.querySelector('#mapa');
    if (!vp) return;
    const palco = vp.querySelector('#mapa-palco');
    const rotulo = vp.querySelector('#mapa-zoom');
    const largura = +vp.dataset.largura, altura = +vp.dataset.altura;
    const aplicar = () => {
      const v = u.mapaVista;
      palco.style.transform = `translate(${v.x}px, ${v.y}px) scale(${v.k})`;
      palco.style.setProperty('--k', v.k); // a barra de ícones mantém o mesmo tamanho em qualquer zoom
      rotulo.textContent = Math.round(v.k * 100) + '%';
    };
    const ajustar = () => {
      const w = vp.clientWidth, h = vp.clientHeight;
      if (!w || !h) return false; // painel escondido (celular mostrando os itens)
      // Tela estreita (celular): zoom que dá para ler, começando pelos clientes; o resto se vê arrastando para o lado.
      const k = Math.min(1, Math.max(w < 560 ? 0.6 : MIN, Math.min((w - 48) / largura, (h - 48) / altura)));
      const x = largura * k + 48 <= w ? (w - largura * k) / 2 : 16;
      u.mapaVista = { k, x, y: (h - altura * k) / 2 };
      return true;
    };
    const zoom = (fator, cx = vp.clientWidth / 2, cy = vp.clientHeight / 2) => {
      const v = u.mapaVista;
      const k = Math.min(MAX, Math.max(MIN, v.k * fator));
      u.mapaVista = { k, x: cx - (cx - v.x) * (k / v.k), y: cy - (cy - v.y) * (k / v.k) };
      aplicar();
    };

    if (!u.mapaVista && !ajustar()) return;
    // Nó escolhido fora do mapa (migalhas, subnós): traz para dentro da área visível.
    if (u.mapaCentrar) {
      u.mapaCentrar = false;
      const alvo = vp.querySelector('.mapa-no.selecionado');
      if (alvo) {
        const v = u.mapaVista, x = v.x + alvo.offsetLeft * v.k, y = v.y + alvo.offsetTop * v.k;
        if (x < 0 || y < 0 || x + L * v.k > vp.clientWidth || y + A * v.k > vp.clientHeight) {
          v.x = vp.clientWidth / 2 - (alvo.offsetLeft + L / 2) * v.k;
          v.y = vp.clientHeight / 2 - (alvo.offsetTop + A / 2) * v.k;
        }
      }
    }
    aplicar();

    vp.querySelectorAll('[data-zoom]').forEach((b) => b.addEventListener('click', () => {
      const z = +b.dataset.zoom;
      if (z) zoom(z > 0 ? 1.2 : 1 / 1.2); else { ajustar(); aplicar(); }
    }));
    // Ctrl + roda do mouse (e a pinça do touchpad, que chega assim) aproxima e afasta no ponto do cursor.
    vp.addEventListener('wheel', (ev) => {
      if (!ev.ctrlKey) return;
      ev.preventDefault();
      const r = vp.getBoundingClientRect();
      zoom(Math.exp(-ev.deltaY / 300), ev.clientX - r.left, ev.clientY - r.top);
    }, { passive: false });

    // Arrastar com um dedo ou o mouse move o mapa; dois dedos aproximam e afastam.
    const dedos = new Map();
    let inicio = null, arrastou = false, pinca = null;
    vp.addEventListener('pointerdown', (ev) => {
      if (ev.target.closest('.mapa-controles') || ev.button > 0) return;
      dedos.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      arrastou = false;
      inicio = { x: ev.clientX, y: ev.clientY, vx: u.mapaVista.x, vy: u.mapaVista.y };
      if (dedos.size === 2) {
        const [a, b] = [...dedos.values()];
        pinca = { d: Math.hypot(a.x - b.x, a.y - b.y), k: u.mapaVista.k };
      }
    });
    vp.addEventListener('pointermove', (ev) => {
      if (!dedos.has(ev.pointerId)) return;
      dedos.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      const r = vp.getBoundingClientRect();
      if (dedos.size === 2 && pinca) {
        const [a, b] = [...dedos.values()];
        arrastou = true;
        zoom((pinca.k * Math.hypot(a.x - b.x, a.y - b.y) / pinca.d) / u.mapaVista.k, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top);
        return;
      }
      const dx = ev.clientX - inicio.x, dy = ev.clientY - inicio.y;
      if (!arrastou && Math.hypot(dx, dy) < 5) return; // ainda é um clique
      if (!arrastou) { arrastou = true; vp.setPointerCapture(ev.pointerId); vp.classList.add('movendo'); }
      u.mapaVista.x = inicio.vx + dx;
      u.mapaVista.y = inicio.vy + dy;
      aplicar();
    });
    const soltar = (ev) => {
      dedos.delete(ev.pointerId);
      if (dedos.size < 2) pinca = null;
      if (dedos.size === 1) { const [a] = [...dedos.values()]; inicio = { x: a.x, y: a.y, vx: u.mapaVista.x, vy: u.mapaVista.y }; }
      if (!dedos.size) vp.classList.remove('movendo');
    };
    vp.addEventListener('pointerup', soltar);
    vp.addEventListener('pointercancel', soltar);
    // Depois de arrastar, o clique que o navegador dispara ao soltar não abre o nó.
    vp.addEventListener('click', (ev) => { if (arrastou) { ev.stopPropagation(); ev.preventDefault(); arrastou = false; } }, true);
    vp.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-mapa-no]');
      if (b) aoSelecionar(b.dataset.mapaNo);
    });
  }

  // Abre todos os ramos ou deixa só os clientes à vista.
  function abrirTudo(abrir) {
    const u = App.uiEstado;
    u.fechados = {};
    if (!abrir) st().filhos(null).forEach((n) => { if (st().filhos(n.id).length) u.fechados[n.id] = true; });
    App.rerender();
  }

  App.mapa = { html, ligar, abrirTudo };
})();
