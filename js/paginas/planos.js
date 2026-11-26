/* Página: Planos e assinatura (comparação, cotas e teste grátis para empresas) */
(function () {
  const { esc, icone, on, toast, confirmar, data } = App.ui;
  // [recurso, Grátis, Pro, Pro Max] — true/false viram ✓/–, texto aparece como está
  const RECURSOS = [
    ['Árvore, importação e checagem ao abrir o link', true, true, true],
    ['Busca por título e tags', true, true, true],
    ['Relatório semanal de links', false, true, true],
    ['Relatórios avulsos', false, false, '5'],
    ['Busca com IA', false, '15% da cota do Pro Max', 'Cota completa'],
    ['Busca no conteúdo dos arquivos', false, false, 'Com aceite'],
    ['Reorganização mensal com IA', false, false, true],
  ];
  const COLUNA = { gratis: 1, pro: 2, promax: 3 };

  // CNPJ numérico ou alfanumérico (vale desde julho de 2026): cada caractere vale o código ASCII menos 48
  function cnpjValido(texto) {
    const c = String(texto).toUpperCase().replace(/[^0-9A-Z]/g, '');
    if (!/^[0-9A-Z]{12}\d{2}$/.test(c) || /^(.)\1+$/.test(c)) return false;
    const digito = (base) => {
      const pesos = base.length === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
      const resto = [...base].reduce((s, ch, i) => s + (ch.charCodeAt(0) - 48) * pesos[i], 0) % 11;
      return resto < 2 ? 0 : 11 - resto;
    };
    const d1 = digito(c.slice(0, 12));
    const d2 = digito(c.slice(0, 12) + d1);
    return c.slice(12) === `${d1}${d2}`;
  }

  const valor = (v) => (v === true ? `${icone('check')}<span class="sr">Sim</span>` : v === false ? '<span class="suave">–</span>' : esc(v));

  App.paginas.planos = {
    titulo: 'Planos e assinatura',
    render(el) {
      const st = App.store;
      const e = st.estado;
      const u = App.uiEstado;
      const tipo = u.planosTipo || e.conta.tipo;
      const p = st.plano();
      const links = e.itens.filter((i) => i.plataforma !== 'arquivo').length;

      el.innerHTML = `<div class="segmentado" role="tablist">${[['pessoal', 'Para pessoas'], ['empresa', 'Para empresas']].map(([t, rotulo]) =>
          `<button type="button" role="tab" class="seg${tipo === t ? ' ativo' : ''}" aria-selected="${tipo === t}" data-tipo="${t}">${rotulo}</button>`).join('')}</div>
        <p class="suave">${tipo === 'empresa' ? 'Planos de empresa permitem várias pessoas no mesmo repositório.' : 'Para quem trabalha sozinho.'}</p>
        <div class="planos-grade">${Object.values(App.PLANOS).map((pl) => {
          const atual = e.conta.plano === pl.id && e.conta.tipo === tipo;
          return `<section class="painel cartao-plano${atual ? ' atual' : ''}">
            <h2>${pl.nome}${tipo === 'empresa' ? ' <span class="suave pequeno">Empresa</span>' : ''}</h2>
            <div class="preco">Preço a definir</div>
            <ul class="lista-recursos">${RECURSOS.map((r) => `<li class="${r[COLUNA[pl.id]] === false ? 'sem' : ''}"><span class="rec-valor">${valor(r[COLUNA[pl.id]])}</span><span>${r[0]}</span></li>`).join('')}</ul>
            ${atual ? '<button class="btn secundario" disabled>Plano atual</button>' : `<button class="btn primario" data-plano="${pl.id}">Mudar para ${pl.nome}</button>`}
          </section>`;
        }).join('')}</div>
        <section class="painel">
          <h2>Uso das cotas</h2>
          <div class="tabela-rolagem"><table class="tabela"><tbody>
            <tr><td>Buscas com IA este mês</td><td class="num">${p.cotaIA ? `${Math.min(e.cotas.ia, p.cotaIA)} de ${p.cotaIA}` : 'Não incluído'}</td></tr>
            <tr><td>Relatórios avulsos</td><td class="num">${p.relatoriosAvulsos ? `${e.cotas.avulsos} de ${p.relatoriosAvulsos}` : '–'}</td></tr>
            <tr><td>Links verificados</td><td class="num">${links} de ${p.linksVerificados}</td></tr>
          </tbody></table></div>
        </section>
        ${tipo === 'empresa' ? `<section class="painel">
          <h2>Teste grátis de 30 dias para empresas</h2>
          ${e.conta.teste ? `<div class="aviso ok">${icone('check')}<div>Teste ativo até ${data(e.conta.teste.ate)} (CNPJ ${esc(e.conta.teste.cnpj)}). Avisamos por e-mail 3 dias antes da cobrança; dá para cancelar em um clique.</div></div>`
            : `<p>Um teste por empresa, ligado ao CNPJ. O cartão é pedido no início, você cancela em um clique e avisamos por e-mail 3 dias antes da cobrança.</p>
              <form id="f-teste" class="linha"><input name="cnpj" required placeholder="CNPJ (ex.: 11.222.333/0001-81)" aria-label="CNPJ"><button class="btn primario">Começar teste</button></form>
              <p class="suave pequeno">Protótipo: não pedimos cartão aqui.</p>`}
        </section>` : ''}
        ${e.conta.plano !== 'gratis' ? '<button class="btn fantasma perigo-texto alinhar-esquerda" id="cancelar">Cancelar assinatura</button>' : ''}`;

      on(el, 'click', '[data-tipo]', (ev, b) => { u.planosTipo = b.dataset.tipo; App.rerender(); });
      on(el, 'click', '[data-plano]', (ev, b) => { st.mudarPlano(tipo, b.dataset.plano); toast(`Plano alterado para ${App.PLANOS[b.dataset.plano].nome} (simulado).`); });
      on(el, 'click', '#cancelar', async () => {
        if (await confirmar('Cancelar a assinatura?', 'A conta volta para o plano Grátis. Os itens continuam na árvore.', 'Cancelar assinatura', true)) st.cancelarAssinatura();
      });
      const fTeste = el.querySelector('#f-teste');
      if (fTeste) fTeste.addEventListener('submit', (ev) => {
        ev.preventDefault();
        const cnpj = new FormData(fTeste).get('cnpj').trim();
        if (!cnpjValido(cnpj)) return toast('CNPJ inválido. Confira os números.', 'aviso');
        st.iniciarTeste(cnpj);
        toast('Teste de 30 dias começou.');
      });
    },
  };
})();
