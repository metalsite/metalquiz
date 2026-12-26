# Metal Quiz — Rock, Metal e Subculturas

Quiz de múltipla escolha em 5 níveis (Fã de Rock, Headbanger, Underground, Arquivista, Mestre das Subculturas), cópia expandida do Death Metal Quiz original de thyagorbr-debug/metalquiz.

- 700 perguntas (140 por nível), incluindo as 23 perguntas do Death Metal Quiz original que faltavam, 15 por partida (opções 10 e 30), 3 vidas, 20s por pergunta, dica que elimina 2 alternativas, explicação a cada resposta.
- Anti-repetição: o jogo guarda no aparelho (localStorage) as perguntas já vistas por nível e só recicla o banco quando ele esgota.
- Banco em expansão horária: 700 perguntas (140 por nível), +10 por hora sem limite desde 26/12/2026 (V. 3.10).
- Ranking local no aparelho + ranking global (Top 20) via Firebase Auth (Google) + Firestore, projeto metal-quiz-7b59d (plano gratuito). Acesso ao jogo livre, sem login; login Google só no fim da partida, se o jogador quiser gravar a pontuação no ranking global.
