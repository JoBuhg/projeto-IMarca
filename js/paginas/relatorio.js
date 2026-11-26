/* Página: Relatório de links (Pro e Pro Max) */
(function () {
  const { esc, icone, on, toast, badgeStatus, chipPlano, data, bloqueio } = App.ui;

  App.paginas.relatorio = {
    titulo: 'Relatório de links',
    render(el) {
      const st = App.store;
      const e = st.estado;
      const p = st.plano();
      if (!p.relatorio) {
        el.innerHTML = bloqueio('Relatório de links', 'Toda segunda-feira, um resumo de quais links estão OK, alterados ou quebrados, por plataforma. No Grátis, o status de cada link aparece quando você tenta abri-lo.', 'pro');
        return;
      }
      const r = st.relatorio();
      const restantes = p.relatoriosAvulsos - e.cotas.avulsos;
      const statusLista = Object.entries(App.STATUS);

      el.innerHTML = `<section class="painel">
          <div class="painel-topo">
            <div><h2>Relatório de ${data(r.data)}</h2>
              <p class="suave">Gerado toda segunda-feira. ${r.porStatus.total} de ${p.linksVerificados} links monitorados no plano.</p></div>
            ${p.relatoriosAvulsos
              ? `<button class="btn secundario" id="avulso"${restantes > 0 ? '' : ' disabled'}>${icone('atualizar')} Gerar agora (restam ${restantes} de ${p.relatoriosAvulsos})</button>`
              : `<span class="suave pequeno">Relatórios avulsos: ${chipPlano('promax')}</span>`}
          </div>
          <div class="kpis">${statusLista.map(([k, s]) => `<div class="kpi ${s.cor}"><div class="kpi-valor">${r.porStatus[k]}</div><div class="kpi-rotulo">${s.nome}</div></div>`).join('')}</div>
        </section>
        <section class="painel">
          <h2>Por plataforma</h2>
          <div class="tabela-rolagem"><table class="tabela">
            <thead><tr><th>Plataforma</th>${statusLista.map(([, s]) => `<th class="num">${s.nome}</th>`).join('')}<th class="num">Total</th></tr></thead>
            <tbody>${Object.entries(r.porPlataforma).map(([plat, v]) => `<tr><td>${App.PLATAFORMAS[plat].nome}</td>${statusLista.map(([k]) => `<td class="num">${v[k] || '–'}</td>`).join('')}<td class="num"><strong>${v.total}</strong></td></tr>`).join('')}</tbody>
          </table></div>
        </section>
        <section class="painel">
          <h2>Precisam de atenção</h2>
          ${r.problemas.length ? `<ul class="lista">${r.problemas.map((i) => `<li class="lista-linha">${badgeStatus(i.status)}
              <div class="cresce"><strong>${esc(i.titulo)}</strong><div class="suave pequeno">${esc(st.caminhoTexto(i.noId))} · ${App.PLATAFORMAS[i.plataforma].nome}</div></div>
              <a class="btn pequeno secundario" href="#/item/${i.id}">${i.status === 'quebrado' ? 'Corrigir' : 'Revisar'}</a></li>`).join('')}</ul>`
            : '<p class="suave">Nenhum link quebrado ou alterado.</p>'}
        </section>
        <section class="painel">
          <h2>Envio por e-mail</h2>
          <label class="check"><input type="checkbox" id="enviar"${e.relatorio.enviarEmail ? ' checked' : ''}> Enviar o relatório por e-mail toda segunda-feira</label>
          <p class="suave pequeno">Vai para as pessoas com permissão neste repositório: ${st.destinatariosRelatorio().map(esc).join(', ') || 'ninguém por enquanto (veja Equipe ou Configurações)'}.</p>
          <button class="btn secundario pequeno" id="enviar-agora">${icone('email')} Enviar este relatório agora</button>
        </section>`;

      on(el, 'click', '#avulso', () => { if (st.gerarRelatorioAvulso()) toast('Relatório atualizado agora.'); });
      on(el, 'change', '#enviar', (ev, c) => st.definirEnvioEmail(c.checked));
      on(el, 'click', '#enviar-agora', () => toast('Relatório enviado por e-mail (simulado).'));
    },
  };
})();
