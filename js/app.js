/* Roteador por hash (#/arvore, #/item/i1, #/adicionar?no=n3...), login e o layout com o menu lateral. */
(function () {
  const { icone, chipPlano, esc } = App.ui;
  // [grupo, [[endereço, rótulo, ícone, plano mínimo ou 'empresa']]]
  const MENU = [
    ['Organização', [['arvore', 'Árvore de nós', 'pasta'], ['adicionar', 'Adicionar itens', 'mais'], ['historico', 'Histórico', 'historico']]],
    ['IA e monitoramento', [['busca', 'Busca', 'busca'], ['reorganizacao', 'Reorganização mensal', 'reorganizar', 'promax'], ['relatorio', 'Relatório de links', 'relatorio', 'pro']]],
    ['Conta', [['contas', 'Contas conectadas', 'contas'], ['armazenamento', 'Armazenamento', 'armazenamento'], ['privacidade', 'Privacidade e IA', 'privado'],
      ['equipe', 'Equipe', 'equipe', 'empresa'], ['planos', 'Planos e assinatura', 'planos'], ['configuracoes', 'Configurações', 'config']]],
  ];

  function resolver() {
    const [caminho, consulta = ''] = location.hash.replace(/^#\/?/, '').split('?');
    const partes = caminho.split('/').filter(Boolean);
    const params = Object.fromEntries(new URLSearchParams(consulta));
    if (partes[0] === 'item') params.id = partes[1];
    if (partes[0] === 'publico') params.token = partes[1];
    return { nome: partes[0] || '', params };
  }

  const etiqueta = (exigencia) => (exigencia === 'empresa' ? '<span class="chip-plano">Empresa</span>' : exigencia ? chipPlano(exigencia) : '');

  let ultimaRota = '';
  function render() {
    const st = App.store;
    const conta = st.estado.conta;
    const { nome, params } = resolver();
    // Páginas públicas (o link público) abrem com ou sem login.
    // Sem login, só a tela de entrar; logado, a tela de entrar leva para dentro do app.
    const publica = !!(App.paginas[nome] && App.paginas[nome].publica);
    if (!publica && !conta.logado && nome !== 'login') { location.replace('#/login'); return; }
    if (!publica && conta.logado && (nome === 'login' || !App.paginas[nome])) { location.replace(conta.onboardingFeito ? '#/arvore' : '#/primeiro-acesso'); return; }

    const pagina = App.paginas[nome];
    const app = document.getElementById('app');
    const y = location.hash === ultimaRota ? window.scrollY : 0;
    ultimaRota = location.hash;
    document.title = `${pagina.titulo} — &Marca`;

    if (pagina.telaCheia) {
      app.innerHTML = '<main class="tela-cheia" id="conteudo"></main>';
      pagina.render(document.getElementById('conteudo'), params);
      window.scrollTo(0, y);
      return;
    }

    // Pensado como app: no computador e no tablet, o menu abre num popup pelo botão do canto inferior esquerdo;
    // no celular, uma barra de navegação inferior e o menu completo numa gaveta ("Mais").
    const ativo = nome === 'item' ? 'arvore' : nome;
    const demo = (classe) => `<div class="demo ${classe}" title="Controles só do protótipo, para testar o que muda em cada conta e plano">
            <span class="demo-rotulo">Demonstração</span>
            <select class="demo-tipo" aria-label="Tipo de conta"><option value="pessoal"${conta.tipo === 'pessoal' ? ' selected' : ''}>Pessoal</option><option value="empresa"${conta.tipo === 'empresa' ? ' selected' : ''}>Empresa</option></select>
            <select class="demo-plano" aria-label="Plano">${Object.values(App.PLANOS).map((p) => `<option value="${p.id}"${p.id === conta.plano ? ' selected' : ''}>${p.nome}</option>`).join('')}</select>
          </div>`;
    const naBarra = BARRA_INFERIOR.some(([id]) => id === ativo);
    const usuario = st.estado.usuario.nome;
    // O menu fica num popup aberto pelo botão do canto inferior esquerdo; a lateral fica para a lista de pastas.
    app.innerHTML = `<div class="layout">
      <aside class="lateral" id="lateral" aria-label="Menu e configurações">
        <nav aria-label="Menu principal">${MENU.map(([grupo, links]) => `<div class="nav-grupo"><h3>${grupo}</h3>${links.map(([id, rotulo, ic, exige]) =>
          `<a class="nav-link${ativo === id ? ' ativo' : ''}" href="#/${id}"${ativo === id ? ' aria-current="page"' : ''}>${icone(ic)}<span class="cresce">${rotulo}</span>${etiqueta(exige)}</a>`).join('')}</div>`).join('')}</nav>
        <div class="lateral-rodape">
          <span class="avatar" title="${esc(usuario)}">${esc(usuario.charAt(0).toUpperCase())}</span><span class="cresce nome-usuario">${esc(usuario)}</span>${chipPlano(conta.plano)}
          ${demo('demo-gaveta')}
        </div>
      </aside>
      <div class="principal">
        <header class="topo">
          <a class="marca marca-topo" href="#/arvore" title="&amp;Marca"><span class="marca-logo">&amp;</span></a>
          <h1>${pagina.titulo}</h1>
          ${demo('demo-topo')}
          ${App.dicas.botao(nome)}<div class="topo-extra" id="topo-extra">${App.sugestoesIA.html()}</div>
        </header>
        <main class="conteudo" id="conteudo"></main>
      </div>
      <button class="menu-botao" id="menu-botao" type="button" aria-haspopup="true" aria-expanded="false" aria-label="Menu e configurações" title="Menu e configurações">${icone('config')}<span class="avatar">${esc(usuario.charAt(0).toUpperCase())}</span></button>
      <nav class="barra-inferior" aria-label="Navegação principal">
        ${BARRA_INFERIOR.map(([id, rotulo, ic]) => `<a href="#/${id}"${ativo === id ? ' class="ativo" aria-current="page"' : ''}><span class="ind">${icone(ic)}</span>${rotulo}</a>`).join('')}
        <button type="button" id="abrir-menu"${naBarra ? '' : ' class="ativo"'} aria-label="Mais opções do menu"><span class="ind">${icone('menu')}</span>Mais</button>
      </nav>
      <div class="veu" id="veu"></div>
    </div>`;

    const conteudo = document.getElementById('conteudo');
    pagina.render(conteudo, params);
    App.ui.rotularTabelas(conteudo);
    App.sugestoesIA.ligar(document.getElementById('topo-extra'));
    App.dicas.ligar(document.querySelector('.layout'), nome); // popup de dicas: conta nova ou botão "?"

    const layout = document.querySelector('.layout');
    const botao = document.getElementById('menu-botao');
    const menu = (abrir) => { layout.classList.toggle('menu-aberto', abrir); botao.setAttribute('aria-expanded', String(abrir)); };
    document.getElementById('abrir-menu').addEventListener('click', () => menu(true));
    botao.addEventListener('click', () => menu(!layout.classList.contains('menu-aberto')));
    document.getElementById('veu').addEventListener('click', () => menu(false));
    document.querySelectorAll('.demo-plano').forEach((s) => s.addEventListener('change', (ev) => st.definirPlano(ev.target.value)));
    document.querySelectorAll('.demo-tipo').forEach((s) => s.addEventListener('change', (ev) => st.definirTipoConta(ev.target.value)));
    window.scrollTo(0, y);
  }

  const BARRA_INFERIOR = [['arvore', 'Árvore', 'pasta'], ['busca', 'Busca', 'busca'], ['adicionar', 'Adicionar', 'mais'], ['relatorio', 'Relatório', 'relatorio']];
  document.addEventListener('keydown', (ev) => {
    const layout = document.querySelector('.layout.menu-aberto');
    if (ev.key === 'Escape' && layout) layout.classList.remove('menu-aberto');
  });

  App.rerender = render;
  window.addEventListener('hashchange', render);
  render();
})();
