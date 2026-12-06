# Gloow Base

Protótipo do app de gestão da equipe Gloow: demandas da empresa organizadas por setor, com acompanhamento de progresso.

- **Visão geral:** números da empresa, progresso de cada setor, o que precisa de atenção e a atividade recente.
- **Setores e frentes:** Aplicativo, Tráfego, Criativos e Copy, Social e Gestão. Dá para criar, renomear e apagar setores e frentes.
- **Demandas:** cada uma tem status (A fazer, Fazendo, Em revisão, Feito), responsável, prazo (dia e horário), prioridade e descrição. Aparecem em lista ou em quadro com arrastar e soltar.
- **Captura rápida:** `Roteiro do lançamento @Vitor #criativos dia 21 15h !alta`.
- **Atividade:** registra conclusões e mudanças. Avisa quando um setor chega a 50%, 80% ou 100% das demandas concluídas.
- **Equipe e Minhas demandas:** carga de cada pessoa. O perfil tem demandas, reuniões e anotações.
- **Páginas:** editor de texto para processos e documentação, com subpáginas em qualquer nível (como no Notion).
- **Importar do Notion:** traz páginas, subpáginas, links entre elas e tabelas. Tabelas de tarefas viram demandas.
- **Colar com formatação:** texto copiado do Notion ou do Google Docs mantém títulos, listas, checklists e tabelas.
- **Busca:** `Ctrl K` ou `⌘ K`.

## Como abrir

Não precisa instalar nada. Baixe ou clone este repositório e dê dois cliques em `index.html`.

Se o navegador não carregar as fontes abrindo direto do arquivo, rode um servidor local dentro da pasta e acesse `http://localhost:8000`:

```bash
python3 -m http.server 8000
```

## Importar do Notion

1. No Notion, abra a página principal, clique em **•••** e em **Exportar**.
2. Escolha **Markdown e CSV**, ligue **Incluir subpáginas** e **Criar pastas para subpáginas**. Em conteúdo, escolha **sem arquivos e imagens** para a exportação ficar pequena.
3. Descompacte o `.zip`. Se vierem vários, descompacte todos na mesma pasta.
4. No Gloow Base, clique no ícone de enviar ao lado de **Páginas** (ou em **Dados e backup → Importar do Notion**) e escolha a pasta.

Antes de importar, o app mostra quantas páginas e tabelas achou. Para cada tabela dá para escolher: virar demandas, virar uma página com a tabela, ou não importar. Nas demandas, o app reconhece as colunas de status, responsável, prazo, prioridade e setor. Pessoas e setores que ainda não existem são criados.

Imagens e anexos ficam de fora; no lugar aparece um aviso "Imagem não importada". Funciona no Chrome, Edge e Safari do computador.

## Onde ficam os dados

Ficam no próprio navegador (IndexedDB, que aguenta centenas de MB), no seu computador. Não tem login, banco de dados nem internet. Para guardar uma cópia, ou levar os dados para outro computador, use **Dados e backup → Exportar backup** no menu lateral. Esse arquivo `.json` pode ser salvo aqui no repositório.

## Atalhos de escrita

| Digite no começo da linha | Vira |
|---|---|
| `# ` | Título |
| `## ` | Subtítulo |
| `- ` | Lista |
| `1. ` | Lista numerada |
| `[] ` | Checklist |
| `> ` | Citação |

## Arquivos

- `index.html`: estrutura da página
- `styles.css`: visual (paleta tirada da logo)
- `app.js`: toda a lógica
- `notion.js`: leitura da exportação do Notion e limpeza do texto colado
- `assets/logo.png`: logo do Gloow App
- `fonts/`: Schibsted Grotesk e Figtree, incluídas para funcionar offline
