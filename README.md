# Gloow Base

Protótipo do caderno interno da equipe Gloow: um misto de Notion e Google Keep.

- **Equipe:** cada pessoa cria o próprio perfil, com três abas:
  - **Demandas:** o que precisa ser feito, com prazo.
  - **Reuniões:** agendadas e realizadas.
  - **Anotações:** em cartões coloridos.
- **Números no topo do perfil:** demandas concluídas, reuniões realizadas e reuniões agendadas.
- **Pastas e páginas:** editor de texto com títulos, listas, checklist e citação.
- **Busca:** encontra qualquer coisa (`Ctrl K` ou `⌘ K`).

## Como abrir

Não precisa instalar nada. Baixe ou clone este repositório e dê dois cliques em `index.html`.

Se o navegador não carregar as fontes abrindo direto do arquivo, rode um servidor local dentro da pasta e acesse `http://localhost:8000`:

```bash
python3 -m http.server 8000
```

## Onde ficam os dados

Ficam no próprio navegador (localStorage), no seu computador. Não tem login, banco de dados nem internet. Para guardar uma cópia, ou levar os dados para outro computador, use **Dados e backup → Exportar backup** no menu lateral. Esse arquivo `.json` pode ser salvo aqui no repositório.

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
- `assets/logo.png`: logo do Gloow App
- `fonts/`: Bricolage Grotesque e Figtree, incluídas para funcionar offline
