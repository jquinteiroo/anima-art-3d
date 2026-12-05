# Narrações em português e inglês

Preparação em 4 de dezembro de 2026, na branch `feature/acervo-3d`.

## Estado atual

Os 16 roteiros estão preparados em `frontend/poc-mindar/acervo/audio/roteiros`, com o texto integral do contexto histórico exibido na ficha de cada obra. São 13.171 caracteres: 6.604 em português brasileiro e 6.567 em inglês. As versões de imagens e modelos não foram alteradas.

**Os 16 MP3s foram gerados, baixados, verificados e integrados.** O manifesto `acervo/audio/narracoes.json` e as 16 entradas estão como `ready`. A geração foi feita na conta ElevenLabs autenticada pelo usuário, usando o texto integral das fichas. Foram consumidos 13.171 créditos, sem novas compras ou assinatura.

Vozes selecionadas na biblioteca do ElevenLabs: **Brian - Natural, Engaging & Expressive**, nativa brasileira, para português, e **Jarnathan - Confident and Versatile**, nativa americana, para inglês. Modelo: **Eleven Multilingual v2**. Os nomes originais dos downloads e as impressões digitais dos textos efetivamente preenchidos no editor foram registrados no manifesto, junto de SHA-256 dos textos e MP3s. Os parâmetros indicados nos nomes dos downloads foram mantidos, sem reprocessamento do som: português `sp98_s50_sb75_se0_b_m2`; inglês `sp100_s100_sb100_se0_m2`.

Os áudios totalizam aproximadamente 16,1 minutos e 15,75 MB; durações individuais de 45,7 a 93,0 segundos. Todos são MP3 mono a 44,1 kHz e foram decodificados integralmente com FFmpeg sem erros. Os textos de entrada foram conferidos com o catálogo. A verificação técnica não equivale a uma avaliação humana de pronúncia; a escuta editorial continua disponível nos arquivos e na galeria.

O botão Ouvir narração reproduz o arquivo local da obra e idioma selecionados. Ao mudar de idioma ou obra, fechar a ficha ou sair da página, a reprodução anterior é interrompida. Os arquivos são carregados ao tocar em ouvir, sem download antecipado durante a abertura da câmera. Um arquivo pronto que falhe não é substituído silenciosamente por outra voz: a interface oferece nova tentativa. O suporte à leitura antiga pelo navegador permanece apenas para entradas futuras que ainda não tenham arquivo pronto.

A suíte completa passou com 37 testes, incluindo hashes dos 16 MP3s e seleção de idioma. A reprodução real de Íris em português e inglês, o comando de parada e o fechamento da ficha foram verificados na galeria pelo navegador do computador, sem erros no console. A confirmação física de áudio no Safari do iPhone ainda depende do aparelho.


## Geração no ElevenLabs

Para regenerações futuras, usar a página Text to Speech da conta autorizada. Selecionar uma voz nativa de português brasileiro e uma voz nativa de inglês, com tom calmo e claro de audioguia. Conferir uma amostra de cada idioma, principalmente nomes próprios, antes de gerar o restante. Não criar novas vozes nem adquirir créditos adicionais. Não substituir o serviço por outro fornecedor.

Os textos de entrada estão no manifesto e nos arquivos `.txt`. Guardar os downloads como:

| Obra | Português | Inglês |
| --- | --- | --- |
| Campo de Trigo com Ciprestes | campo-pt-BR.mp3 | campo-en-US.mp3 |
| A Grande Onda | onda-pt-BR.mp3 | onda-en-US.mp3 |
| Íris | iris-pt-BR.mp3 | iris-en-US.mp3 |
| A Aula de Dança | danca-pt-BR.mp3 | danca-en-US.mp3 |
| Torre de Babel | babel-pt-BR.mp3 | babel-en-US.mp3 |
| O Pensador | pensador-pt-BR.mp3 | pensador-en-US.mp3 |
| Torre Eiffel | eiffel-pt-BR.mp3 | eiffel-en-US.mp3 |
| Estátua da Liberdade | liberdade-pt-BR.mp3 | liberdade-en-US.mp3 |

## Verificação e integração

Executar a partir da raiz do repositório:

```powershell
python docs/acervo/importar-narracoes.py --verify-scripts
python docs/acervo/importar-narracoes.py --source "C:/caminho/dos/16-audios"
```

O importador verifica todos os roteiros contra o catálogo, exige os 16 arquivos e usa ffprobe para verificar duração e codec MP3. Somente após a validação completa copia os arquivos para `frontend/poc-mindar/acervo/audio`, grava hashes e durações, marca o manifesto como pronto e habilita `narration[idioma]` no catálogo. Não lê nem armazena credenciais e não gera áudio. Preservar os arquivos originais baixados até concluir a escuta e o teste no celular.

`tests/narration-player.test.mjs` cobre seleção de idioma, interrupção de áudio, cancelamento enquanto carrega, falha de reprodução, compatibilidade com a leitura atual e correspondência dos 16 roteiros ao catálogo. A suíte completa passou com 37 testes. Depois da geração, testar os MP3s reais no navegador, inclusive reprodução no Safari após um toque, troca de idioma e fechamento da ficha.

Referências oficiais: [Text to Speech](https://elevenlabs.io/docs/pt/eleven-creative/playground/text-to-speech), [criação de fala pela API](https://elevenlabs.io/docs/api-reference/text-to-speech/convert). A reprodução não usa API key nem faz novas chamadas ao ElevenLabs.

## Narração durante o reconhecimento — 04/12/2026

O painel da obra reconhecida oferece Ouvir/Pausar/Continuar narração, seleção Português/English e tempo decorrido, inclusive quando recolhido. O áudio usa os mesmos MP3s da ficha; a pausa conserva o arquivo e a posição. A animação tem comandos próprios, identificados como “Pausar animação” e “Recomeçar animação”. A ficha também passa a oferecer pausa e continuação.

Perder a referência ou colocar a página em segundo plano pausa a narração. Ao reenquadrar a mesma obra, o visitante pode continuar do ponto anterior com um toque. Reconhecer outra obra, trocar de idioma, abrir a história ou encerrar a câmera libera o áudio anterior. A troca de idioma atualiza também o título e a descrição do painel e aguarda um novo toque para tocar o novo idioma. A chegada tardia do modelo 3D não reinicia o áudio.

A suíte passou com 43 testes, incluindo interrupção de play pendente, pausa/continuação, troca de idioma, callbacks repetidos de reconhecimento e perda/retorno da referência. Na galeria real, com `acervo.html?test-input=reference-video`, o MindAR reconheceu referências fornecidas por um vídeo de teste, usando a sessão e os callbacks normais da aplicação. Foram verificados MP3s de Íris e Babel em português e inglês, pausa com o contador parado em 0:09 e retomada em 0:10, perda/retorno em 0:07, troca de obra, passagem à ficha e controles recolhidos em 390 × 844. Nenhum erro de console; há o aviso preexistente do Three.js sobre outputEncoding. O parâmetro de diagnóstico é opcional, mostra um seletor de imagens identificado como TESTE e não abre a câmera física. Sem esse parâmetro, a galeria usa a câmera normalmente.

A reprodução física no Safari do iPhone ainda precisa ser conferida no aparelho. Nenhum áudio foi regenerado e nenhum crédito adicional foi consumido nesta alteração.

### Painel compacto

O botão de narração agora é circular, com ícone de play/pause e área de toque de 44 × 44 px. O nome completo da ação continua no rótulo acessível e na dica do botão. Idioma (PT/EN), reprodução e contador ficam na mesma linha; o painel recebeu espaçamentos menores e bordas mais suaves. Verificação visual em 390 × 844 e 320 × 740, incluindo painel recolhido, reprodução nos dois idiomas e pausa, sem transbordamento da barra de áudio. Os 12 testes existentes de narração passaram. Versão de cache: `20261204-hud2`.
