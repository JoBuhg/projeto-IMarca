/* Estado do protótipo e as ações que o mudam.
   No sistema real, cada ação vira uma chamada à API (ou um serviço no app). As telas só chamam App.store. */
(function () {
  const CHAVE = 'marca-prototipo-v1';
  let estado = carregar();

  function carregar() {
    try {
      const salvo = JSON.parse(localStorage.getItem(CHAVE));
      if (salvo && salvo.versao === 3) {
        // Dados salvos antes das contas novas (SharePoint e Dropbox): elas entram desconectadas.
        Object.keys(App.CONTAS).forEach((id) => { salvo.contas[id] = salvo.contas[id] || { conectado: false, email: '' }; });
        return salvo;
      }
    } catch (e) { /* sem localStorage: usa os dados de exemplo */ }
    return App.dadosIniciais();
  }
  function salvar() {
    try { localStorage.setItem(CHAVE, JSON.stringify(estado)); } catch (e) { /* ignora */ }
  }
  function mudou() {
    salvar();
    if (App.rerender) App.rerender();
  }
  const novoId = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const agora = () => new Date().toISOString();

  // ---------- Consultas ----------
  const no = (id) => estado.nos.find((n) => n.id === id) || null;
  const item = (id) => estado.itens.find((i) => i.id === id) || null;
  const filhos = (paiId) => estado.nos.filter((n) => (n.paiId || null) === (paiId || null));
  function caminho(noId) {
    const out = [];
    for (let n = no(noId), guarda = 0; n && guarda < 50; n = no(n.paiId), guarda++) out.unshift(n);
    return out;
  }
  const caminhoTexto = (noId) => caminho(noId).map((n) => n.nome).join(' → ');
  const nomeNo = (id) => (no(id) || { nome: '(removido)' }).nome;
  const privadoEfetivo = (noId) => caminho(noId).some((n) => n.privado);
  function descendentes(noId) {
    const ids = [noId];
    for (let i = 0; i < ids.length; i++) filhos(ids[i]).forEach((f) => ids.push(f.id));
    return ids;
  }
  function itensDoNo(noId, recursivo) {
    const ids = recursivo ? descendentes(noId) : [noId];
    return estado.itens.filter((i) => ids.includes(i.noId));
  }
  const plano = () => App.PLANOS[estado.conta.plano];
  const todasTags = () => [...App.TAGS_PREDEFINIDAS, ...estado.tagsCriadas];
  const duplicado = (chave) => (chave ? estado.itens.find((i) => i.chave === chave) : null);

  // Histórico. cat: o tipo da mudança, para os filtros da tela Histórico.
  // desfazer: como voltar atrás; sem ele, motivo diz por que não dá para desfazer pelo histórico.
  function registrar(descricao, cat, desfazer, motivo) {
    estado.historico.unshift({ id: novoId('h'), data: agora(), autor: estado.usuario.nome, descricao, cat: cat || 'geral', desfazer: desfazer || null, motivo: motivo || '', desfeito: false });
  }
  const copia = (x) => JSON.parse(JSON.stringify(x));
  // Registros antigos (salvos antes dos tipos) só tinham movimentos com desfazer.
  const catDe = (h) => h.cat || (h.desfazer && ['item', 'no', 'lote'].includes(h.desfazer.tipo) ? 'movimentos' : 'geral');

  // ---------- Árvore ----------
  function criarNo(nome, paiId) {
    const n = { id: novoId('n'), nome: nome.trim(), paiId: paiId || null, privado: false, descricao: '', fixo: false };
    estado.nos.push(n);
    registrar(`Criou o nó "${n.nome}"`, 'pastas', { tipo: 'criarNo', id: n.id });
    mudou();
    return n;
  }
  function renomearNo(id, nome) {
    const n = no(id);
    if (n.nome === nome.trim()) return;
    registrar(`Renomeou "${n.nome}" para "${nome.trim()}"`, 'pastas', { tipo: 'renomear', id, de: n.nome });
    n.nome = nome.trim();
    mudou();
  }
  function excluirNo(id) {
    const ids = descendentes(id);
    // Guarda a pasta, as subpastas, os itens e os links públicos, para o histórico poder trazer tudo de volta.
    const desfazer = {
      tipo: 'excluirNo', raiz: id,
      nos: copia(estado.nos.filter((n) => ids.includes(n.id))),
      itens: copia(estado.itens.filter((i) => ids.includes(i.noId))),
      links: copia((estado.links || []).filter((l) => ids.includes(l.noId))),
    };
    registrar(`Excluiu o nó "${nomeNo(id)}" do app (os arquivos de origem não mudaram)`, 'pastas', desfazer);
    estado.itens = estado.itens.filter((i) => !ids.includes(i.noId));
    estado.nos = estado.nos.filter((n) => !ids.includes(n.id));
    estado.links = (estado.links || []).filter((l) => !ids.includes(l.noId));
    mudou();
  }
  function personalizarNo(id, { icone, cor, contorno }) {
    const n = no(id);
    const antes = copia({ icone: n.icone || null, cor: n.cor || null, contorno: !!n.contorno });
    n.icone = icone || null; // null, { tipo: 'iniciais' }, { tipo: 'emoji', valor } ou { tipo: 'logo', valor }
    n.cor = cor || null;
    n.contorno = !!contorno;
    registrar(`Personalizou a pasta "${n.nome}"`, 'pastas', { tipo: 'campos-no', id, antes });
    mudou();
  }
  function definirPrivado(id, privado, descricao) {
    const n = no(id);
    const antes = { privado: !!n.privado, descricao: n.descricao || '' };
    n.privado = !!privado;
    n.descricao = descricao || '';
    registrar(privado ? `Marcou "${n.nome}" como privado` : `Tirou a marcação de privado de "${n.nome}"`, 'privacidade', { tipo: 'campos-no', id, antes });
    mudou();
  }
  function moverItem(itemId, paraNoId, opcoes = {}) {
    const it = item(itemId);
    if (!it || !no(paraNoId) || it.noId === paraNoId) return false;
    const de = it.noId;
    it.noId = paraNoId;
    if (opcoes.manual) it.fixado = true; // movido à mão: a IA não move de novo
    registrar(`Moveu "${it.titulo}" de "${nomeNo(de)}" para "${nomeNo(paraNoId)}"${opcoes.origem ? ` (${opcoes.origem})` : ''}`, 'movimentos', { tipo: 'item', id: itemId, de, para: paraNoId });
    if (!opcoes.silencioso) mudou();
    return true;
  }
  function moverNo(noId, paraPaiId) {
    const n = no(noId);
    paraPaiId = paraPaiId || null;
    if (!n || n.fixo || (paraPaiId && descendentes(noId).includes(paraPaiId)) || (n.paiId || null) === paraPaiId) return false;
    const de = n.paiId || null;
    n.paiId = paraPaiId;
    registrar(`Moveu o nó "${n.nome}" para "${paraPaiId ? nomeNo(paraPaiId) : 'o topo'}"`, 'movimentos', { tipo: 'no', id: noId, de, para: paraPaiId });
    mudou();
    return true;
  }

  // ---------- Desfazer e desconsiderar (tela Histórico) ----------
  // Volta uma mudança. Devolve '' se deu certo ou o motivo de não dar.
  function reverter(m) {
    const n = m.id ? no(m.id) : null;
    switch (m.tipo) {
      case 'no':
        if (!n) return 'A pasta não existe mais.';
        if (m.de && !no(m.de)) return 'A pasta de onde ela saiu não existe mais.';
        if (m.de && descendentes(m.id).includes(m.de)) return 'A pasta de onde ela saiu agora está dentro dela.';
        n.paiId = m.de;
        return '';
      case 'item': {
        const it = item(m.id);
        if (!it) return 'O item não está mais no app.';
        if (!no(m.de)) return 'A pasta de onde ele saiu não existe mais.';
        it.noId = m.de;
        return '';
      }
      case 'lote': {
        const erros = m.movimentos.slice().reverse().map(reverter).filter(Boolean);
        return erros.length === m.movimentos.length ? erros[0] : '';
      }
      case 'renomear':
        if (!n) return 'A pasta não existe mais.';
        n.nome = m.de;
        return '';
      case 'campos-no':
        if (!n) return 'A pasta não existe mais.';
        Object.assign(n, copia(m.antes));
        return '';
      case 'criarNo':
        if (!n) return 'A pasta já saiu do app.';
        if (filhos(m.id).length || itensDoNo(m.id).length) return 'A pasta já tem conteúdo. Para tirá-la, exclua pela Árvore de nós.';
        estado.nos = estado.nos.filter((x) => x.id !== m.id);
        return '';
      case 'excluirNo': {
        if (no(m.raiz)) return 'A pasta já voltou.';
        const raiz = m.nos.find((x) => x.id === m.raiz);
        if (raiz.paiId && !no(raiz.paiId)) return 'A pasta de cima dela não existe mais.';
        estado.nos.push(...copia(m.nos));
        estado.itens.push(...copia(m.itens).filter((i) => !duplicado(i.chave)));
        // Os links públicos voltam desativados: reabrir o acesso para quem é de fora é uma decisão à parte.
        links().push(...copia(m.links).map((l) => (l.ativo ? Object.assign(l, { ativo: false, desativadoEm: agora() }) : l)));
        return '';
      }
      case 'adicionar': {
        const antes = estado.itens.length;
        estado.itens = estado.itens.filter((i) => !m.ids.includes(i.id));
        return estado.itens.length < antes ? '' : 'Os itens já saíram do app.';
      }
      case 'removerItem':
        if (item(m.item.id)) return 'O item já voltou.';
        if (duplicado(m.item.chave)) return 'Um item igual entrou no app depois.';
        estado.itens.push(Object.assign(copia(m.item), no(m.item.noId) ? {} : { noId: 'n0' })); // sem a pasta, volta para a Caixa de entrada
        return '';
      case 'campos-item': {
        const it = item(m.id);
        if (!it) return 'O item não está mais no app.';
        Object.assign(it, copia(m.antes));
        return '';
      }
      case 'gerarLink': {
        const l = links().find((x) => x.id === m.id);
        if (!l || !l.ativo) return 'O link já foi desativado.';
        Object.assign(l, { ativo: false, desativadoEm: agora() });
        return '';
      }
      case 'desativarLink': {
        const l = links().find((x) => x.id === m.id);
        if (!l || !no(l.noId)) return 'A pasta do link não existe mais.';
        if (linkAtivo(l.noId)) return 'A pasta já tem outro link público ativo.';
        Object.assign(l, { ativo: true, desativadoEm: null });
        return '';
      }
      case 'convidar':
        if (!estado.equipe.some((x) => x.id === m.id)) return 'A pessoa já saiu da equipe.';
        estado.equipe = estado.equipe.filter((x) => x.id !== m.id);
        return '';
      case 'removerMembro':
        if (estado.equipe.some((x) => x.id === m.membro.id)) return 'A pessoa já voltou para a equipe.';
        estado.equipe.push(copia(m.membro));
        return '';
      case 'campos-membro': {
        const p = estado.equipe.find((x) => x.id === m.id);
        if (!p) return 'A pessoa não está mais na equipe.';
        Object.assign(p, copia(m.antes));
        return '';
      }
      case 'responsavel':
        if (!estado.equipe.some((x) => x.id === m.de)) return 'A pessoa não está mais na equipe.';
        estado.conta.responsavelId = m.de;
        return '';
      case 'pasta':
        if (!estado.pastas.some((p) => p.id === m.id)) return 'A pasta já foi desconectada.';
        estado.pastas = estado.pastas.filter((p) => p.id !== m.id);
        return '';
      case 'removerPasta':
        if (estado.pastas.some((p) => p.id === m.pasta.id)) return 'A pasta já voltou.';
        if (m.pasta.via === 'conta' && !estado.contas[m.pasta.plataforma].conectado) return `Conecte de novo a conta do ${NOMES_CONTA[m.pasta.plataforma]} antes.`;
        estado.pastas.push(copia(m.pasta));
        return '';
      default:
        return 'Esta mudança não dá para desfazer.';
    }
  }
  function desfazerSemSalvar(h) {
    if (!h) return 'Registro não encontrado.';
    if (h.desfeito) return 'Já foi desfeito.';
    if (!h.desfazer) return h.motivo || 'Esta mudança não dá para desfazer.';
    const erro = reverter(h.desfazer);
    if (!erro) h.desfeito = true;
    return erro;
  }
  // Devolve { ok: true } ou { erro: motivo }.
  function desfazer(histId) {
    const h = estado.historico.find((x) => x.id === histId);
    const erro = desfazerSemSalvar(h);
    if (erro) return { erro };
    registrar(`Desfez: ${h.descricao}`, catDe(h));
    mudou();
    return { ok: true };
  }
  // O botão da Árvore de nós desfaz só o último movimento.
  function desfazerUltimo() {
    const h = estado.historico.find((x) => catDe(x) === 'movimentos' && x.desfazer && !x.desfeito);
    return h ? desfazer(h.id) : { erro: 'Nenhum movimento para desfazer.' };
  }
  // "Desconsiderar a partir daqui": este registro e todos os mais novos que ainda dá para desfazer.
  const pendentesDesde = (histId) => {
    const i = estado.historico.findIndex((x) => x.id === histId);
    return i < 0 ? [] : estado.historico.slice(0, i + 1).filter((x) => x.desfazer && !x.desfeito);
  };
  function desconsiderarDesde(histId) {
    const alvo = estado.historico.find((x) => x.id === histId);
    const falhas = [];
    let feitos = 0;
    pendentesDesde(histId).forEach((h) => { // do mais novo para o mais antigo
      const erro = desfazerSemSalvar(h);
      if (erro) falhas.push({ descricao: h.descricao, erro }); else feitos += 1;
    });
    if (feitos) registrar(`Desconsiderou ${feitos} alteração(ões) feitas desde ${new Date(alvo.data).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}`, 'geral');
    mudou();
    return { feitos, falhas };
  }
  function aceitarSugestao(id) {
    const s = estado.sugestoes.find((x) => x.id === id);
    if (s) moverItem(s.itemId, s.paraNoId, { silencioso: true, origem: 'sugestão aceita' });
    estado.sugestoes = estado.sugestoes.filter((x) => x.id !== id);
    mudou();
  }
  function recusarSugestao(id) {
    estado.sugestoes = estado.sugestoes.filter((x) => x.id !== id);
    mudou();
  }

  // ---------- Itens ----------
  function tipoPorUrl(url, plataforma) {
    if (plataforma === 'instagram' || plataforma === 'linkedin') return plataforma;
    if (/spreadsheets|\.xlsx?($|\?)/i.test(url)) return 'planilha';
    if (/\.(png|jpe?g|gif|webp|svg|psd)($|\?)/i.test(url)) return 'imagem';
    if (/\.(mp4|mov)($|\?)/i.test(url)) return 'video';
    return plataforma === 'site' ? 'link' : 'documento';
  }
  function tipoPorArquivo(nome) {
    if (/\.(png|jpe?g|gif|webp|svg|psd|ai)$/i.test(nome)) return 'imagem';
    if (/\.(xlsx?|csv)$/i.test(nome)) return 'planilha';
    if (/\.(mp4|mov|avi)$/i.test(nome)) return 'video';
    return 'documento';
  }
  function tituloDoLink(url) {
    try {
      const u = new URL(url);
      const partes = u.pathname.split('/').filter(Boolean);
      return u.hostname.replace(/^www\./, '') + (partes.length ? ' / ' + decodeURIComponent(partes[partes.length - 1]) : '');
    } catch (e) { return url; }
  }
  function novoItem(campos) {
    return Object.assign({ id: novoId('i'), status: 'ok', tags: [], responsaveis: [], descricao: '', legenda: '', conteudoTexto: '', tamanhoMB: 0, fixado: false, ultimaChecagem: agora() }, campos);
  }
  // Monta o item sem salvar: a prévia de Adicionar mostra exatamente o que vai entrar.
  // id: opcional, para o item salvo ser o mesmo da prévia (inclusive a cor da miniatura).
  function itemDoLink({ id, url, titulo, noId, armazenamento, wayback }) {
    const idt = App.identidade.chaveDoLink(url);
    if (!idt) return { erro: 'Link inválido. Confira se ele começa com https://' };
    const existente = duplicado(idt.chave);
    if (existente) return { duplicado: existente };
    const plataforma = App.identidade.detectarPlataforma(url);
    return { item: novoItem({
      ...(id ? { id } : {}), titulo: titulo || tituloDoLink(url), tipo: tipoPorUrl(url, plataforma), plataforma, url,
      noId: noId || 'n0', armazenamento: armazenamento || 'referencia', wayback: !!wayback,
      status: App.PLATAFORMAS[plataforma].verificavel ? 'ok' : 'nao_verificavel', chave: idt.chave, camada: idt.camada,
    }) };
  }
  const itemDoArquivo = ({ id, nome, tamanhoMB, chave }, noId, armazenamento) => novoItem({
    ...(id ? { id } : {}), titulo: nome, tipo: tipoPorArquivo(nome), plataforma: 'arquivo', url: '', noId, armazenamento, tamanhoMB, chave, camada: 3, status: 'nao_verificavel',
  });
  function adicionarLink(campos) {
    const r = itemDoLink(campos);
    if (!r.item) return r;
    const it = r.item;
    estado.itens.push(it);
    registrar(`Adicionou "${it.titulo}" em "${nomeNo(it.noId)}"`, 'itens', { tipo: 'adicionar', ids: [it.id] });
    mudou();
    return { item: it };
  }
  // Recebe vários arquivos de uma vez para atualizar a tela uma vez só
  function adicionarArquivos(lista, noId, armazenamento) {
    const resultado = { adicionados: [], repetidos: [] };
    lista.forEach((arq) => {
      const existente = duplicado(arq.chave);
      if (existente) { resultado.repetidos.push(existente); return; }
      const it = itemDoArquivo(arq, noId, armazenamento);
      estado.itens.push(it);
      resultado.adicionados.push(it);
    });
    if (resultado.adicionados.length) registrar(`Adicionou ${resultado.adicionados.length} arquivo(s) em "${nomeNo(noId)}"`, 'itens', { tipo: 'adicionar', ids: resultado.adicionados.map((i) => i.id) });
    mudou();
    return resultado;
  }
  // Edições do item entram no histórico com o valor de antes, para dar para desconsiderar.
  const CAMPOS_ITEM = { titulo: 'título', descricao: 'descrição', legenda: 'legenda', tags: 'tags', responsaveis: 'responsáveis' };
  function atualizarItem(id, campos) {
    const it = item(id);
    const mudaram = Object.keys(campos).filter((k) => JSON.stringify(it[k]) !== JSON.stringify(campos[k]));
    if (!mudaram.length) return;
    const antes = copia(Object.fromEntries(mudaram.map((k) => [k, it[k] === undefined ? null : it[k]])));
    const titulo = it.titulo;
    Object.assign(it, campos);
    const textos = mudaram.filter((k) => CAMPOS_ITEM[k]).map((k) => CAMPOS_ITEM[k]);
    const partes = [];
    if (textos.length) partes.push(`Editou "${titulo}" (${textos.join(', ')})`);
    if (mudaram.includes('armazenamento')) partes.push(`Mudou onde fica "${titulo}" para ${App.ARMAZENAMENTO[campos.armazenamento].nome}`);
    if (mudaram.includes('fixado')) partes.push(campos.fixado ? `Fixou "${titulo}"` : `Liberou "${titulo}" para a IA mover`);
    if (mudaram.includes('status')) partes.push(`Marcou o link de "${titulo}" como revisado`);
    if (partes.length) registrar(partes.join('; '), 'itens', { tipo: 'campos-item', id, antes });
    mudou();
  }
  function removerItem(id) {
    registrar(`Removeu "${item(id).titulo}" do app (o original não mudou)`, 'itens', { tipo: 'removerItem', item: copia(item(id)) });
    estado.itens = estado.itens.filter((i) => i.id !== id);
    mudou();
  }
  // Simulação: no sistema real, o servidor checa o link pela regra da plataforma
  function checarLink(id) {
    const it = item(id);
    if (!App.PLATAFORMAS[it.plataforma].verificavel) it.status = 'nao_verificavel';
    it.ultimaChecagem = agora();
    mudou();
    return it.status;
  }
  function trocarLink(id, url) {
    const idt = App.identidade.chaveDoLink(url);
    if (!idt) return false;
    const it = item(id);
    const plataforma = App.identidade.detectarPlataforma(url);
    const antes = copia({ url: it.url, plataforma: it.plataforma, chave: it.chave, camada: it.camada, ultimaChecagem: it.ultimaChecagem, status: it.status });
    Object.assign(it, { url, plataforma, chave: idt.chave, camada: idt.camada, ultimaChecagem: agora(), status: App.PLATAFORMAS[plataforma].verificavel ? 'ok' : 'nao_verificavel' });
    registrar(`Trocou o link de "${it.titulo}"`, 'itens', { tipo: 'campos-item', id, antes });
    mudou();
    return true;
  }
  function criarTag(nome) {
    nome = nome.trim();
    if (!nome) return null;
    const existente = todasTags().find((t) => t.toLowerCase() === nome.toLowerCase());
    if (existente) return existente;
    estado.tagsCriadas.push(nome);
    salvar();
    return nome;
  }

  // ---------- Busca ----------
  const PALAVRAS_VAZIAS = ['para', 'com', 'que', 'uma', 'dos', 'das', 'nos', 'nas', 'pelo', 'pela'];
  const normalizar = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const termos = (texto) => normalizar(texto).split(/[^a-z0-9]+/).filter((t) => t.length > 2 && !PALAVRAS_VAZIAS.includes(t));
  const radical = (t) => (t.length > 5 ? t.slice(0, -2) : t); // "aprovada" encontra "aprovado"
  const PESOS = { titulo: 3, tags: 2, descricao: 1, legenda: 1, conteudo: 1 };

  // modo: 'simples' (título e tags), 'ia' (linguagem natural) ou 'conteudo' (Pro Max, com aceite)
  function buscar(texto, modo) {
    const p = plano();
    const lista = termos(texto);
    if (!lista.length) return { erro: 'Digite pelo menos uma palavra com 3 letras ou mais.' };
    if (modo !== 'simples') {
      if (!p.cotaIA) return { erro: 'O plano Grátis não tem busca com IA.', verPlanos: true };
      if (estado.cotas.ia >= p.cotaIA) return { erro: `Você já usou as ${p.cotaIA} buscas com IA deste mês.`, verPlanos: true };
    }
    if (modo === 'conteudo') {
      if (!p.buscaConteudo) return { erro: 'A busca no conteúdo dos arquivos é exclusiva do Pro Max.', verPlanos: true };
      if (!estado.conta.aceiteConteudo) return { erro: 'A busca no conteúdo precisa do aceite do responsável.' };
    }
    const casa = (valor, t) => (modo === 'simples' ? valor.includes(t) : valor.includes(radical(t)));
    const resultados = [];
    estado.itens.forEach((it) => {
      if (privadoEfetivo(it.noId)) return; // nada dentro de nós privados é analisado
      const campos = { titulo: it.titulo, tags: it.tags.join(' ') };
      if (modo !== 'simples') Object.assign(campos, { descricao: it.descricao, legenda: it.legenda });
      if (modo === 'conteudo') campos.conteudo = it.conteudoTexto;
      let pontos = 0;
      const onde = new Set();
      lista.forEach((t) => Object.entries(campos).forEach(([nome, valor]) => {
        if (casa(normalizar(valor), t)) { pontos += PESOS[nome]; onde.add(nome); }
      }));
      if (pontos) resultados.push({ tipo: 'item', item: it, pontos, onde: [...onde] });
    });
    // Nós privados aparecem só pelo nome e pela descrição
    estado.nos.filter((n) => n.privado).forEach((n) => {
      const alvo = normalizar(n.nome + ' ' + n.descricao);
      const pontos = lista.filter((t) => casa(alvo, t)).length;
      if (pontos) resultados.push({ tipo: 'no', no: n, pontos, quantidade: itensDoNo(n.id, true).length });
    });
    resultados.sort((a, b) => b.pontos - a.pontos);
    if (modo !== 'simples') { estado.cotas.ia += 1; salvar(); }
    return { resultados };
  }

  // ---------- Iguais e parecidos (embaixo dos resultados da busca) ----------
  // Iguais: o mesmo nome, sem contar maiúsculas, acentos, extensão e marcas de cópia ("(1)", "cópia", "copy").
  // O app não bloqueia esses itens porque os links são diferentes (ex.: o .psd no OneDrive e o .png exportado no Dropbox).
  // Parecidos: 2 palavras do nome ou 2 tags em comum.
  const nomeBase = (t) => normalizar(t).replace(/\.[a-z0-9]{2,4}$/, '').replace(/[\s_-]*(\(\d+\)|\(?c[o]pia\)?|\(?copy\)?)$/, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const extensao = (t) => (String(t).match(/\.([a-z0-9]{2,4})$/i) || [])[1] || '';
  const palavrasDoNome = (t) => nomeBase(t).split(' ').filter((p) => p.length > 3 && !/^\d+$/.test(p) && !PALAVRAS_VAZIAS.includes(p));
  function iguaisEParecidos(base, idsNaLista) {
    const visiveis = estado.itens.filter((i) => !privadoEfetivo(i.noId)); // nada de nós privados, como na busca
    const pares = new Set();
    const iguais = [];
    const parecidos = new Map(); // um por item, o mais parecido
    base.forEach((a) => visiveis.forEach((b) => {
      const par = [a.id, b.id].sort().join('|');
      if (a.id === b.id || pares.has(par)) return;
      if (nomeBase(a.titulo) && nomeBase(a.titulo) === nomeBase(b.titulo)) {
        pares.add(par);
        iguais.push({ item: b, de: a, outroFormato: extensao(a.titulo).toLowerCase() !== extensao(b.titulo).toLowerCase() });
        return;
      }
      if (idsNaLista.has(b.id)) return; // já aparece nos resultados
      const palavras = palavrasDoNome(a.titulo).filter((p) => palavrasDoNome(b.titulo).includes(p));
      const tags = a.tags.filter((t) => b.tags.includes(t));
      const pontos = palavras.length * 2 + tags.length;
      if ((palavras.length >= 2 || tags.length >= 2) && pontos > ((parecidos.get(b.id) || {}).pontos || 0)) {
        parecidos.set(b.id, { item: b, de: a, palavras, tags, pontos });
      }
    }));
    iguais.forEach((x) => parecidos.delete(x.item.id));
    return { iguais, parecidos: [...parecidos.values()].sort((x, y) => y.pontos - x.pontos).slice(0, 6) };
  }

  // ---------- Relatório ----------
  function relatorio() {
    const vazio = () => ({ ok: 0, alterado: 0, quebrado: 0, nao_verificavel: 0, total: 0 });
    const porStatus = vazio();
    const porPlataforma = {};
    const monitorados = estado.itens.filter((i) => i.plataforma !== 'arquivo');
    monitorados.forEach((i) => {
      porStatus[i.status]++;
      porStatus.total++;
      const p = porPlataforma[i.plataforma] || (porPlataforma[i.plataforma] = vazio());
      p[i.status]++;
      p.total++;
    });
    const problemas = monitorados.filter((i) => i.status === 'quebrado' || i.status === 'alterado');
    return { porStatus, porPlataforma, problemas, data: estado.relatorio.ultimo };
  }
  function gerarRelatorioAvulso() {
    if (estado.cotas.avulsos >= plano().relatoriosAvulsos) return false;
    estado.cotas.avulsos++;
    estado.relatorio.ultimo = agora();
    mudou();
    return true;
  }
  function definirEnvioEmail(ligado) {
    estado.relatorio.enviarEmail = !!ligado;
    mudou();
  }

  function destinatariosRelatorio() {
    if (estado.conta.tipo === 'empresa') return estado.equipe.filter((m) => m.recebeRelatorio).map((m) => m.email);
    return estado.conta.emailRelatorio ? [estado.usuario.email] : [];
  }

  // ---------- Reorganização mensal (Pro Max) ----------
  function propostaReorganizacao() {
    const validas = [];
    const deFora = []; // itens fixados e nós privados nunca entram na proposta
    estado.reorganizacao.mudancas.forEach((m) => {
      const it = item(m.itemId);
      if (!it || !no(m.paraNoId) || it.noId === m.paraNoId) return;
      (it.fixado || privadoEfetivo(it.noId) || privadoEfetivo(m.paraNoId) ? deFora : validas).push({ m, it });
    });
    return { validas, deFora };
  }
  function aplicarReorganizacao(escolhas) {
    const movimentos = [];
    escolhas.forEach(({ id, paraNoId }) => {
      const m = estado.reorganizacao.mudancas.find((x) => x.id === id);
      const it = m && item(m.itemId);
      if (!it || !no(paraNoId) || it.noId === paraNoId) return;
      movimentos.push({ tipo: 'item', id: it.id, de: it.noId, para: paraNoId });
      it.noId = paraNoId;
    });
    estado.reorganizacao.estado = 'aplicada';
    if (movimentos.length) registrar(`Aplicou a reorganização de ${estado.reorganizacao.mes} (${movimentos.length} mudança(s))`, 'movimentos', { tipo: 'lote', movimentos });
    mudou();
    return movimentos.length;
  }
  function recusarReorganizacao() {
    estado.reorganizacao.estado = 'recusada';
    registrar(`Recusou a reorganização de ${estado.reorganizacao.mes}`, 'movimentos', null, 'Recusar não mudou a árvore, então não há o que desfazer.');
    mudou();
  }
  function reabrirReorganizacao() { // só para a demonstração
    estado.reorganizacao.estado = 'pendente';
    mudou();
  }

  // ---------- Conta e assinatura ----------
  function entrar({ nome, email, novo }) {
    estado.conta.logado = true;
    if (novo) {
      estado.conta.onboardingFeito = false;
      estado.dicas = { ativas: true, vistas: {} }; // conta nova: cada tela mostra as dicas na primeira vez
    }
    const eu = estado.equipe.find((m) => m.id === estado.usuario.id);
    if (nome) { estado.usuario.nome = nome; if (eu) eu.nome = nome; }
    if (email) { estado.usuario.email = email; if (eu) eu.email = email; }
    salvar(); // quem chamou muda o endereço da página
  }
  function sair() {
    estado.conta.logado = false;
    mudou();
  }
  function concluirPrimeiroAcesso(planoId) {
    estado.conta.plano = planoId;
    estado.conta.onboardingFeito = true;
    salvar();
  }
  function mudarPlano(tipo, planoId) {
    estado.conta.tipo = tipo;
    estado.conta.plano = planoId;
    mudou();
  }
  const definirPlano = (id) => mudarPlano(estado.conta.tipo, id);
  const definirTipoConta = (tipo) => mudarPlano(tipo, estado.conta.plano);
  function iniciarTeste(cnpj) {
    const ate = new Date();
    ate.setDate(ate.getDate() + 30);
    Object.assign(estado.conta, { teste: { cnpj, ate: ate.toISOString() }, tipo: 'empresa', plano: 'promax' });
    registrar('Começou o teste grátis de 30 dias para empresas', 'conta', null, 'O teste grátis se cancela em Planos e assinatura.');
    mudou();
  }
  function cancelarAssinatura() {
    Object.assign(estado.conta, { plano: 'gratis', teste: null });
    mudou();
  }
  function atualizarPerfil({ nome, email }) {
    estado.usuario.nome = nome;
    estado.usuario.email = email;
    const eu = estado.equipe.find((m) => m.id === estado.usuario.id);
    if (eu) Object.assign(eu, { nome, email });
    mudou();
  }
  const meuEmailRelatorio = () => (estado.conta.tipo === 'empresa'
    ? !!(estado.equipe.find((m) => m.id === estado.usuario.id) || {}).recebeRelatorio
    : estado.conta.emailRelatorio);
  function definirMeuEmailRelatorio(ligado) {
    estado.conta.emailRelatorio = !!ligado;
    const eu = estado.equipe.find((m) => m.id === estado.usuario.id);
    if (eu) eu.recebeRelatorio = !!ligado;
    mudou();
  }

  // ---------- Contas conectadas e pastas ----------
  const NOMES_CONTA = Object.fromEntries(Object.entries(App.CONTAS).map(([id, c]) => [id, c.nome]));
  function conectarConta(qual, ligado) {
    const c = estado.contas[qual];
    c.conectado = !!ligado;
    c.email = ligado ? estado.usuario.email : '';
    if (!ligado) estado.pastas = estado.pastas.filter((p) => !(p.plataforma === qual && p.via === 'conta'));
    registrar(ligado ? `Conectou a conta do ${NOMES_CONTA[qual]}` : `Desconectou a conta do ${NOMES_CONTA[qual]} (acesso revogado)`,
      'conta', null, 'Conectar e desconectar contas passa pelo login da plataforma; faça em Contas conectadas.');
    mudou();
  }
  function adicionarPasta({ plataforma, nome, url, via }) {
    const p = { id: novoId('p'), plataforma, nome, url: url || '', via };
    estado.pastas.push(p);
    registrar(`Conectou a pasta "${nome}" (${NOMES_CONTA[plataforma]})`, 'conta', { tipo: 'pasta', id: p.id });
    mudou();
  }
  function removerPasta(id) {
    const p = estado.pastas.find((x) => x.id === id);
    estado.pastas = estado.pastas.filter((x) => x.id !== id);
    registrar(`Desconectou a pasta "${p.nome}"`, 'conta', { tipo: 'removerPasta', pasta: copia(p) });
    mudou();
  }

  // ---------- Armazenamento ----------
  const usoNuvemMB = () => estado.armazenamento.outrosMB + estado.itens.filter((i) => i.armazenamento === 'nuvem').reduce((s, i) => s + i.tamanhoMB, 0);
  const limiteMB = () => estado.armazenamento.limiteGB * 1024;

  // ---------- Privacidade e equipe ----------
  const ehResponsavel = () => estado.conta.responsavelId === estado.usuario.id;
  function darAceite() {
    if (!ehResponsavel()) return false;
    estado.conta.aceiteConteudo = { por: estado.usuario.nome, em: agora() };
    registrar('Deu o aceite para a busca no conteúdo dos arquivos', 'privacidade', null, 'O aceite só muda pela tela Privacidade e IA, pelo responsável da conta.');
    mudou();
    return true;
  }
  function retirarAceite() {
    estado.conta.aceiteConteudo = null;
    registrar('Retirou o aceite da busca no conteúdo dos arquivos', 'privacidade', null, 'O aceite só muda pela tela Privacidade e IA, pelo responsável da conta.');
    mudou();
  }
  function convidar({ nome, email, papel }) {
    const m = { id: novoId('u'), nome, email, papel, recebeRelatorio: false };
    estado.equipe.push(m);
    registrar(`Convidou ${nome} para o repositório, como ${papel}`, 'equipe', { tipo: 'convidar', id: m.id });
    mudou();
  }
  function removerMembro(id) {
    const m = estado.equipe.find((x) => x.id === id);
    if (!m || id === estado.usuario.id) return;
    estado.equipe = estado.equipe.filter((x) => x.id !== id);
    if (estado.conta.responsavelId === id) estado.conta.responsavelId = estado.usuario.id;
    registrar(`Removeu ${m.nome} do repositório`, 'equipe', { tipo: 'removerMembro', membro: copia(m) });
    mudou();
  }
  // Permissões e relatório de cada pessoa: entram no histórico com o valor de antes.
  function atualizarMembro(id, campos) {
    const m = estado.equipe.find((x) => x.id === id);
    const mudaram = Object.keys(campos).filter((k) => m[k] !== campos[k]);
    if (!mudaram.length) return;
    const antes = Object.fromEntries(mudaram.map((k) => [k, m[k]]));
    const partes = [];
    if (mudaram.includes('papel')) partes.push(`Mudou a permissão de ${m.nome} de ${m.papel} para ${campos.papel}`);
    if (mudaram.includes('recebeRelatorio')) partes.push(`${m.nome} ${campos.recebeRelatorio ? 'passou a receber' : 'deixou de receber'} o relatório semanal`);
    Object.assign(m, campos);
    if (partes.length) registrar(partes.join('; '), 'equipe', { tipo: 'campos-membro', id, antes });
    mudou();
  }
  function definirResponsavel(id) {
    const de = estado.conta.responsavelId;
    if (de === id) return;
    estado.conta.responsavelId = id;
    const nome = (estado.equipe.find((m) => m.id === id) || {}).nome || 'outra pessoa';
    registrar(`Passou a responsabilidade pela conta para ${nome}`, 'equipe', { tipo: 'responsavel', de });
    mudou();
  }

  // ---------- Link público (RF57, RN48) ----------
  const links = () => estado.links || (estado.links = []);
  const linkAtivo = (noId) => links().find((l) => l.noId === noId && l.ativo) || null;
  const linkPorToken = (token) => links().find((l) => l.token === token) || null;
  function gerarLinkPublico(noId) {
    const existente = linkAtivo(noId);
    if (existente) return existente;
    // Código aleatório e difícil de adivinhar; no sistema real ele vem do banco (link_publico.token)
    const letras = 'abcdefghijkmnpqrstuvwxyz23456789';
    const token = Array.from(crypto.getRandomValues(new Uint8Array(20)), (b) => letras[b % letras.length]).join('');
    const l = { id: novoId('l'), noId, token, ativo: true, criadoEm: agora(), criadoPor: estado.usuario.nome, desativadoEm: null };
    links().push(l);
    registrar(`Gerou o link público de "${nomeNo(noId)}"`, 'compartilhamento', { tipo: 'gerarLink', id: l.id });
    mudou();
    return l;
  }
  function desativarLinkPublico(id) {
    const l = links().find((x) => x.id === id);
    if (!l || !l.ativo) return;
    l.ativo = false;
    l.desativadoEm = agora();
    registrar(`Desativou o link público de "${nomeNo(l.noId)}"`, 'compartilhamento', { tipo: 'desativarLink', id: l.id });
    mudou();
  }

  // ---------- Dicas de uso (popup por tela, para conta nova) ----------
  // Não redesenham a tela: o popup some sozinho (dicas.js).
  const dicas = () => estado.dicas || (estado.dicas = { ativas: false, vistas: {} });
  function marcarDicaVista(pagina) { dicas().vistas[pagina] = true; salvar(); }
  function ligarDicas(ligado) { Object.assign(dicas(), { ativas: !!ligado, vistas: {} }); salvar(); }

  function resetar() {
    try { localStorage.removeItem(CHAVE); } catch (e) { /* ignora */ }
    estado = App.dadosIniciais();
    estado.conta.logado = true;
    mudou();
  }

  App.store = {
    get estado() { return estado; },
    no, item, filhos, caminho, caminhoTexto, privadoEfetivo, descendentes, itensDoNo, plano, todasTags, duplicado,
    linkAtivo, linkPorToken, gerarLinkPublico, desativarLinkPublico, marcarDicaVista, ligarDicas,
    criarNo, renomearNo, excluirNo, definirPrivado, personalizarNo, moverItem, moverNo, desfazer, desfazerUltimo, aceitarSugestao, recusarSugestao,
    catDe, pendentesDesde, desconsiderarDesde,
    itemDoLink, itemDoArquivo, adicionarLink, adicionarArquivos, iguaisEParecidos, atualizarItem, removerItem, checarLink, trocarLink, criarTag,
    buscar, relatorio, gerarRelatorioAvulso, definirEnvioEmail, destinatariosRelatorio,
    propostaReorganizacao, aplicarReorganizacao, recusarReorganizacao, reabrirReorganizacao,
    entrar, sair, concluirPrimeiroAcesso, mudarPlano, definirPlano, definirTipoConta, iniciarTeste, cancelarAssinatura,
    atualizarPerfil, meuEmailRelatorio, definirMeuEmailRelatorio,
    conectarConta, adicionarPasta, removerPasta, usoNuvemMB, limiteMB,
    ehResponsavel, darAceite, retirarAceite, convidar, removerMembro, atualizarMembro, definirResponsavel, resetar,
  };
})();
