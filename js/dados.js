/* Dados de exemplo e tabelas fixas do protótipo.
   No sistema real, os dados vêm do servidor (API); as tabelas fixas podem virar configuração. */
window.App = window.App || {};

// Cotas de IA são valores de exemplo: o Pro tem 15% da cota do Pro Max; o Grátis não tem IA (decisão de 05/11/2026).
App.PLANOS = {
  gratis: { id: 'gratis', nome: 'Grátis', relatorio: false, relatoriosAvulsos: 0, cotaIA: 0, buscaConteudo: false, reorganizacao: false, linksVerificados: 50 },
  pro: { id: 'pro', nome: 'Pro', relatorio: true, relatoriosAvulsos: 0, cotaIA: 15, buscaConteudo: false, reorganizacao: false, linksVerificados: 50 },
  promax: { id: 'promax', nome: 'Pro Max', relatorio: true, relatoriosAvulsos: 5, cotaIA: 100, buscaConteudo: true, reorganizacao: true, linksVerificados: 50 },
};

// Matriz de capacidades por plataforma (aparece no próprio item).
// arquivos: a plataforma guarda arquivos, então o item pode virar cópia na nuvem do app ou só no dispositivo.
App.PLATAFORMAS = {
  drive: { nome: 'Google Drive', arquivos: true, verificavel: true, comoVerifica: 'API pelo ID do arquivo (exclusão, lixeira, permissão, modifiedTime, checksum)', limitacao: 'Documentos, Planilhas e Apresentações do Google não têm checksum; neles vale o modifiedTime' },
  onedrive: { nome: 'OneDrive', arquivos: true, verificavel: true, comoVerifica: 'Microsoft Graph pelo ID e delta query', limitacao: 'Contas corporativas podem exigir consentimento do administrador' },
  sharepoint: { nome: 'SharePoint', arquivos: true, verificavel: true, comoVerifica: 'Microsoft Graph pelo ID e delta query, como no OneDrive (inclui os arquivos das equipes do Teams)', limitacao: 'Precisa da conta Microsoft 365 da empresa, e o administrador pode ter de aprovar o app' },
  dropbox: { nome: 'Dropbox', arquivos: true, verificavel: true, comoVerifica: 'API do Dropbox pelo ID do arquivo ou do link compartilhado (exclusão, versão e content_hash)', limitacao: 'Links com senha ou data de validade (planos pagos do Dropbox) param de abrir para quem não tem acesso' },
  instagram: { nome: 'Instagram', verificavel: true, comoVerifica: 'oEmbed da Meta (sem token, até 1.000 requisições por hora)', limitacao: 'Só conteúdo público; o oEmbed não devolve miniatura' },
  linkedin: { nome: 'LinkedIn', verificavel: false, comoVerifica: 'Não verifica automaticamente', limitacao: 'Retorna código 999 para robôs' },
  site: { nome: 'Site', verificavel: true, comoVerifica: 'Requisição HEAD/GET, URL final e título', limitacao: 'Pode haver falso positivo em sites com firewall' },
  arquivo: { nome: 'Arquivo enviado', verificavel: false, comoVerifica: 'Não tem link para checar', limitacao: 'Identificado pelo hash do conteúdo' },
};

// Contas que a pessoa conecta para o app ler arquivos e pastas, sempre só com leitura (RNF15).
// plataforma: a chave em App.PLATAFORMAS dos itens que vêm dessa conta.
App.CONTAS = {
  google: { nome: 'Google Drive', icone: 'pasta', plataforma: 'drive', desc: 'Só leitura, e só nos arquivos que você escolher (escopo drive.file).' },
  onedrive: { nome: 'OneDrive', icone: 'nuvem', plataforma: 'onedrive', desc: 'Só leitura (Files.Read). Contas pessoais não precisam de consentimento de admin.' },
  sharepoint: { nome: 'SharePoint e Teams', icone: 'equipe', plataforma: 'sharepoint', desc: 'Pela conta Microsoft 365 da empresa, só leitura (Files.Read.All). A empresa pode exigir que o administrador aprove o app.' },
  dropbox: { nome: 'Dropbox', icone: 'caixa', plataforma: 'dropbox', desc: 'Só leitura (files.metadata.read). O conteúdo só é lido quando você guarda uma cópia na nuvem do app.' },
};

// Logo de exemplo da Loja Aurora (marca fictícia do protótipo), em SVG.
App.LOGO_EXEMPLO = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">'
  + '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#EC4899"/><stop offset="1" stop-color="#F59E0B"/></linearGradient></defs>'
  + '<rect width="64" height="64" rx="14" fill="url(#g)"/><path d="M15 46 32 15l17 31" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>'
  + '<path d="M22 36h20" stroke="#fff" stroke-width="6" stroke-linecap="round"/></svg>');

App.STATUS = {
  ok: { nome: 'OK', cor: 'ok' },
  alterado: { nome: 'Alterado', cor: 'alerta' },
  quebrado: { nome: 'Quebrado', cor: 'perigo' },
  nao_verificavel: { nome: 'Não verificável', cor: 'neutro' },
};

App.TIPOS = { imagem: 'Imagem', instagram: 'Post do Instagram', linkedin: 'Post do LinkedIn', planilha: 'Planilha', documento: 'Documento', video: 'Vídeo', link: 'Link' };
App.TIPO_ICONE = { imagem: 'imagem', instagram: 'instagram', linkedin: 'linkedin', planilha: 'planilha', documento: 'arquivo', video: 'video', link: 'globo' };

App.ARMAZENAMENTO = {
  local: { nome: 'Só neste dispositivo', icone: 'dispositivo', desc: 'Não conta no limite e não sincroniza entre dispositivos' },
  nuvem: { nome: 'Nuvem', icone: 'nuvem', desc: 'Fica no servidor do app; conta no limite e sincroniza' },
  referencia: { nome: 'Referência', icone: 'externo', desc: 'Fica na plataforma de origem; não conta no limite' },
};

App.TAGS_PREDEFINIDAS = ['Aprovado', 'Em aprovação', 'Rascunho', 'Reprovado', 'Feed', 'Stories', 'Banner', 'Azul', 'Vermelho', 'Black Friday'];

App.dadosIniciais = function () {
  const nos = [
    { id: 'n0', nome: 'Caixa de entrada', paiId: null, fixo: true },
    { id: 'n1', nome: 'Loja Aurora', paiId: null, icone: { tipo: 'logo', valor: App.LOGO_EXEMPLO }, cor: '#DB2777', contorno: true },
    { id: 'n2', nome: 'Black Friday 2026', paiId: 'n1' },
    { id: 'n3', nome: 'Instagram', paiId: 'n2' },
    { id: 'n4', nome: 'Banners do site', paiId: 'n2' },
    { id: 'n5', nome: 'Natal 2026', paiId: 'n1' },
    { id: 'n6', nome: 'Feed', paiId: 'n5' },
    { id: 'n7', nome: 'Café Serra', paiId: null, icone: { tipo: 'emoji', valor: '☕' }, cor: '#8B5E3C', contorno: true },
    { id: 'n8', nome: 'Lançamento Cold Brew', paiId: 'n7' },
    { id: 'n9', nome: 'LinkedIn', paiId: 'n8' },
    { id: 'n10', nome: 'Materiais impressos', paiId: 'n8' },
    { id: 'n11', nome: 'boletosAdmin', paiId: null, privado: true, descricao: 'Informações da equipe de administradores da empresa XXX' },
  ].map((n) => Object.assign({ privado: false, descricao: '', fixo: false }, n));

  // Completa o item com os valores padrão e a identificação (chave) tirada do link.
  function completar(i) {
    const item = Object.assign({ status: 'ok', tags: [], responsaveis: [], descricao: '', legenda: '', conteudoTexto: '', tamanhoMB: 0, fixado: false, ultimaChecagem: '2026-10-26T06:00:00' }, i);
    if (!item.chave) {
      const idt = App.identidade.chaveDoLink(item.url);
      item.chave = idt.chave;
      item.camada = idt.camada;
    } else {
      item.camada = 3;
    }
    return item;
  }

  const itens = [
    { id: 'i1', titulo: 'Arte BF - feed azul aprovado.png', tipo: 'imagem', plataforma: 'drive', url: 'https://drive.google.com/file/d/1AbCdEfGh123/view?usp=sharing', noId: 'n3', armazenamento: 'referencia', tamanhoMB: 4.2, tags: ['Aprovado', 'Azul', 'Black Friday', 'Feed'], descricao: 'Versão final aprovada pelo cliente', conteudoTexto: 'BLACK FRIDAY ATÉ 70% OFF LOJA AURORA' },
    { id: 'i2', titulo: 'Post Black Friday - carrossel', tipo: 'instagram', plataforma: 'instagram', url: 'https://www.instagram.com/p/C9xYzAbCdEf/?igsh=abc123', noId: 'n3', armazenamento: 'referencia', tags: ['Feed', 'Black Friday', 'Aprovado'], legenda: 'A Black Friday da Loja Aurora chegou! Descontos em toda a loja.' },
    { id: 'i3', titulo: 'Banner BF 1920x600.psd', tipo: 'imagem', plataforma: 'onedrive', url: 'https://onedrive.live.com/?id=ABC123!456', noId: 'n4', status: 'alterado', armazenamento: 'referencia', tamanhoMB: 180, tags: ['Banner', 'Em aprovação', 'Vermelho'], fixado: true },
    { id: 'i4', titulo: 'Cronograma Black Friday', tipo: 'planilha', plataforma: 'drive', url: 'https://docs.google.com/spreadsheets/d/1XyZ987abcdEF/edit', noId: 'n2', armazenamento: 'referencia', conteudoTexto: 'Cronograma: 01/11 teaser, 20/11 lançamento, 29/11 Black Friday' },
    { id: 'i5', titulo: 'Briefing Natal.docx', tipo: 'documento', plataforma: 'arquivo', url: '', chave: 'hash:9f2c41ab77d0e513', noId: 'n5', status: 'nao_verificavel', armazenamento: 'local', tamanhoMB: 0.3, conteudoTexto: 'Briefing da campanha de Natal: tons de verde e dourado' },
    { id: 'i6', titulo: 'Referência vitrine natalina', tipo: 'link', plataforma: 'site', url: 'https://www.pinterest.com/pin/123456789/', noId: 'n6', status: 'quebrado', armazenamento: 'referencia', tags: ['Rascunho'] },
    { id: 'i7', titulo: 'Post lançamento Cold Brew', tipo: 'linkedin', plataforma: 'linkedin', url: 'https://www.linkedin.com/posts/cafeserra_coldbrew-activity-7234567890123456789-AbCd', noId: 'n9', status: 'nao_verificavel', armazenamento: 'referencia', tags: ['Aprovado'], legenda: 'Chegou o Cold Brew da Café Serra.' },
    { id: 'i8', titulo: 'Folder Cold Brew A5.pdf', tipo: 'documento', plataforma: 'arquivo', url: '', chave: 'hash:51ee0c9d2a7b3f60', noId: 'n10', status: 'nao_verificavel', armazenamento: 'nuvem', tamanhoMB: 12, tags: ['Aprovado'] },
    { id: 'i9', titulo: 'Vídeo teaser Cold Brew.mp4', tipo: 'video', plataforma: 'drive', url: 'https://drive.google.com/file/d/1VidTeaserColdBrew9/view', noId: 'n8', armazenamento: 'referencia', tamanhoMB: 850 },
    { id: 'i10', titulo: 'IMG_2034.jpg', tipo: 'imagem', plataforma: 'arquivo', url: '', chave: 'hash:0c3a9be12d44f871', noId: 'n0', status: 'nao_verificavel', armazenamento: 'nuvem', tamanhoMB: 3.1 },
    { id: 'i11', titulo: 'Story BF contagem regressiva', tipo: 'instagram', plataforma: 'instagram', url: 'https://www.instagram.com/reel/DAbC123xyz/', noId: 'n0', armazenamento: 'referencia', legenda: 'Faltam 3 dias para a Black Friday!' },
    { id: 'i12', titulo: 'boleto_outubro.pdf', tipo: 'documento', plataforma: 'arquivo', url: '', chave: 'hash:77aa01f3c9e2b4d5', noId: 'n11', status: 'nao_verificavel', armazenamento: 'nuvem', tamanhoMB: 0.2, conteudoTexto: 'Boleto de outubro' },
    { id: 'i13', titulo: 'Planilha de mídia Cold Brew', tipo: 'planilha', plataforma: 'onedrive', url: 'https://onedrive.live.com/?id=XYZ789!12', noId: 'n8', status: 'quebrado', armazenamento: 'referencia' },
    // O mesmo banner do i3, exportado em PNG e salvo no Dropbox: aparece como "Igual" na busca.
    { id: 'i14', titulo: 'Banner BF 1920x600.png', tipo: 'imagem', plataforma: 'dropbox', url: 'https://www.dropbox.com/scl/fi/r7kq2bf1920x600/Banner-BF-1920x600.png?rlkey=ex4mpl3&dl=0', noId: 'n0', armazenamento: 'referencia', tamanhoMB: 2.4, tags: ['Banner', 'Black Friday'] },
  ].map(completar);

  // Item que a Ana removeu: fica guardado no histórico, para dar para desfazer a remoção.
  const removido = completar({ id: 'i15', titulo: 'Moodboard Natal 2025', tipo: 'link', plataforma: 'site', url: 'https://www.pinterest.com/lojaaurora/natal-2025/', noId: 'n5', armazenamento: 'referencia', tags: ['Rascunho'] });

  return {
    versao: 3,
    usuario: { id: 'u1', nome: 'Thiago', email: 'thiago@exemplo.com' },
    conta: { logado: false, onboardingFeito: true, tipo: 'empresa', plano: 'promax', responsavelId: 'u1', aceiteConteudo: { por: 'Thiago', em: '2026-10-20T10:00:00' }, emailRelatorio: true, teste: null },
    cotas: { ia: 4, avulsos: 1 },
    // Dicas de cada tela: só para conta nova (Criar conta liga). A conta de exemplo já conhece o app.
    dicas: { ativas: false, vistas: {} },
    armazenamento: { limiteGB: 5, outrosMB: 4200 }, // outrosMB: arquivos de exemplo que não aparecem na árvore
    contas: {
      google: { conectado: true, email: 'thiago@exemplo.com' }, onedrive: { conectado: false, email: '' },
      sharepoint: { conectado: false, email: '' }, dropbox: { conectado: false, email: '' },
    },
    botEmail: 'bot@marca-prototipo.iam.gserviceaccount.com',
    pastas: [{ id: 'p1', plataforma: 'google', nome: 'Clientes 2026', via: 'bot', url: 'https://drive.google.com/drive/folders/1PastaClientes2026xyz' }],
    equipe: [
      { id: 'u1', nome: 'Thiago', email: 'thiago@exemplo.com', papel: 'Administrador', recebeRelatorio: true },
      { id: 'u2', nome: 'Ana Souza', email: 'ana@exemplo.com', papel: 'Editor', recebeRelatorio: true },
      { id: 'u3', nome: 'Bruno Lima', email: 'bruno@exemplo.com', papel: 'Leitor', recebeRelatorio: false },
    ],
    reorganizacao: {
      mes: 'novembro de 2026',
      estado: 'pendente',
      mudancas: [
        { id: 'm1', itemId: 'i9', paraNoId: 'n9', motivo: 'O vídeo foi usado no post do LinkedIn' },
        { id: 'm2', itemId: 'i4', paraNoId: 'n3', motivo: 'O cronograma é consultado junto com as peças do Instagram' },
        { id: 'm3', itemId: 'i3', paraNoId: 'n2', motivo: 'Parecido com as outras peças da campanha' },
      ],
    },
    nos,
    itens,
    tagsCriadas: [],
    sugestoes: [
      { id: 's1', itemId: 'i11', paraNoId: 'n3', motivo: 'a legenda fala de Black Friday e o post é do Instagram' },
      { id: 's2', itemId: 'i10', paraNoId: 'n6', motivo: 'enviada no mesmo dia das outras peças de Natal' },
    ],
    // Do mais novo para o mais antigo. cat: tipo da mudança; desfazer: como voltar atrás; motivo: por que não dá.
    historico: [
      { id: 'h6', data: '2026-11-14T08:45:00', autor: 'Thiago', descricao: 'Conectou a conta do Google Drive', cat: 'conta', desfazer: null, motivo: 'Conectar e desconectar contas passa pelo login da plataforma; faça em Contas conectadas.', desfeito: false },
      { id: 'h5', data: '2026-11-12T11:00:00', autor: 'Ana Souza', descricao: 'Removeu "Moodboard Natal 2025" do app (o original não mudou)', cat: 'itens', desfazer: { tipo: 'removerItem', item: removido }, motivo: '', desfeito: false },
      { id: 'h4', data: '2026-11-10T16:20:00', autor: 'Ana Souza', descricao: 'Renomeou "Natal" para "Natal 2026"', cat: 'pastas', desfazer: { tipo: 'renomear', id: 'n5', de: 'Natal' }, motivo: '', desfeito: false },
      { id: 'h3', data: '2026-11-05T09:30:00', autor: 'Thiago', descricao: 'Mudou a permissão de Bruno Lima de Editor para Leitor', cat: 'equipe', desfazer: { tipo: 'campos-membro', id: 'u3', antes: { papel: 'Editor' } }, motivo: '', desfeito: false },
      { id: 'h2', data: '2026-11-03T10:00:00', autor: 'Thiago', descricao: 'Gerou o link público de "Black Friday 2026"', cat: 'compartilhamento', desfazer: { tipo: 'gerarLink', id: 'l1' }, motivo: '', desfeito: false },
      { id: 'h1', data: '2026-10-27T14:10:00', autor: 'Thiago', descricao: 'Moveu "Banner BF 1920x600.psd" de "Black Friday 2026" para "Banners do site"', cat: 'movimentos', desfazer: { tipo: 'item', id: 'i3', de: 'n2', para: 'n4' }, motivo: '', desfeito: false },
    ],
    relatorio: { ultimo: '2026-10-26T06:00:00', enviarEmail: true, destinatarios: ['thiago@exemplo.com', 'ana@exemplo.com'] },
    // Links públicos (RF57, RN48): só leitura, sem conta, um ativo por nó
    links: [
      { id: 'l1', noId: 'n2', token: 'bf26lojaaurora7k2xq', ativo: true, criadoEm: '2026-11-03T10:00:00', criadoPor: 'Thiago', desativadoEm: null },
    ],
  };
};
