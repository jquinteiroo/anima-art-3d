# Duas novas pinturas — prévia animada

`frontend/poc-mindar/acervo/novas-pinturas.html?v=20261205-cannon1` oferece as duas pinturas escolhidas, imagem original para comparação, câmera com arraste, reprodução/pausa, seleção de tempo e retorno à imagem original. Há links entre os ateliês das pinturas e dos novos monumentos. O enquadramento se ajusta ao tamanho da área disponível. Cannon Rock já abre selecionada.

- **A Corrente do Golfo / The Gulf Stream**, Winslow Homer, 1899, retrabalhada até 1906: mar em ondulação, deslocamento das nuvens e movimento localizado na tromba-d’água. A região do homem e do barco permanece fixa. [Registro do Met](https://www.metmuseum.org/art/collection/search/11122).
- **Cannon Rock**, Winslow Homer, 1895: ondas e espuma em avanço e recuo, com movimento localizado da arrebentação ao fundo e deslocamento lento das nuvens. Os rochedos dos dois lados e a faixa do horizonte ficam estáveis. [Registro do Met](https://www.metmuseum.org/art/collection/search/11113). Substitui Lake George por escolha do usuário; a imagem e o perfil antigos foram removidos desta prévia.

As imagens são de domínio público, obtidas pela API Open Access do Met. São mantidas inteiras, sem recorte ou geração de partes novas, com limite de 2.560 pixels e sem ampliação de originais menores. The Gulf Stream tem 2.560 × 1.580 pixels, cerca de 1,86 MB; Cannon Rock tem 1.894 × 1.893 pixels, cerca de 1,28 MB. `novas-pinturas.json` guarda autor, data, fonte, dimensões e hashes da imagem original e da textura utilizada, além de um pequeno contexto histórico em português.

## Movimento e integração

`met-painting-motion.mjs` define máscaras e shaders próprios, no perfil optativo `met-v1`. A interpretação utiliza uma malha com a imagem texturizada, com relevo e deslocamentos por região; não é uma reconstrução completa da cena. Bordas e regiões protegidas têm campos de movimento nulos. Os rochedos de Cannon Rock usam polígonos que seguem a silhueta, com suavização apenas fora das áreas protegidas, na água. As cores das imagens do Met são preservadas sem aplicar o mapeamento de tons da iluminação 3D.

As duas pinturas usam a fábrica `createModel` do acervo, com o mesmo ciclo de 16 segundos e a mesma transição `paintingEnvelope`: a imagem fica plana e imóvel no início e no fim. A fábrica das pinturas agora expõe `seek`, como a dos monumentos, para selecionar quadros sem reproduzir o ciclo. O ajuste de enquadramento `fitImage` é optativo. Os quatro perfis anteriores continuam separados e suas máscaras e shaders foram preservados.

Esta entrega é a prévia das animações. O catálogo principal, as oito imagens de reconhecimento compiladas e as narrações existentes permanecem como estão. A incorporação da expansão terá sua etapa de referências, compilação de alvos e áudios.

## Validação

O botão **Verificar as duas pinturas** renderiza quadros WebGL de 640 × 460 pela mesma fábrica. Compara 4/6 s e 8/12 s, fora da transição de entrada, além de 0/16 s e regiões protegidas. `validacao-novas-pinturas.json` guarda os resultados e os hashes das fontes verificadas. Ambas tiveram movimento visível e diferença RGB zero no fechamento do ciclo e nas regiões fixas. Cannon Rock apresentou 49.169 pixels alterados entre 4 e 6 segundos, com diferença zero nos rochedos esquerdo/direito e na região do horizonte. Também foram conferidos reprodução/pausa, retorno à imagem original e enquadramento de 390 × 844 da imagem quadrada. Não é um teste de câmera ou de desempenho em aparelho físico.

Os testes `met-paintings.test.mjs` verificam arquivos e procedência, orçamento de tamanho, preservação das regiões, campos finitos, bordas fixas e correspondência entre o relatório WebGL e o código atual. Após a troca por Cannon Rock, passaram os 19 testes das pinturas e do catálogo/reconhecimento. A suíte completa havia passado com 58 testes na entrega anterior, incluindo os monumentos, posicionamento, câmera e narração.

## Preparar as imagens novamente

Com Python e Pillow, na raiz do projeto:

```powershell
python docs/acervo/preparar-pinturas-met.py
```

O script consulta os IDs 11122 e 11113, confirma o domínio público e baixa as imagens originais antes de preparar os JPEGs e o manifesto.
