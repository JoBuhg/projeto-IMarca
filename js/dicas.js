/* Dicas de uso: um popup por tela, que aparece só para conta nova, na primeira vez que a pessoa abre a tela.
   Assim as telas ficam limpas: a explicação aparece uma vez e some depois de entendida.
   Fechada, a dica não volta sozinha; o botão "?" do menu superior mostra a dica da tela de novo.
   Quem já tinha conta não vê os popups (pode ligar em Configurações). */
(function () {
  const { esc, icone } = App.ui;

  const DICAS = {
    arvore: {
      titulo: 'Árvore de nós',
      itens: [
        'Cada cliente é um ramo (cliente → campanha → peça). Toque num nó para ver os itens dele.',
        'Arraste para mover o mapa; Ctrl + roda do mouse ou dois dedos aproximam. Solte um item num nó para movê-lo.',
        'As ações da pasta ficam na barrinha em cima da pasta escolhida.',
        'No modo Lista, solte um nó em "Clientes" para levá-lo ao topo.',
        'Errou? "Desfazer último movimento" volta o último; o Histórico desfaz o resto.',
      ],
    },
    item: {
      titulo: 'Detalhe do item',
      itens: [
        'O status mostra se o link está OK, alterado ou quebrado. Abrir o link faz uma nova checagem.',
        'Logo abaixo do status está o que dá para verificar nesta plataforma e o limite dela.',
        'Em posts do Instagram, a miniatura vem dos dados públicos do post; se não vier, o app mostra o embed oficial ou uma imagem enviada por você.',
        'Remover tira o item só do app: o arquivo original não muda.',
      ],
    },
    adicionar: {
      titulo: 'Adicionar itens',
      itens: [
        'Cole o link de qualquer plataforma: o app reconhece a plataforma e avisa se o item já existe, mesmo com outro link.',
        'Arquivos são reconhecidos pelo conteúdo: o mesmo arquivo renomeado não entra duas vezes.',
        'Antes de entrar, a prévia mostra como o item fica na árvore e na pasta.',
        'Pastas do Google Drive entram pelo bot: compartilhe a pasta com o e-mail dele, como Leitor (empresas com Google Workspace podem bloquear isso).',
        'No OneDrive, no SharePoint e no Dropbox, você conecta a própria conta, só com leitura.',
      ],
    },
    historico: {
      titulo: 'Histórico',
      itens: [
        'Tudo o que muda no repositório fica aqui, com data, autor e tipo. Use os filtros para achar uma mudança.',
        'Desfazer volta uma mudança; "Desconsiderar a partir daqui" desfaz aquela e todas as mais novas de uma vez.',
        'O que não dá para desfazer pelo histórico mostra o motivo.',
        'Quem pode desfazer: Administrador e Editor; as mudanças de equipe e permissões, só o Administrador. O Leitor só vê.',
      ],
    },
    busca: {
      titulo: 'Busca',
      itens: [
        '"Título e tags" busca pelo nome e pelas tags. "Com IA" entende o que você descreve com as suas palavras (Pro e Pro Max).',
        '"No conteúdo" procura dentro dos arquivos, como o texto de planilhas e imagens (Pro Max, com o aceite do responsável).',
        'Itens dentro de nós privados nunca aparecem; o nó aparece só pelo nome e pela descrição.',
        'Embaixo dos resultados ficam os itens iguais (o mesmo nome em outro lugar ou formato, que podem ser o mesmo documento salvo duas vezes) e os parecidos.',
      ],
    },
    reorganizacao: {
      titulo: 'Reorganização mensal',
      itens: [
        'Uma vez por mês, a IA propõe uma arrumação da árvore.',
        'Troque o destino, desmarque o que não quiser e aceite: nada muda sem o seu aceite.',
        'Itens fixados e nós privados nunca entram na proposta.',
        'Depois de aceita, a reorganização pode ser desfeita pelo Histórico.',
      ],
    },
    relatorio: {
      titulo: 'Relatório de links',
      itens: [
        'Toda segunda-feira, o relatório resume quais links estão OK, alterados ou quebrados, por plataforma.',
        'Em "Precisam de atenção", revise o que mudou ou corrija o que quebrou.',
        'O relatório vai por e-mail para quem está marcado na tela Equipe (na conta pessoal, em Configurações).',
      ],
    },
    contas: {
      titulo: 'Contas conectadas',
      itens: [
        'Conecte as plataformas onde ficam seus arquivos, sempre só com leitura.',
        'Desconectar revoga o acesso do app. Os itens continuam na árvore, mas o status dos links daquela plataforma deixa de ser atualizado.',
        'Para acompanhar uma pasta do Google Drive, compartilhe-a com o e-mail do bot, como Leitor.',
      ],
    },
    armazenamento: {
      titulo: 'Armazenamento',
      itens: [
        'Só o que fica na nuvem do app conta no limite.',
        'Arquivos grandes podem ficar como referência à plataforma de origem ou só neste dispositivo; nenhum dos dois conta no limite.',
        'O limite final (entre 5 e 10 GB) será definido nos testes. No protótipo, parte do uso são arquivos de exemplo que não aparecem na árvore.',
      ],
    },
    privacidade: {
      titulo: 'Privacidade e IA',
      itens: [
        'Num nó privado, a IA vê só o nome, a descrição e a quantidade de itens. Nada dentro dele vai para a nuvem da IA, e a checagem de links continua.',
        'A busca no conteúdo dos arquivos só funciona com o aceite do responsável da conta (Pro Max).',
      ],
    },
    equipe: {
      titulo: 'Equipe',
      itens: [
        'Administrador gerencia pessoas e o plano; Editor organiza e adiciona itens; Leitor só consulta.',
        'O responsável é quem dá o aceite da busca no conteúdo dos arquivos.',
        'Marque quem recebe o relatório semanal de links.',
        'Mudanças de permissão ficam no Histórico, e o Administrador pode desfazê-las.',
      ],
    },
    planos: {
      titulo: 'Planos e assinatura',
      itens: [
        'Compare os planos para pessoas e para empresas; os de empresa permitem várias pessoas no mesmo repositório.',
        'Empresas podem testar o Pro Max por 30 dias com o CNPJ.',
        'Os preços ainda estão em definição; veja o documento "Análise de mercado e preços".',
      ],
    },
  };

  const tem = (pagina) => !!DICAS[pagina];
  const estado = () => App.store.estado.dicas || { ativas: false, vistas: {} };
  const deveMostrar = (pagina) => tem(pagina) && estado().ativas && !estado().vistas[pagina];

  function html(pagina) {
    const d = DICAS[pagina];
    return `<div class="dica-popup" role="dialog" aria-labelledby="dica-titulo" data-dica-pagina="${pagina}">
        <div class="dica-topo"><strong id="dica-titulo">${icone('ajuda')} Dicas: ${esc(d.titulo)}</strong>
          <button type="button" class="btn-icone" data-dica="fechar" aria-label="Fechar as dicas" title="Fechar">${icone('x')}</button></div>
        <ul>${d.itens.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
        <div class="dica-acoes">
          <button type="button" class="link pequeno" data-dica="desligar">Não mostrar mais dicas</button>
          <button type="button" class="btn pequeno primario" data-dica="fechar">Entendi</button>
        </div>
        <p class="suave pequeno dica-rodape">Para ver de novo, use o ${icone('ajuda', 'mini')} no menu de cima.</p>
      </div>`;
  }

  function fechar(raiz, desligar) {
    const p = raiz.querySelector('.dica-popup');
    if (!p) return;
    if (desligar) App.store.ligarDicas(false);
    else App.store.marcarDicaVista(p.dataset.dicaPagina);
    App.uiEstado.dicaAberta = null;
    p.remove();
  }

  // Abre a dica da tela (botão "?"), mesmo para quem já viu.
  function abrir(raiz, pagina) {
    if (!tem(pagina)) return;
    App.uiEstado.dicaAberta = pagina;
    const atual = raiz.querySelector('.dica-popup');
    if (atual) atual.remove();
    raiz.insertAdjacentHTML('beforeend', html(pagina));
    raiz.querySelector('.dica-popup [data-dica="fechar"].btn').focus();
  }

  // Chamado a cada desenho da tela (app.js): mostra a dica de quem é novo, ou a que a pessoa abriu pelo "?".
  function ligar(raiz, pagina) {
    raiz.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-dica]');
      if (!b) return;
      if (b.dataset.dica === 'abrir') abrir(raiz, pagina);
      else fechar(raiz, b.dataset.dica === 'desligar');
    });
    if (App.uiEstado.dicaAberta && App.uiEstado.dicaAberta !== pagina) App.uiEstado.dicaAberta = null;
    if (App.uiEstado.dicaAberta === pagina || deveMostrar(pagina)) {
      raiz.insertAdjacentHTML('beforeend', html(pagina));
    }
  }

  const botao = (pagina) => (tem(pagina)
    ? `<button type="button" class="ajuda-botao" data-dica="abrir" aria-label="Dicas desta tela" title="Dicas desta tela">${icone('ajuda')}</button>` : '');

  App.dicas = { tem, deveMostrar, ligar, botao };
})();
