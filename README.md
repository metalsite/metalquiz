# Metal Quiz — Rock, Metal e Subculturas

Quiz de múltipla escolha em 5 níveis (Fã de Rock, Headbanger, Underground, Arquivista, Mestre das Subculturas), cópia expandida do Death Metal Quiz original de thyagorbr-debug/metalquiz.

- 600 perguntas (120 por nível), incluindo as 23 perguntas do Death Metal Quiz original que faltavam, 15 por partida (opções 10 e 30), 3 vidas, 20s por pergunta, dica que elimina 2 alternativas, explicação a cada resposta.
- Anti-repetição: o jogo guarda no aparelho (localStorage) as perguntas já vistas por nível e só recicla o banco quando ele esgota.
- Fase 2 concluída: 600 perguntas (40 partidas de 15 sem repetir no total do banco; 8 partidas por nível).
- Ranking local no aparelho + ranking global (Top 20) via Firebase Auth (Google) + Firestore, projeto metal-quiz-7b59d (plano gratuito). Acesso ao jogo livre, sem login; login Google só no fim da partida, se o jogador quiser gravar a pontuação no ranking global.
