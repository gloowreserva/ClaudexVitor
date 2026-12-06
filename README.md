# Gloow Base

Protótipo do app de gestão da equipe Gloow: demandas da empresa organizadas por setor, com acompanhamento de progresso.

- **Visão geral:** números da empresa, progresso de cada setor, o que precisa de atenção e a atividade recente.
- **Setores e frentes:** Aplicativo, Tráfego, Criativos e Copy, Social e Gestão. Dá para criar, renomear e apagar setores e frentes.
- **Demandas:** cada uma tem status (A fazer, Fazendo, Em revisão, Feito), responsável, prazo (dia e horário), prioridade e descrição. Aparecem em lista ou em quadro com arrastar e soltar.
- **Captura rápida:** `Roteiro do lançamento @Vitor #criativos dia 21 15h !alta`.
- **Atividade:** registra conclusões e mudanças. Avisa quando um setor chega a 50%, 80% ou 100% das demandas concluídas.
- **Equipe e Minhas demandas:** carga de cada pessoa. O perfil tem demandas, reuniões e anotações.
- **Páginas:** editor de texto para processos e documentação.
- **Busca:** `Ctrl K` ou `⌘ K`.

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
- `fonts/`: Schibsted Grotesk e Figtree, incluídas para funcionar offline
