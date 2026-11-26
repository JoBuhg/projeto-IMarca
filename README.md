# &Marca — Protótipo

Protótipo navegável das 16 páginas do app de organização de links e arquivos para publicitários.
Feito em HTML, CSS e JavaScript puro, sem frameworks e sem instalação. Os dados são de exemplo e as integrações (Google Drive, OneDrive, SharePoint, Dropbox, Instagram, IA, e-mail) são simuladas.

O nome da marca é &Marca, o mesmo do documento do grupo.

## Como abrir

- Dê dois cliques em `index.html` (abre direto no navegador), **ou**
- Rode um servidor local na pasta: `python -m http.server 8765` e acesse `http://localhost:8765`.

O app começa na tela de login: qualquer e-mail e uma senha com 6 caracteres funcionam. "Criar conta" leva ao Primeiro acesso e liga as dicas de cada tela, que aparecem uma vez, na primeira visita.
No topo, os seletores de **Demonstração** trocam o tipo de conta (Pessoal/Empresa) e o plano (Grátis, Pro, Pro Max) para ver o que muda.
Em Configurações, "Restaurar dados de exemplo" desfaz tudo o que foi alterado (os dados ficam salvos no navegador).

## Telas

| Área | Tela | Endereço | O que dá para testar |
| --- | --- | --- | --- |
| Entrada | Login e cadastro | `#/login` | Entrar, criar conta com aceite dos termos, recuperar senha |
| Entrada | Primeiro acesso | `#/primeiro-acesso` | 4 passos: conectar contas, primeiros links, árvore sugerida, plano |
| Organização | Árvore de nós | `#/arvore` | Navegar cliente → campanha → peça, arrastar itens e nós, criar/renomear/excluir nó, nó privado, filtros, sugestões da IA, desfazer |
| Organização | Detalhe do item | `#/item/<id>` | Editar título, descrição, tags e responsáveis; status do link e o que a plataforma verifica; correção de link quebrado; onde o arquivo fica; mover |
| Organização | Adicionar itens | `#/adicionar` | Colar link (plataforma, identificação, duplicados), enviar arquivos (hash), ver antes de adicionar como o item fica na árvore e na pasta de destino, conectar pasta pelo bot (Drive) ou pela conta (OneDrive, SharePoint ou Dropbox) |
| Organização | Histórico | `#/historico` | Tudo o que muda no repositório (movimentos, pastas, itens, equipe e permissões, links públicos, privacidade, conta), com filtros por tipo e por pessoa; desfazer quase tudo, com o motivo quando não dá; "Desconsiderar a partir daqui" desfaz uma alteração e todas as mais novas de uma vez |
| IA e monitoramento | Busca | `#/busca` | Título e tags, com IA (cota por plano) e no conteúdo (Pro Max, com aceite); embaixo dos resultados, prévia dos itens iguais (mesmo nome, em outro lugar ou formato) e parecidos. Exemplo: buscar "banner" |
| IA e monitoramento | Reorganização mensal | `#/reorganizacao` | Proposta da IA com antes e depois; editar destino, aceitar tudo, parte ou nada (Pro Max) |
| IA e monitoramento | Relatório de links | `#/relatorio` | Totais por status e plataforma, links com problema, relatório avulso, e-mail (Pro e Pro Max) |
| Conta | Contas conectadas | `#/contas` | Conectar/desconectar Google Drive, OneDrive, SharePoint e Dropbox, e-mail do bot, pastas, o que cada plataforma verifica |
| Conta | Armazenamento | `#/armazenamento` | Uso da nuvem e aviso perto do limite; mudar o modo de cada arquivo |
| Conta | Privacidade e IA | `#/privacidade` | Nós privados, aceite da busca no conteúdo (só o responsável), LGPD |
| Conta | Equipe | `#/equipe` | Convidar e remover, permissões, quem recebe o relatório, responsável (planos de empresa) |
| Conta | Planos e assinatura | `#/planos` | Comparar planos para pessoas e empresas, uso das cotas, teste de 30 dias com CNPJ, cancelar |
| Conta | Configurações | `#/configuracoes` | Perfil, e-mail do relatório, ligar as dicas de novo, restaurar dados, sair |
| Compartilhamento | Link público | `#/publico/<código>` | O que o visitante vê sem conta e só para leitura: o nó compartilhado, os subnós e os itens. O link é gerado e desativado no botão "Compartilhar" da Árvore de nós (RF57). Exemplo: `#/publico/bf26lojaaurora7k2xq` |

## Estrutura

```
index.html            página única que carrega tudo
css/estilos.css       estilos; cores em variáveis (tema claro e escuro)
js/identidade.js      identificação dos itens em 3 camadas (ID da plataforma, URL padronizada, hash)
js/dados.js           dados de exemplo, planos, plataformas e status
js/store.js           estado e ações (mover, adicionar, buscar, relatório, planos, equipe...)
js/ui.js              ícones, cartões, janelas e utilidades de tela
js/paginas/*.js       uma tela por arquivo
js/dicas.js           dicas de cada tela, num popup que aparece uma vez para conta nova
js/app.js             roteador por endereço (#/...), login e menu lateral
```

## Como evoluir para o sistema real

- **`store.js`** é a camada que as telas usam. Cada ação vira uma chamada à API ou um serviço no app.
- **`identidade.js`** não depende da tela e pode ser reaproveitado (ou traduzido para Dart) quase como está. A validação de CNPJ (numérico e alfanumérico) está em `paginas/planos.js`.
- **`dados.js`** mostra o formato dos dados: nós, itens, histórico, sugestões, equipe e reorganização. Serve de base para o banco.
- **Telas:** como o app final será em Flutter, os arquivos de `js/paginas` servem de referência de layout, campos e fluxos. Se a versão web for feita em JavaScript, dá para aproveitar a estrutura direto.
- **Simulações a trocar:** login, checagem de links (`checarLink`), busca com IA (`buscar`), proposta de reorganização, seletores do Google Drive, da Microsoft e do Dropbox, bot de pastas, e-mails e pagamento.

## Pensado como app

O &Marca vai ser um app em Flutter, então o protótipo segue padrões de app, e não de site:

- **Computador e tablet:** o menu e as configurações ficam num popup aberto pelo botão do canto inferior esquerdo, e a lateral da tela fica para a lista de pastas (árvore).
- **Celular (até 760 px):** barra de navegação inferior com Árvore, Busca, Adicionar, Relatório e Mais (`NavigationBar`); o menu completo e os controles de demonstração ficam na gaveta aberta por "Mais" (`Drawer`).
- **Tela larga:** o conteúdo usa toda a largura da tela. Na árvore, o mapa ocupa a esquerda e a pasta escolhida fica à direita.
- **Sugestões da IA:** ficam num popup no canto superior direito, aberto por um ícone de notificação no canto direito do menu superior, em todas as telas, com a quantidade pendente num selo vermelho (sem sugestões, o botão continua lá e o popup avisa que não há nada). O botão "−" minimiza o popup, e a escolha fica salva no navegador. No celular, o popup começa minimizado.
- **Dicas só para conta nova:** as telas não têm textos de explicação fixos. Quem acaba de criar a conta vê, na primeira vez que abre cada tela, um popup de dicas no canto inferior esquerdo (no celular, acima da barra de navegação), com "Entendi" e "Não mostrar mais dicas". Fechado, ele não volta sozinho; o botão "?" no menu de cima mostra a dica da tela de novo, para qualquer conta. Em Configurações dá para ligar as dicas de novo. A conta de exemplo já conhece o app e não vê os popups: para testar, use "Criar conta" na tela de login. As dicas de todas as telas ficam em `js/dicas.js`.
- **Árvore em mapa interativo (tela inicial):** os nós aparecem como um diagrama, de Clientes até as peças. Dá para arrastar o mapa, aproximar e afastar (botões, Ctrl + roda do mouse ou dois dedos), abrir e fechar cada ramo, tocar num nó para ver os itens e soltar itens num nó. Os nós mostram a quantidade de itens, links com problema e compartilhamento. As ações da pasta (adicionar item, subnó, compartilhar, renomear, privado e excluir) ficam numa barra pequena, só de ícones, em cima da pasta escolhida; na lista e no celular, a mesma barra fica no painel, acima das subpastas. A lista continua como segundo modo (botões Mapa e Lista). O mapa vai até o fim da tela, com o botão do menu por cima, no canto inferior esquerdo (no celular, até a barra de navegação). No Flutter: `InteractiveViewer` + `CustomPaint`.
- **Personalizar pasta (RF55):** pelo botão de paleta da barra da pasta, cada empresa ganha o **logo** (enviado como imagem), um emoji ou as iniciais, uma **cor** e, se quiser, um **contorno tracejado** que delimita no mapa (e na lista) a área da empresa e de tudo o que está dentro dela. O logo e o ícone aparecem no mapa, na lista, no título da pasta e no link público. Os exemplos já vêm personalizados: Loja Aurora com logo (marca fictícia) e Café Serra com ☕, os dois com contorno.
- **Árvore no celular:** funciona como lista → detalhe. Tocar num nó abre o conteúdo dele, e "Clientes" volta para a lista.
- **Janelas e tabelas no celular:** as janelas sobem da parte de baixo (`BottomSheet`), e cada linha de tabela vira um cartão com o nome da coluna ao lado do valor.
- **Toque:** botões, links do menu e campos têm pelo menos 44 px de altura em telas de toque.

Ao criar telas novas, siga esses padrões e prefira componentes que existam no Flutter.
