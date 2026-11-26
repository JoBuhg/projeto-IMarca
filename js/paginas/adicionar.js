/* Página: Adicionar itens (link, arquivo ou pasta conectada) */
(function () {
  const { esc, icone, on, toast, modal, opcoesNos, cartaoPrevia, formatarMB } = App.ui;
  const BOT = 'bot@marca-prototipo.iam.gserviceaccount.com'; // e-mail da conta de serviço (exemplo)
  const EXEMPLOS = [
    ['link do Drive já cadastrado', 'https://drive.google.com/file/d/1AbCdEfGh123/view?usp=drive_link'],
    ['post do Instagram com rastreio', 'https://www.instagram.com/p/C9xYzAbCdEf/?utm_source=ig_web_copy_link'],
    ['post do LinkedIn', 'https://www.linkedin.com/posts/cafeserra_novidade-activity-7299999999999999999-XyZ'],
    ['link curto', 'https://bit.ly/3exemplo'],
    ['arquivo do Dropbox', 'https://www.dropbox.com/scl/fi/k3x9wq2mzp7v4ab1cd5ef/Banner-BF-stories.psd?rlkey=abc123xyz&dl=0'],
    ['arquivo do SharePoint', 'https://lojaaurora.sharepoint.com/:x:/s/Marketing/EaBcDeFgHiJkLmNoPqRsTuVwXyZ123?e=Ab1Cd2'],
  ];
  // Contas em que a pasta é escolhida pela própria conta (não há bot); o nome da pasta é um exemplo do protótipo.
  const PASTA_PELA_CONTA = {
    onedrive: 'Documentos/Clientes',
    sharepoint: 'Marketing/Documentos/Campanhas 2026',
    dropbox: 'Agência/Clientes 2026',
  };

  // Mostra o que o app entendeu do link enquanto a pessoa digita
  function analisar(url) {
    const id = App.identidade;
    if (!url.trim()) return '';
    const idt = id.chaveDoLink(url);
    if (!idt) return `<div class="aviso aviso-amarelo">${icone('alerta')}<div>Link inválido. Confira se ele começa com https://</div></div>`;
    const plat = App.PLATAFORMAS[id.detectarPlataforma(url)];
    const dup = App.store.duplicado(idt.chave);
    return `<div class="analise">
        <div><span class="suave">Plataforma:</span> <strong>${plat.nome}</strong></div>
        <div><span class="suave">Identificação:</span> <code>${esc(idt.chave)}</code> <span class="suave pequeno">(${esc(idt.explicacao)})</span></div>
      </div>
      ${!plat.verificavel ? `<div class="aviso aviso-amarelo">${icone('alerta')}<div>O app não consegue verificar links do ${plat.nome} (${esc(plat.limitacao.toLowerCase())}). O item entra como "Não verificável".</div></div>` : ''}
      ${dup ? `<div class="aviso aviso-vermelho">${icone('alerta')}<div>Este item já está no app, em <a href="#/item/${dup.id}">${esc(App.store.caminhoTexto(dup.noId))}</a>.</div></div>` : ''}`;
  }

  // ---------- Prévia: como os itens novos vão ficar na árvore e na pasta de destino ----------
  // novos: itens montados pelo store (itemDoLink, itemDoArquivo), ainda não salvos. vago: texto do lugar vazio na pasta.
  function previa(noId, novos, vago) {
    const st = App.store;
    const destino = st.no(noId);
    if (!destino) return '';
    const caminho = st.caminho(noId);
    const n = novos.length;

    // Na árvore: o ramo até o destino, como na Árvore de nós. A quantidade conta os subnós, então muda em todo o ramo.
    const ramo = (i) => {
      const no = caminho[i];
      const ap = App.ui.aparencia(no);
      const ultimo = i === caminho.length - 1;
      return `<li${ap.contorno ? ` class="com-contorno" style="--cor:${esc(ap.cor)}"` : ''}>
        <div class="no-linha${ultimo ? ' selecionado' : ''}${no.privado ? ' privado' : ''}" style="--nivel:${i}">
          <span class="no-seta${ultimo ? '' : ' aberta'}">${ultimo ? '' : icone('seta', 'mini')}</span>
          ${App.ui.iconeNo(no)}<span class="no-nome">${esc(no.nome)}</span>
          <span class="no-qtd">${st.itensDoNo(no.id, true).length + n}</span>${n ? `<span class="previa-mais" title="${n} novo(s)">+${n}</span>` : ''}
        </div>
        ${ultimo ? '' : `<ul role="group">${ramo(i + 1)}</ul>`}
      </li>`;
    };

    // Na pasta: o topo da pasta, os subnós e os últimos itens; os novos entram no fim, como na Árvore de nós.
    const existentes = st.itensDoNo(noId);
    const ultimos = existentes.slice(-3);
    const antes = existentes.length - ultimos.length;
    const subnos = st.filhos(noId);
    const pasta = `${caminho.length > 1 ? `<div class="migalhas">${caminho.slice(0, -1).map((c) => `<span class="suave">${esc(c.nome)}</span>${icone('seta', 'mini')}`).join('')}</div>` : ''}
      <div class="titulo-no">${App.ui.temIcone(destino) ? App.ui.iconeNo(destino, 'grande') : ''}${destino.privado ? icone('privado') : ''}${esc(destino.nome)}</div>
      ${subnos.length ? `<div class="subnos">${subnos.map((s) => `<span class="subno">${App.ui.iconeNo(s)}<span>${esc(s.nome)}</span></span>`).join('')}</div>` : ''}
      ${antes ? `<p class="suave pequeno">Antes: mais ${antes} item(ns) que já estão na pasta.</p>` : ''}
      <div class="grade-itens">${ultimos.map((it) => cartaoPrevia(it)).join('')}${n ? novos.map((it) => cartaoPrevia(it, true)).join('') : `<div class="cartao-vago">${esc(vago)}</div>`}</div>`;

    const avisos = [
      st.privadoEfetivo(noId) && `${icone('privado', 'mini')} Pasta privada: a IA não analisa o que entrar aqui.`,
      caminho.some((c) => st.linkAtivo(c.id)) && `${icone('compartilhar', 'mini')} Esta pasta está num link público: quem tem o link vai ver o que entrar aqui.`,
    ].filter(Boolean);

    return `<section class="previa" aria-label="Prévia de como vai ficar">
      <h3 class="previa-titulo">${icone('olho')} Como vai ficar</h3>
      <div class="previa-colunas">
        <div><p class="previa-rotulo">Na árvore</p><ul class="arvore previa-arvore">${ramo(0)}</ul></div>
        <div><p class="previa-rotulo">Na pasta</p><div class="previa-pasta">${pasta}</div></div>
      </div>
      ${avisos.map((a) => `<p class="previa-aviso">${a}</p>`).join('')}
    </section>`;
  }

  // ---------- Arquivos escolhidos, esperando a confirmação ----------
  // Não entram os que já estão no app nem os escolhidos duas vezes (mesmo hash).
  function classificar(pendentes) {
    const vistos = new Set();
    return pendentes.map((p) => {
      const existente = App.store.duplicado(p.chave);
      const repetido = !existente && vistos.has(p.chave);
      vistos.add(p.chave);
      return { ...p, existente, repetido, entra: !existente && !repetido };
    });
  }
  const tamanho = (mb) => (mb < 1 ? `${Math.max(1, Math.round(mb * 1024))} KB` : formatarMB(mb));
  const listaPendentes = (lista) => (lista.length ? `<ul class="pendentes" aria-label="Arquivos escolhidos">${lista.map((p, i) => `<li class="pendente${p.entra ? '' : ' fora'}">
      ${icone(App.TIPO_ICONE[p.item.tipo] || 'arquivo')}
      <div class="cresce"><strong class="pendente-nome" title="${esc(p.nome)}">${esc(p.nome)}</strong>
        <div class="suave pequeno">${tamanho(p.tamanhoMB)} · ${p.entra ? 'Entra'
          : p.existente ? `Já está no app, em <a href="#/item/${p.existente.id}">${esc(App.store.caminhoTexto(p.existente.noId))}</a>; não entra de novo`
          : 'Escolhido duas vezes; entra uma vez só'}</div></div>
      <button type="button" class="btn-icone" data-tirar="${i}" aria-label="Tirar ${esc(p.nome)}" title="Tirar da lista">${icone('x')}</button>
    </li>`).join('')}</ul>` : '');

  const lerImagem = (arquivo) => new Promise((pronto) => {
    const leitor = new FileReader();
    leitor.onload = () => pronto(leitor.result);
    leitor.onerror = () => pronto(null);
    leitor.readAsDataURL(arquivo);
  });

  const abaLink = (destino) => `<form id="f-link" class="form">
      <label class="campo"><span>Link</span><input name="url" type="url" required placeholder="https://..." autocomplete="off"></label>
      <div id="analise"></div>
      <label class="campo"><span>Título (opcional)</span><input name="titulo" placeholder="Se ficar em branco, usamos o nome do link"></label>
      <div class="linha-2">
        <label class="campo"><span>Nó de destino</span><select name="no">${opcoesNos(destino)}</select></label>
        <label class="campo"><span>Onde fica</span><select name="arm">${Object.entries(App.ARMAZENAMENTO).reverse().map(([k, m]) => `<option value="${k}">${m.nome}</option>`).join('')}</select></label>
      </div>
      <label class="check"><input type="checkbox" name="wayback"> Salvar uma cópia no Wayback Machine (só para links públicos)</label>
      <div id="previa"></div>
      <div class="form-acoes"><button class="btn primario">${icone('mais')} Adicionar</button></div>
      <p class="suave pequeno">Exemplos para testar: ${EXEMPLOS.map(([rotulo, url]) => `<button type="button" class="link" data-exemplo="${esc(url)}">${rotulo}</button>`).join(' · ')}</p>
    </form>`;

  // Destino e onde fica à esquerda; a área de soltar à direita (no celular, um embaixo do outro).
  const abaArquivo = (destino) => `<div class="arquivo-topo">
      <div class="arquivo-campos">
        <label class="campo"><span>Nó de destino</span><select id="arq-no">${opcoesNos(destino)}</select></label>
        <label class="campo"><span>Onde fica</span><select id="arq-arm"><option value="nuvem">Nuvem</option><option value="local">Só neste dispositivo</option></select></label>
      </div>
      <div class="zona-soltar" id="zona">
        ${icone('upload')}<p><strong>Arraste arquivos para cá</strong> ou</p>
        <label class="btn secundario">Escolher no computador<input type="file" id="arquivos" multiple hidden></label>
      </div>
    </div>
    <div id="pendentes"></div>
    <div id="previa"></div>
    <div class="form-acoes" id="acoes-arquivos"></div>
    <p class="suave pequeno">Também dá para escolher arquivos pelo seletor do <button class="link" data-seletor="Google Drive">Google Drive</button>, da <button class="link" data-seletor="Microsoft (OneDrive e SharePoint)">Microsoft (OneDrive e SharePoint)</button> ou do <button class="link" data-seletor="Dropbox">Dropbox</button>.</p>`;

  const abaPasta = () => `<div class="duas-colunas">
      <div>
        <h3>${icone('pasta')} Google Drive: pelo bot</h3>
        <ol class="passos-lista">
          <li>Copie o e-mail do bot: <span class="copiar"><code>${BOT}</code><button type="button" class="btn pequeno secundario" id="copiar-bot">Copiar</button></span></li>
          <li>No Google Drive, compartilhe a pasta com esse e-mail como <strong>Leitor</strong>.</li>
          <li>Cole o link da pasta:</li>
        </ol>
        <form id="f-pasta" class="linha"><input name="url" type="url" required placeholder="https://drive.google.com/drive/folders/..." aria-label="Link da pasta"><button class="btn primario">Conectar</button></form>
      </div>
      <div>
        <h3>${icone('contas')} Pela sua conta</h3>
        <ul class="lista">${Object.keys(PASTA_PELA_CONTA).map((id) => {
          const c = App.CONTAS[id];
          const conectada = App.store.estado.contas[id].conectado;
          return `<li class="lista-linha">${icone(c.icone)}
            <div class="cresce"><strong>${c.nome}</strong><div class="suave pequeno">${conectada ? 'Conta conectada' : 'Conta não conectada'}${id === 'sharepoint' ? ' · a empresa pode precisar aprovar o app' : ''}</div></div>
            <button type="button" class="btn pequeno secundario" data-pasta-conta="${id}">${conectada ? 'Escolher pasta' : 'Conectar e escolher'}</button></li>`;
        }).join('')}</ul>
      </div>
    </div>`;

  App.paginas.adicionar = {
    titulo: 'Adicionar itens',
    render(el, params) {
      const u = App.uiEstado;
      const st = App.store;
      const destino = params.no && st.no(params.no) ? params.no : 'n0';
      const abas = [['link', 'Colar link', 'globo'], ['arquivo', 'Arquivo', 'upload'], ['pasta', 'Pasta conectada', 'pasta']];
      const ultimo = u.ultimoAdicionado && st.item(u.ultimoAdicionado);

      el.innerHTML = `${ultimo ? `<div class="aviso ok">${icone('check')}<div>"${esc(ultimo.titulo)}" entrou em <strong>${esc(st.caminhoTexto(ultimo.noId))}</strong>. <a href="#/item/${ultimo.id}">Abrir o item</a></div></div>` : ''}
        <div class="abas" role="tablist">${abas.map(([id, rotulo, ic]) => `<button role="tab" class="aba${u.adicionarAba === id ? ' ativa' : ''}" aria-selected="${u.adicionarAba === id}" data-aba="${id}">${icone(ic)} ${rotulo}</button>`).join('')}</div>
        <section class="painel">${u.adicionarAba === 'link' ? abaLink(destino) : u.adicionarAba === 'arquivo' ? abaArquivo(destino) : abaPasta()}</section>`;

      on(el, 'click', '[data-aba]', (ev, b) => { u.adicionarAba = b.dataset.aba; u.ultimoAdicionado = null; App.rerender(); });

      // --- Colar link ---
      const fLink = el.querySelector('#f-link');
      if (fLink) {
        const campo = fLink.elements.url;
        const idPrevia = 'i' + Date.now().toString(36); // o item que entrar fica igual ao da prévia
        // Atualiza a análise e a prévia a cada mudança no link, no título, no destino ou em onde fica.
        const atualizar = () => {
          el.querySelector('#analise').innerHTML = analisar(campo.value);
          const f = new FormData(fLink);
          const r = campo.value.trim() ? st.itemDoLink({ id: idPrevia, url: f.get('url'), titulo: f.get('titulo').trim(), noId: f.get('no'), armazenamento: f.get('arm') }) : {};
          el.querySelector('#previa').innerHTML = previa(f.get('no'), r.item ? [r.item] : [],
            r.duplicado ? 'Este link já está no app; nada novo entra aqui.' : r.erro ? 'Confira o link para ver aqui como ele fica.' : 'Cole um link para ver aqui como ele fica.');
        };
        fLink.addEventListener('input', atualizar);
        fLink.addEventListener('change', atualizar);
        on(el, 'click', '[data-exemplo]', (ev, b) => { campo.value = b.dataset.exemplo; atualizar(); });
        atualizar();
        fLink.addEventListener('submit', (ev) => {
          ev.preventDefault();
          const f = new FormData(fLink);
          const r = st.adicionarLink({ id: idPrevia, url: f.get('url'), titulo: f.get('titulo').trim(), noId: f.get('no'), armazenamento: f.get('arm'), wayback: f.get('wayback') === 'on' });
          if (r.erro) return toast(r.erro, 'aviso');
          if (r.duplicado) return modal({ titulo: 'Este item já existe', corpo: `<p>"${esc(r.duplicado.titulo)}" já está em ${esc(st.caminhoTexto(r.duplicado.noId))}. O app reconhece o mesmo item mesmo com links diferentes.</p>`, botoes: [{ rotulo: 'Fechar' }, { rotulo: 'Ver item', classe: 'primario', acao: () => { location.hash = '#/item/' + r.duplicado.id; } }] });
          u.ultimoAdicionado = r.item.id;
          App.rerender();
        });
      }

      // --- Arquivos: escolher, ver a prévia e só então adicionar ---
      const zona = el.querySelector('#zona');
      if (zona) {
        const selNo = el.querySelector('#arq-no');
        const selArm = el.querySelector('#arq-arm');
        const atualizarArquivos = () => {
          const lista = classificar(u.arquivosPendentes).map((p) => ({ ...p, item: st.itemDoArquivo(p, selNo.value, selArm.value) }));
          const entram = lista.filter((p) => p.entra).length;
          el.querySelector('#pendentes').innerHTML = listaPendentes(lista);
          el.querySelector('#previa').innerHTML = previa(selNo.value, lista.filter((p) => p.entra).map((p) => p.item),
            lista.length ? 'Esses arquivos já estão no app; nada novo entra aqui.' : 'Escolha arquivos para ver aqui como eles ficam.');
          el.querySelector('#acoes-arquivos').innerHTML = lista.length
            ? `<button type="button" class="btn fantasma" id="limpar-arquivos">Limpar</button>
               <button type="button" class="btn primario" id="confirmar-arquivos"${entram ? '' : ' disabled'}>${icone('mais')} Adicionar ${entram} arquivo${entram === 1 ? '' : 's'}</button>`
            : '';
        };
        const esquecer = (lista) => lista.forEach((p) => { delete u.previas[p.id]; });

        // Lê o hash de cada arquivo e, nas imagens, a miniatura, que a prévia e o cartão do item já mostram.
        async function receberArquivos(arquivos) {
          for (const arq of arquivos) {
            const idt = await App.identidade.chaveDoArquivo(arq);
            const id = 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
            if (arq.type.startsWith('image/') && arq.size < 8 * 1048576) {
              const imagem = await lerImagem(arq);
              if (imagem) u.previas[id] = imagem;
            }
            u.arquivosPendentes.push({ id, nome: arq.name, tamanhoMB: arq.size / 1048576, chave: idt.chave });
          }
          atualizarArquivos();
        }
        el.querySelector('#arquivos').addEventListener('change', (ev) => { receberArquivos([...ev.target.files]); ev.target.value = ''; });
        zona.addEventListener('dragover', (ev) => { ev.preventDefault(); zona.classList.add('alvo'); });
        zona.addEventListener('dragleave', () => zona.classList.remove('alvo'));
        zona.addEventListener('drop', (ev) => { ev.preventDefault(); zona.classList.remove('alvo'); receberArquivos([...ev.dataTransfer.files]); });
        selNo.addEventListener('change', atualizarArquivos);
        selArm.addEventListener('change', atualizarArquivos);
        on(el, 'click', '[data-tirar]', (ev, b) => { esquecer(u.arquivosPendentes.splice(+b.dataset.tirar, 1)); atualizarArquivos(); });
        on(el, 'click', '#limpar-arquivos', () => { esquecer(u.arquivosPendentes); u.arquivosPendentes = []; atualizarArquivos(); });
        on(el, 'click', '#confirmar-arquivos', () => {
          const lista = u.arquivosPendentes;
          u.arquivosPendentes = [];
          const r = st.adicionarArquivos(lista, selNo.value, selArm.value);
          esquecer(lista.filter((p) => !r.adicionados.some((it) => it.id === p.id)));
          toast(`${r.adicionados.length} arquivo(s) adicionado(s)${r.repetidos.length ? `; ${r.repetidos.length} já existia(m)` : ''}.`);
        });
        atualizarArquivos();
      }

      // --- Pastas e seletores (simulados no protótipo) ---
      on(el, 'click', '[data-seletor]', (ev, b) => toast(`No sistema real, abre o seletor oficial do ${b.dataset.seletor}.`));
      on(el, 'click', '#copiar-bot', () => {
        navigator.clipboard.writeText(BOT).then(() => toast('E-mail do bot copiado.'), () => toast('Não deu para copiar; selecione o e-mail.', 'aviso'));
      });
      const fPasta = el.querySelector('#f-pasta');
      if (fPasta) fPasta.addEventListener('submit', (ev) => {
        ev.preventDefault();
        const id = App.identidade.idDaPlataforma(new FormData(fPasta).get('url'));
        if (!id || !id.startsWith('drive:')) return toast('Esse não parece um link de pasta do Google Drive.', 'aviso');
        st.adicionarPasta({ plataforma: 'google', nome: 'Pasta ' + id.slice(6, 14), url: new FormData(fPasta).get('url'), via: 'bot' });
        toast('Pasta conectada. No sistema real, o bot passa a acompanhar tudo o que estiver nela.');
      });
      on(el, 'click', '[data-pasta-conta]', (ev, b) => {
        const id = b.dataset.pastaConta;
        const ja = st.estado.contas[id].conectado;
        if (!ja) st.conectarConta(id, true);
        st.adicionarPasta({ plataforma: id, nome: PASTA_PELA_CONTA[id], via: 'conta' });
        toast(`${ja ? 'Pasta' : `Conta do ${App.CONTAS[id].nome} conectada e pasta`} escolhida (simulado).`);
      });
    },
  };
})();
