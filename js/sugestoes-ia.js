/* Sugestões da IA no menu superior: um ícone de notificação no canto direito (com a quantidade num selo) que abre um popup
   logo abaixo dele. O popup minimiza, e a escolha fica salva neste navegador; no celular começa minimizado.
   Aparece em todas as telas do app, porque o menu superior é o mesmo em todas. */
(function () {
  const { esc, icone, on, toast } = App.ui;
  const st = () => App.store;
  const CHAVE = 'marca-sugestoes-minimizado';
  let animar = false; // a animação de entrada só roda quando a pessoa abre o popup (não a cada redesenho da tela)

  const minimizado = () => {
    const salvo = localStorage.getItem(CHAVE);
    return salvo === null ? window.matchMedia('(max-width: 760px)').matches : salvo === '1';
  };
  const pendentes = () => st().estado.sugestoes.filter((s) => st().item(s.itemId) && st().no(s.paraNoId));

  function html() {
    const comAnimacao = animar;
    animar = false;
    const lista = pendentes();
    const n = lista.length;
    const aberto = !minimizado();
    const titulo = n ? `A IA sugere ${n} mudança${n > 1 ? 's' : ''}` : 'Sugestões da IA';
    return `<button type="button" class="sugestoes-botao${aberto ? ' ativo' : ''}" id="sugestoes-alternar" aria-expanded="${aberto}" aria-controls="sugestoes-popup"
        aria-label="Sugestões da IA: ${n || 'nenhuma'} pendente${n === 1 ? '' : 's'}" title="${aberto ? 'Minimizar' : 'Abrir'} as sugestões da IA">
        ${icone('ia')}${n ? `<span class="sugestoes-qtd" aria-hidden="true">${n > 9 ? '9+' : n}</span>` : ''}</button>
      ${aberto ? `<aside class="sugestoes-popup${comAnimacao ? ' animar' : ''}" id="sugestoes-popup" aria-label="Sugestões da IA">
        <div class="sugestoes-cabeca">
          <span class="aviso-titulo">${icone('ia')} ${titulo}</span>
          <button type="button" class="acao-no" id="sugestoes-minimizar" aria-label="Minimizar as sugestões" title="Minimizar">${icone('menos')}</button>
        </div>
        ${n ? `<ul class="lista-sugestoes">${lista.map((s) => `<li>
          <span>Mover <strong>${esc(st().item(s.itemId).titulo)}</strong> para <strong>${esc(st().caminhoTexto(s.paraNoId))}</strong><span class="suave sugestao-motivo">${esc(s.motivo)}</span></span>
          <span class="acoes"><button class="btn pequeno primario" data-aceitar="${s.id}">Aceitar</button><button class="btn pequeno fantasma" data-recusar="${s.id}">Recusar</button></span>
        </li>`).join('')}</ul>
        <p class="suave pequeno">Nada é aplicado sem o seu aceite.</p>`
        : '<p class="suave">Nenhuma sugestão agora. Quando a IA achar um lugar melhor para alguma peça, ela avisa aqui.</p>'}
      </aside>` : ''}`;
  }

  function ligar(raiz) {
    const minimizar = (sim) => { localStorage.setItem(CHAVE, sim ? '1' : '0'); animar = !sim; App.rerender(); };
    on(raiz, 'click', '#sugestoes-alternar', () => minimizar(!minimizado()));
    on(raiz, 'click', '#sugestoes-minimizar', () => minimizar(true));
    on(raiz, 'click', '[data-aceitar]', (ev, b) => { st().aceitarSugestao(b.dataset.aceitar); toast('Sugestão aplicada. Dá para desfazer no histórico.'); });
    on(raiz, 'click', '[data-recusar]', (ev, b) => st().recusarSugestao(b.dataset.recusar));
  }

  App.sugestoesIA = { html, ligar };
})();
