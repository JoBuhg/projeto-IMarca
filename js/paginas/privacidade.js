/* Página: Privacidade e IA (nós privados, aceite da busca no conteúdo e LGPD) */
(function () {
  const { esc, icone, on, toast, modal, confirmar, chipPlano, dataHora, perguntar } = App.ui;

  App.paginas.privacidade = {
    titulo: 'Privacidade e IA',
    render(el) {
      const st = App.store;
      const e = st.estado;
      const p = st.plano();
      const privados = e.nos.filter((n) => n.privado);
      const responsavel = e.equipe.find((m) => m.id === e.conta.responsavelId) || e.usuario;
      const aceite = e.conta.aceiteConteudo;

      let blocoAceite;
      if (!p.buscaConteudo) blocoAceite = '<p class="suave">Disponível no Pro Max. Troque o plano no topo para testar.</p>';
      else if (aceite) blocoAceite = `<div class="aviso ok">${icone('check')}<div>Aceite dado por ${esc(aceite.por)} em ${dataHora(aceite.em)}.</div></div>
          ${st.ehResponsavel() ? '<button class="btn secundario alinhar-esquerda" id="retirar">Retirar o aceite</button>' : ''}`;
      else if (st.ehResponsavel()) blocoAceite = '<p>Você é o responsável por este repositório.</p><button class="btn primario alinhar-esquerda" id="aceitar">Dar o aceite</button>';
      else blocoAceite = `<p class="suave">Só o responsável (${esc(responsavel.nome)}) pode dar o aceite. Ele é escolhido na tela Equipe.</p>`;

      el.innerHTML = `<section class="painel">
          <h2>${icone('privado')} Nós privados</h2>
          ${privados.length ? `<ul class="lista">${privados.map((n) => `<li class="lista-linha">${icone('privado')}
              <div class="cresce"><strong>${esc(st.caminhoTexto(n.id))}</strong><div class="suave pequeno">${esc(n.descricao || 'Sem descrição')} · ${st.itensDoNo(n.id, true).length} item(ns)</div></div>
              <button class="btn pequeno secundario" data-editar="${n.id}">Editar descrição</button>
              <button class="btn pequeno fantasma" data-tirar="${n.id}">Tirar privacidade</button></li>`).join('')}</ul>`
            : '<p class="suave">Nenhum nó privado. Marque um nó como privado na Árvore de nós.</p>'}
        </section>
        <section class="painel">
          <h2>Busca no conteúdo dos arquivos ${chipPlano('promax')}</h2>
          <p>Permite que a IA leia o texto de planilhas e o texto das imagens (OCR) para encontrar arquivos. Nunca inclui nós privados.</p>
          ${blocoAceite}
        </section>
        <section class="painel">
          <h2>Seus dados (LGPD)</h2>
          <p>De arquivos de terceiros, o app guarda só metadados (ID, nome, data e checksum), nunca o conteúdo. A exceção é a busca no conteúdo, com aceite.</p>
          <div class="acoes"><button class="btn secundario" id="politica">Ler a política de privacidade</button>
            <button class="btn fantasma perigo-texto" id="excluir-dados">Pedir exclusão dos meus dados</button></div>
        </section>`;

      on(el, 'click', '[data-editar]', async (ev, b) => {
        const n = st.no(b.dataset.editar);
        const desc = await perguntar('Descrição que a IA vê', `Descrição de "${n.nome}"`, n.descricao);
        if (desc !== null) st.definirPrivado(n.id, true, desc);
      });
      on(el, 'click', '[data-tirar]', async (ev, b) => {
        const n = st.no(b.dataset.tirar);
        if (await confirmar(`Tirar a privacidade de "${n.nome}"?`, 'A IA passa a poder analisar o conteúdo deste nó e dos que estão dentro dele.', 'Tirar privacidade', true)) st.definirPrivado(n.id, false, '');
      });
      on(el, 'click', '#aceitar', () => { if (st.darAceite()) toast('Aceite registrado.'); });
      on(el, 'click', '#retirar', () => st.retirarAceite());
      on(el, 'click', '#politica', () => modal({
        titulo: 'Política de privacidade (resumo)',
        corpo: `<p><strong>Finalidade:</strong> organizar e monitorar os links e arquivos que você cadastra.</p>
          <p><strong>O que guardamos:</strong> metadados dos arquivos de terceiros; o conteúdo só com o aceite da busca no conteúdo.</p>
          <p><strong>Retenção:</strong> enquanto a conta existir.</p>
          <p><strong>Exclusão:</strong> você pode pedir a exclusão dos dados a qualquer momento.</p>
          <p class="suave pequeno">Texto de exemplo. A política final precisa de revisão jurídica.</p>`,
        botoes: [{ rotulo: 'Fechar', classe: 'primario' }],
      }));
      on(el, 'click', '#excluir-dados', async () => {
        if (await confirmar('Pedir exclusão dos dados?', 'Seus dados e os itens da conta serão apagados. Os arquivos originais nas plataformas não mudam.', 'Pedir exclusão', true)) toast('Pedido registrado (simulado).');
      });
    },
  };
})();
