# IFPE Patrimônio (Aplicativo Mobile)

Aplicativo mobile desenvolvido em React Native com Expo (SDK 58) para controle de materiais e bens patrimoniais do Instituto Federal de Pernambuco (IFPE). Permite consultar o inventário, cadastrar itens com foto e preço, ler etiquetas QR Code em campo (modo único ou lote contínuo), solicitar transferências e manutenções, aprovar pendências, acompanhar notificações e consultar a trilha de auditoria.

---

## Identidade Visual Oficial IFPE

A interface foi estruturada em estilo Liquid Glass utilizando a paleta oficial do IFPE e a marca modular 3x4 do instituto (`src/components/IfpeLogo.js`):

| Cor | Código HEX | Equivalência RGB | Equivalência Pantone | Aplicação no Aplicativo |
| :--- | :--- | :--- | :--- | :--- |
| Verde (módulos do símbolo) | `#2F9E41` | R50 G160 B65 | Pantone 362 C | Ações primárias, foco, aba ativa e status disponível |
| Vermelho (círculo do símbolo) | `#CD191E` | R200 G25 B30 | Pantone 187 C | Alertas de erro, validações, badges, exclusão e reprovação |
| Preto (tipografia da marca) | `#000000` | R0 G0 B0 | Pantone Process Black C | Tipografia da marca e títulos principais |
| Branco (negativa / fundos) | `#FFFFFF` | R255 G255 B255 | Não aplicável | Superfícies vítreas, textos sobre cabeçalhos escuros e reflexos |

---

## Principais Funcionalidades

* **Autenticação e Sessão JWT:** login persistente com `AsyncStorage`, cadastro com validação de CPF e medidor de força de senha, edição de perfil preservando CPF e telefone e limpeza de caches sensíveis no logout.
* **Catálogo e Gestão de Materiais:** busca por nome ou código patrimonial (`PAT`), filtros por categoria e local, cadastro e edição com fotografia da galeria e campo de preço unitário com máscara monetária `R$ 0,00`.
* **Ficha do Bem e Etiqueta QR Code IFPE:** visualização de métricas por status (Disponível, Em Uso e Reparo), seleção múltipla para transferência em lote e modal com etiqueta patrimonial oficial do IFPE (com regeneração no servidor para administradores).
* **Scanner Contínuo em Lote com Háptico:** leitura pela câmera com lanterna nos modos Único e Lote Contínuo, controle de duplicidade (cooldown de 2,2 segundos), feedback tátil via `expo-haptics`, conferência agrupada por local e envio direto para transferência em lote.
* **Movimentações, Manutenções e Aprovações:** solicitação de transferência individual ou em lote, abertura de chamado de manutenção, histórico com filtros por status (Todas, Aprovadas, Pendentes e Reprovadas) e central administrativa para aprovar ou reprovar pedidos com parecer.
* **Notificações e Auditoria Completa:** sino no cabeçalho com contador de alertas não lidos, gestão de notificações e tela de auditoria paginada (ADM) com filtros por entidade, ação, período e ID, exibindo dados anteriores e novos.
* **Modo Offline e Validação Local:** cache local com `AsyncStorage` e `OfflineBanner` para consulta sem internet, somado à validação inline offline em todos os formulários.

---

## Fluxogramas do Sistema

### 1. Arquitetura em Camadas do Aplicativo

```mermaid
flowchart TD
    subgraph Apresentacao["Camada de Apresentação (App.js e src/screens)"]
        S1["Login e Cadastro"]
        S2["Home, Detalhes e Cadastro de Material"]
        S3["Scanner QR, Movimentação e Manutenção"]
        S4["Pendências, Auditoria, Notificações e Perfil"]
    end

    subgraph Interface["Design System e Estado Global"]
        DS["Liquid Glass IFPE (GlassCard, GlassButton, LiquidBackdrop, IfpeLogo)"]
        FB["Feedback (Toast, NotificationBell, OfflineBanner, haptics.js)"]
        AUTH["AuthContext (Sessão JWT, Perfil e Logout Seguro)"]
    end

    subgraph Servicos["Serviços, Cache e Validação"]
        API["api.js (Axios + Bearer Token + EXPO_PUBLIC_API_URL)"]
        CACHE["cacheService.js (AsyncStorage + Índice de Patrimônios)"]
        UTILS["masks.js (R$ 0,00 / CPF / Telefone) e validators.js"]
    end

    subgraph Externo["Integrações Externas e Hardware"]
        REST["API REST Institucional (HTTPS / JSON)"]
        HW["Recursos Nativos Expo SDK 58 (Câmera, Galeria, Haptics, BlurView)"]
    end

    Apresentacao --> Interface
    Interface --> Servicos
    API --> REST
    CACHE --> HW
    FB --> HW
    UTILS --> Apresentacao
```

### 2. Navegação e Controle de Acesso por Perfil

```mermaid
flowchart TD
    START["Abertura do Aplicativo (App.js)"] --> CHECK{"Sessão JWT válida no AsyncStorage?"}
    CHECK -->|Não| AUTHSTACK["AuthStack: LoginScreen e CadastroScreen"]
    CHECK -->|Sim| ROLE{"Qual o perfil do usuário?"}

    ROLE -->|ROLE_COLABORADOR| CLIENTE["ClienteTabs (3 abas): Bens | Histórico | Perfil"]
    ROLE -->|ROLE_ADM| ADMIN["AdminTabs (5 abas): Bens | Movim. | Pedidos | Auditoria | Perfil"]

    CLIENTE --> MAT["MateriaisStack (Aba Bens)"]
    ADMIN --> MAT

    MAT --> HOME["HomeScreen (Catálogo e Busca)"]
    HOME --> DET["DetalhesMaterialScreen (Etiqueta QR e Lote)"]
    HOME --> SCAN["QrCodeScannerScreen (Único e Lote Contínuo)"]
    HOME --> CAD["CadastroMaterialScreen (ADM)"]
    HOME --> NOTIF["NotificacoesScreen"]
    DET --> MOV["MovimentacaoFormScreen"]
    DET --> MAN["ManutencaoFormScreen"]
    DET --> AUDITEM["AuditoriaRegistro (ADM)"]
```

### 3. Fluxo do Scanner Contínuo em Lote e Resiliência Offline

```mermaid
flowchart LR
    CAM["Câmera lê QR Code / Código de Barras"] --> NORM["Normaliza código (PAT-XXXXXX)"]
    NORM --> MODO{"Modo selecionado"}

    MODO -->|Único| BUSCA1["Consulta API /patrimonio/codigo"]
    BUSCA1 -->|Online OK| FICHA["Feedback háptico e abre DetalhesMaterialScreen"]
    BUSCA1 -->|Sem conexão| OFF1["Busca no cache AsyncStorage"]
    OFF1 -->|Encontrado| FICHA

    MODO -->|Lote Contínuo| DUP{"Já bipado ou em cooldown (2,2s)?"}
    DUP -->|Sim| AVISO["Vibração de aviso e ignora duplicado"]
    DUP -->|Não| BUSCA2["Consulta API ou fallback AsyncStorage"]
    BUSCA2 --> ADD["Adiciona ao lote e dispara vibração de sucesso"]
    ADD --> MODAL["Modal de Conferência (Itens e Resumo por Sala)"]
    MODAL --> TRANSF["Transferir Lote (MovimentacaoFormScreen)"]
```

---

## Estrutura do Projeto

```text
gestao-escritorio-mobile/
├── App.js                              # Navegação principal, headers IFPE e tab bar Liquid Glass
├── app.json                            # Configuração do projeto Expo
├── package.json                        # Dependências (Expo SDK 58 / React Native 0.88)
└── src/
    ├── components/
    │   ├── GlassButton.js              # Botões gradiente Liquid Glass (Verde, Vermelho e Glass)
    │   ├── GlassCard.js                # Cartões translúcidos com reflexo superior
    │   ├── IfpeLogo.js                 # Marca oficial modular 3x4 do IFPE
    │   ├── LiquidBackdrop.js           # Fundo gradiente com orbes luminosos
    │   ├── NotificationBell.js         # Sino de notificações no cabeçalho
    │   ├── OfflineBanner.js            # Faixa de modo offline e reconexão
    │   └── Toast.js                    # Alertas flutuantes de feedback
    ├── context/
    │   └── AuthContext.js              # Sessão JWT, role do usuário e limpeza no logout
    ├── screens/
    │   ├── AuditoriaScreen.js          # Trilha completa de auditoria (ADM)
    │   ├── CadastroMaterialScreen.js   # Cadastro/edição de material com máscara R$ 0,00
    │   ├── CadastroScreen.js           # Criação de conta com validação de CPF
    │   ├── DetalhesMaterialScreen.js   # Ficha do material, seleção em lote e Etiqueta QR IFPE
    │   ├── HomeScreen.js               # Catálogo, busca, filtros e atalho de scanner em lote
    │   ├── LoginScreen.js              # Autenticação de usuários
    │   ├── ManutencaoFormScreen.js     # Abertura de chamado técnico de manutenção
    │   ├── MovimentacaoFormScreen.js   # Solicitação de transferência individual ou em lote
    │   ├── MovimentacaoListScreen.js   # Histórico de movimentações com filtros por status
    │   ├── NotificacoesScreen.js       # Central de notificações
    │   ├── ProfileScreen.js            # Dados cadastrais, atualização de senha e logout
    │   ├── QrCodeScannerScreen.js      # Leitor QR Code (Único e Lote Contínuo)
    │   └── SolicitacoesPendentesScreen.js # Aprovação e reprovação de pedidos (ADM)
    ├── services/
    │   ├── api.js                      # Cliente Axios com Bearer JWT e EXPO_PUBLIC_API_URL
    │   └── cacheService.js             # Persistência offline, indexação e filtragem local
    ├── theme/
    │   └── theme.js                    # Tokens oficiais da paleta IFPE e Liquid Glass
    └── utils/
        ├── haptics.js                  # Feedback háptico com fallback para Vibration
        ├── masks.js                    # Máscaras R$ 0,00, CPF, telefone e datas
        └── validators.js               # Validação offline de todos os formulários
```

---

## Tecnologias Utilizadas

| Biblioteca / Ferramenta | Versão | Finalidade |
| :--- | :--- | :--- |
| Expo | `^58.1.1` | Plataforma de desenvolvimento, build e APIs nativas |
| React Native / React | `0.88.1` / `19.3.0` | Interface mobile multiplataforma (Android, iOS e Web) |
| React Navigation (Stack e Tabs) | `7.x` | Rotas autenticadas, pilhas de tela e barra inferior |
| Axios | `^1.15.2` | Requisições HTTP com interceptor JWT |
| AsyncStorage | `2.2.0` | Armazenamento da sessão e cache local offline |
| expo-camera | `~58.0.14` | Leitura de QR Code, código de barras e lanterna |
| expo-haptics | `~58.0.8` | Feedback tátil nas leituras do scanner e interações |
| expo-image-picker | `~58.0.10` | Seleção de fotografias dos materiais |
| expo-blur e expo-linear-gradient | `~58.0.x` | Acabamento visual Liquid Glass e cabeçalhos IFPE |

---

## Como Executar Localmente

### Pré-requisitos
* Node.js 18 ou superior
* Aplicativo **Expo Go (SDK 58)** instalado no celular Android ou iOS

### Passo a passo

```bash
# 1. Clonar o repositório e entrar na pasta
git clone https://github.com/guilhermeLuzDev/gestao-escritorio-mobile.git
cd gestao-escritorio-mobile

# 2. Instalar as dependências
npm install

# 3. Verificar compatibilidade das bibliotecas Expo
npx expo install --check

# 4. Iniciar o servidor Metro limpando o cache
npx expo start -c
```

Por padrão, o aplicativo já aponta para a API de produção publicada no Railway (`https://gestao-materiais-escritorio-backend-production.up.railway.app/api`). Caso queira testar contra um servidor local, crie um arquivo `.env` na raiz:

```env
EXPO_PUBLIC_API_URL=http://SEU_IP_LOCAL:8080/api
```

---

## Preparação para Deploy

### Gerar APK Android via EAS Build
O arquivo `eas.json` já está configurado com o perfil `preview` para geração direta de `.apk` conectado à API no Railway:

```bash
npm install -g eas-cli
eas login
eas build -p android --profile preview
```

### Exportação Web Estática

```bash
npx expo export --platform web
```

Os arquivos estáticos serão gerados na pasta `dist`, prontos para hospedagem em plataformas como Vercel ou Netlify (observando que o domínio publicado precisa estar liberado na política de CORS do backend).
