/* Identificação dos itens em 3 camadas (regra da especificação):
   1) ID da plataforma tirado do link; 2) URL padronizada; 3) hash do conteúdo (arquivos locais).
   Esta lógica não depende da tela e pode ser levada para o sistema real. */
window.App = window.App || {};

(function () {
  const RASTREIO = /^(utm_.*|fbclid|gclid|igsh|igshid|si|usp|ref|ref_src)$/i;
  const ENCURTADORES = ['bit.ly', '1drv.ms', 'db.tt', 'lnkd.in', 'tinyurl.com', 't.co', 'instagr.am'];

  function lerUrl(texto) {
    try { return new URL(String(texto).trim()); } catch (e) { return null; }
  }
  const hostDe = (u) => u.hostname.toLowerCase().replace(/^www\./, '');

  function detectarPlataforma(texto) {
    const u = lerUrl(texto);
    if (!u) return 'site';
    const h = hostDe(u);
    if (h === 'drive.google.com' || h === 'docs.google.com') return 'drive';
    // O OneDrive das empresas fica em <empresa>-my.sharepoint.com; o resto de sharepoint.com são os sites e as equipes do Teams.
    if (h === 'onedrive.live.com' || h === '1drv.ms' || h.endsWith('-my.sharepoint.com')) return 'onedrive';
    if (h.endsWith('.sharepoint.com')) return 'sharepoint';
    if (h === 'dropbox.com' || h.endsWith('.dropbox.com') || h.endsWith('dropboxusercontent.com') || h === 'db.tt') return 'dropbox';
    if (h === 'instagram.com' || h === 'instagr.am') return 'instagram';
    if (h === 'linkedin.com' || h === 'lnkd.in') return 'linkedin';
    return 'site';
  }

  // Camada 1: ID da plataforma
  function idDaPlataforma(texto) {
    const u = lerUrl(texto);
    if (!u) return null;
    const h = hostDe(u);
    const p = u.pathname;
    if (h === 'drive.google.com' || h === 'docs.google.com') {
      const m = p.match(/\/(?:file|document|spreadsheets|presentation)\/d\/([\w-]{10,})/) ||
                p.match(/\/folders\/([\w-]{10,})/);
      if (m) return 'drive:' + m[1];
      if (u.searchParams.get('id')) return 'drive:' + u.searchParams.get('id');
    }
    if (h === 'instagram.com') {
      const m = p.match(/\/(?:p|reel|reels|tv)\/([\w-]+)/);
      if (m) return 'instagram:' + m[1];
    }
    if (h === 'linkedin.com') {
      const m = (p + u.search).match(/activity[-:](\d{10,})/);
      if (m) return 'linkedin:' + m[1];
    }
    if (h === 'onedrive.live.com') {
      const id = u.searchParams.get('resid') || u.searchParams.get('id');
      if (id) return 'onedrive:' + id;
    }
    // SharePoint: o id do documento (sourcedoc) ou o código do link de compartilhamento (/:x:/s/Site/código).
    if (h.endsWith('.sharepoint.com') && !h.endsWith('-my.sharepoint.com')) {
      const doc = (u.searchParams.get('sourcedoc') || u.searchParams.get('UniqueId') || '').replace(/[{}]/g, '').toLowerCase();
      if (doc) return 'sharepoint:' + doc;
      const m = p.match(/^\/:[a-z]:\/[a-z]\/[^/]+\/([\w-]{15,})/i);
      if (m) return 'sharepoint:' + m[1];
    }
    // Dropbox: links compartilhados de arquivo (/scl/fi/código, /s/código) e de pasta (/scl/fo/código, /sh/código).
    if (h === 'dropbox.com') {
      const m = p.match(/^\/(?:scl\/fi|scl\/fo|s|sh)\/([\w-]{6,})/);
      if (m) return 'dropbox:' + m[1];
    }
    return null;
  }

  // Camada 2: URL padronizada (sem www, sem rastreio, sem # e sem barra final)
  function normalizarUrl(texto) {
    const u = lerUrl(texto);
    if (!u) return null;
    u.hash = '';
    u.hostname = hostDe(u);
    const params = [...u.searchParams.entries()]
      .filter(([k]) => !RASTREIO.test(k))
      .sort(([a], [b]) => a.localeCompare(b));
    u.search = '';
    params.forEach(([k, v]) => u.searchParams.append(k, v));
    if (u.pathname.length > 1 && u.pathname.endsWith('/')) u.pathname = u.pathname.slice(0, -1);
    let s = u.toString();
    if (u.pathname === '/' && !u.search) s = s.slice(0, -1);
    return s;
  }

  const ehEncurtado = (texto) => {
    const u = lerUrl(texto);
    return !!u && ENCURTADORES.includes(hostDe(u));
  };

  function chaveDoLink(texto) {
    const id = idDaPlataforma(texto);
    if (id) return { camada: 1, chave: id, explicacao: 'ID da plataforma tirado do link' };
    const n = normalizarUrl(texto);
    if (!n) return null;
    return {
      camada: 2,
      chave: 'url:' + n,
      explicacao: ehEncurtado(texto)
        ? 'URL padronizada; no sistema real, o servidor segue o link curto até o endereço final'
        : 'URL padronizada',
    };
  }

  // Camada 3: hash do conteúdo do arquivo
  async function chaveDoArquivo(arquivo) {
    try {
      const resumo = await crypto.subtle.digest('SHA-256', await arquivo.arrayBuffer());
      const hex = [...new Uint8Array(resumo)].map((b) => b.toString(16).padStart(2, '0')).join('');
      return { camada: 3, chave: 'hash:' + hex.slice(0, 16), explicacao: 'Hash do conteúdo (SHA-256)' };
    } catch (e) {
      // Alguns navegadores bloqueiam o SHA-256 fora de https; usa um resumo simples só no protótipo.
      let h = 0;
      for (const c of arquivo.name + arquivo.size + arquivo.lastModified) h = (h * 31 + c.charCodeAt(0)) >>> 0;
      return { camada: 3, chave: 'hash:' + h.toString(16), explicacao: 'Hash simplificado (protótipo)' };
    }
  }

  App.identidade = { detectarPlataforma, idDaPlataforma, normalizarUrl, ehEncurtado, chaveDoLink, chaveDoArquivo };
})();
