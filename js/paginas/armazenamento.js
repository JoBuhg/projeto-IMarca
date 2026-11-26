/* Página: Armazenamento (uso da nuvem, aviso perto do limite e arquivos por modo) */
(function () {
  const { esc, icone, on, toast, formatarMB } = App.ui;
  // Mesma regra do detalhe do item: o que cada origem permite
  const modos = (it) => (it.plataforma === 'arquivo' ? ['local', 'nuvem'] : App.PLATAFORMAS[it.plataforma].arquivos ? ['local', 'nuvem', 'referencia'] : ['referencia']);

  App.paginas.armazenamento = {
    titulo: 'Armazenamento',
    render(el) {
      const st = App.store;
      const e = st.estado;
      const uso = st.usoNuvemMB();
      const pct = Math.min(100, (uso / st.limiteMB()) * 100);
      const perto = pct >= 80;

      el.innerHTML = `<section class="painel">
          <h2>Nuvem do app</h2>
          <div><strong class="numero-grande">${formatarMB(uso)}</strong> <span class="suave">de ${e.armazenamento.limiteGB} GB usados (${Math.round(pct)}%)</span></div>
          <div class="barra grande${perto ? ' alerta' : ''}" role="progressbar" aria-valuenow="${Math.round(pct)}" aria-valuemin="0" aria-valuemax="100" aria-label="Uso da nuvem"><div style="width:${pct}%"></div></div>
          ${perto ? `<div class="aviso aviso-amarelo">${icone('alerta')}<div>Você está perto do limite. Arquivos grandes podem ficar como referência à plataforma de origem ou só neste dispositivo; nenhum dos dois conta no limite.</div></div>` : ''}
        </section>
        ${Object.entries(App.ARMAZENAMENTO).map(([modo, m]) => {
          const itens = e.itens.filter((i) => i.armazenamento === modo);
          return `<section class="painel">
            <h2>${icone(m.icone)} ${m.nome} <span class="suave">(${itens.length})</span></h2>
            <p class="suave pequeno">${m.desc}.</p>
            ${itens.length ? `<div class="tabela-rolagem"><table class="tabela">
              <thead><tr><th>Item</th><th class="num">Tamanho</th><th>Mudar para</th></tr></thead>
              <tbody>${itens.map((i) => `<tr${i.tamanhoMB >= 100 && modo !== 'referencia' ? ' class="destaque"' : ''}>
                <td><a href="#/item/${i.id}">${esc(i.titulo)}</a>${i.tamanhoMB >= 100 && modo !== 'referencia' ? ' <span class="badge alerta">Pesado</span>' : ''}</td>
                <td class="num">${i.tamanhoMB ? formatarMB(i.tamanhoMB) : '–'}</td>
                <td><select data-mudar="${i.id}" aria-label="Onde fica ${esc(i.titulo)}">${modos(i).map((k) => `<option value="${k}"${k === modo ? ' selected' : ''}>${App.ARMAZENAMENTO[k].nome}</option>`).join('')}</select></td></tr>`).join('')}</tbody>
            </table></div>` : '<p class="suave">Nenhum arquivo.</p>'}
          </section>`;
        }).join('')}`;

      on(el, 'change', '[data-mudar]', (ev, s) => { st.atualizarItem(s.dataset.mudar, { armazenamento: s.value }); toast('Modo de armazenamento alterado.'); });
    },
  };
})();
