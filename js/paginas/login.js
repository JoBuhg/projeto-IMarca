/* Página: Login e cadastro (tela cheia, sem menu) */
(function () {
  const { esc, on, toast } = App.ui;

  App.paginas.login = {
    titulo: 'Entrar',
    telaCheia: true,
    render(el) {
      const u = App.uiEstado;
      const criar = u.loginModo === 'criar';
      el.innerHTML = `<div class="auth"><div class="auth-cartao">
        <div class="marca"><span class="marca-logo">&amp;</span>&amp;Marca</div>
        <p class="suave">Peças, referências e entregas de todos os clientes em um só lugar.</p>
        <div class="segmentado largo" role="tablist">
          <button type="button" role="tab" class="seg${criar ? '' : ' ativo'}" aria-selected="${!criar}" data-modo="entrar">Entrar</button>
          <button type="button" role="tab" class="seg${criar ? ' ativo' : ''}" aria-selected="${criar}" data-modo="criar">Criar conta</button>
        </div>
        <form id="f-login" class="form">
          ${criar ? '<label class="campo"><span>Nome</span><input name="nome" required autocomplete="name"></label>' : ''}
          <label class="campo"><span>E-mail</span><input name="email" type="email" required autocomplete="email" value="${criar ? '' : esc(App.store.estado.usuario.email)}"></label>
          <label class="campo"><span>Senha</span><input name="senha" type="password" required minlength="6" autocomplete="${criar ? 'new-password' : 'current-password'}"></label>
          ${criar
            ? '<label class="check"><input type="checkbox" required> <span>Li e aceito os termos de uso e a política de privacidade (LGPD).</span></label>'
            : '<button type="button" class="link pequeno alinhar-esquerda" id="esqueci">Esqueci minha senha</button>'}
          <button class="btn primario">${criar ? 'Criar conta' : 'Entrar'}</button>
        </form>
        <p class="suave pequeno">Protótipo: qualquer e-mail e uma senha com 6 caracteres ou mais funcionam.</p>
      </div></div>`;

      on(el, 'click', '[data-modo]', (ev, b) => { u.loginModo = b.dataset.modo; App.rerender(); });
      on(el, 'click', '#esqueci', () => {
        const email = el.querySelector('[name=email]').value.trim();
        if (email) toast(`Enviamos um link de recuperação para ${email} (simulado).`);
        else toast('Digite seu e-mail primeiro.', 'aviso');
      });
      el.querySelector('#f-login').addEventListener('submit', (ev) => {
        ev.preventDefault();
        const f = new FormData(ev.target);
        App.store.entrar({ nome: (f.get('nome') || '').trim(), email: f.get('email').trim(), novo: criar });
        u.loginModo = 'entrar';
        u.passo = 1;
        location.hash = criar || !App.store.estado.conta.onboardingFeito ? '#/primeiro-acesso' : '#/arvore';
      });
    },
  };
})();
