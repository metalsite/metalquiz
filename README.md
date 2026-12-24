# Metal Quiz — Rock, Metal e Subculturas

Quiz de múltipla escolha em 5 níveis (Fã de Rock, Headbanger, Underground, Arquivista, Mestre das Subculturas), cópia expandida do Death Metal Quiz original de thyagorbr-debug/metalquiz.

- 323 perguntas (níveis: 60/64/69/67/63), incluindo as 23 perguntas do Death Metal Quiz original que faltavam, 15 por partida (opções 10 e 30), 3 vidas, 20s por pergunta, dica que elimina 2 alternativas, explicação a cada resposta.
- Anti-repetição: o jogo guarda no aparelho (localStorage) as perguntas já vistas por nível e só recicla o banco quando ele esgota.
- Meta fase 2: 600 perguntas (40 partidas sem repetir).
- Ranking local no aparelho + ranking global (Top 20) via Firebase Auth (Google) + Firestore, projeto metal-quiz-7b59d (plano gratuito). Acesso ao jogo livre, sem login; login Google só no fim da partida, se o jogador quiser gravar a pontuação no ranking global.
