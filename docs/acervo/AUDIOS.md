# Narrações em português e inglês

Preparação em 4 de dezembro de 2026, na branch `feature/acervo-3d`.

## Estado atual

Os 16 roteiros estão preparados em `frontend/poc-mindar/acervo/audio/roteiros`, com o texto integral do contexto histórico exibido na ficha de cada obra. São 13.171 caracteres: 6.604 em português brasileiro e 6.567 em inglês. As versões de imagens e modelos não foram alteradas.

**Os MP3s ainda não foram gerados.** O site do ElevenLabs solicitou autenticação na conta do usuário. O manifesto `acervo/audio/narracoes.json` registra `awaiting_authentication`, e suas 16 entradas estão como `pending`. Nenhum crédito foi consumido nesta preparação. A geração deve usar a conta ElevenLabs com créditos já autorizada pelo usuário, em português e inglês.

O app está preparado para reproduzir arquivos locais quando as entradas forem verificadas e marcadas como prontas. Enquanto não existe narração pronta para a obra/idioma, mantém a leitura atual pelo navegador. Um MP3 pronto que falhe não é substituído silenciosamente por outra voz: a interface oferece nova tentativa. Ao mudar de idioma ou obra, fechar a ficha ou sair da página, a reprodução anterior é interrompida. Os arquivos são carregados ao tocar em ouvir, sem download antecipado durante a abertura da câmera.

## Geração no ElevenLabs

Usar a página Text to Speech da conta autorizada. Selecionar uma voz nativa de português brasileiro e uma voz nativa de inglês, com tom calmo e claro de audioguia. Conferir uma amostra de cada idioma, principalmente nomes próprios, antes de gerar o restante. Não criar novas vozes nem adquirir créditos adicionais. Não substituir o serviço por outro fornecedor.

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

Referências oficiais: [Text to Speech](https://elevenlabs.io/docs/pt/eleven-creative/playground/text-to-speech), [criação de fala pela API](https://elevenlabs.io/docs/api-reference/text-to-speech/convert). A preparação não usa uma API key no frontend.
