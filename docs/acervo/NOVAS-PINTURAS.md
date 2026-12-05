# Duas novas pinturas — prévia animada

`frontend/poc-mindar/acervo/novas-pinturas.html?v=20261205-met3` oferece as duas pinturas escolhidas, imagem original para comparação, câmera com arraste, reprodução/pausa, seleção de tempo e retorno à imagem original. Há links entre os ateliês das pinturas e dos novos monumentos. O enquadramento se ajusta ao tamanho da área disponível.

- **A Corrente do Golfo / The Gulf Stream**, Winslow Homer, 1899, retrabalhada até 1906: mar em ondulação, deslocamento das nuvens e movimento localizado na tromba-d’água. A região do homem e do barco permanece fixa. [Registro do Met](https://www.metmuseum.org/art/collection/search/11122).
- **Lago George / Lake George**, John Frederick Kensett, 1869: ondulações do lago e movimento lento das nuvens. Montanhas, ilhas, pedras e a vegetação do primeiro plano ficam estáveis. [Registro do Met](https://www.metmuseum.org/art/collection/search/11311).

As imagens são de domínio público, obtidas pela API Open Access do Met. São mantidas inteiras, sem recorte ou geração de partes novas, e reduzidas a 2.560 pixels de largura para uso local. Os JPEGs têm cerca de 1,86 MB e 1,66 MB. `novas-pinturas.json` guarda autor, data, fonte, dimensões e hashes da imagem original e da textura utilizada, além de um pequeno contexto histórico em português.

## Movimento e integração

`met-painting-motion.mjs` define máscaras e shaders próprios, no perfil optativo `met-v1`. A interpretação utiliza uma malha com a imagem texturizada, com relevo e deslocamentos por região; não é uma reconstrução completa da cena. Bordas e regiões protegidas têm campos de movimento nulos. As cores das imagens do Met são preservadas sem aplicar o mapeamento de tons da iluminação 3D.

As duas pinturas usam a fábrica `createModel` do acervo, com o mesmo ciclo de 16 segundos e a mesma transição `paintingEnvelope`: a imagem fica plana e imóvel no início e no fim. A fábrica das pinturas agora expõe `seek`, como a dos monumentos, para selecionar quadros sem reproduzir o ciclo. O ajuste de enquadramento `fitImage` é optativo. Os quatro perfis anteriores continuam separados e suas máscaras e shaders foram preservados.

Esta entrega é a prévia das animações. O catálogo principal, as oito imagens de reconhecimento compiladas e as narrações existentes permanecem como estão. A incorporação da expansão terá sua etapa de referências, compilação de alvos e áudios.

## Validação

O botão **Verificar as duas pinturas** renderiza quadros WebGL de 640 × 460 pela mesma fábrica. Compara 4/6 s e 8/12 s, fora da transição de entrada, além de 0/16 s e regiões protegidas. `validacao-novas-pinturas.json` guarda os resultados e os hashes das fontes verificadas. Ambas tiveram movimento visível e diferença RGB zero no fechamento do ciclo e nas regiões fixas. Também foram conferidos troca de obra, reprodução/pausa, retorno à imagem original e enquadramento de 390 × 844. Não é um teste de câmera ou de desempenho em aparelho físico.

Os testes `met-paintings.test.mjs` verificam arquivos e procedência, orçamento de tamanho, preservação das regiões, campos finitos, bordas fixas e correspondência entre o relatório WebGL e o código atual. A suíte completa passou com 58 testes, incluindo os perfis anteriores, monumentos, posicionamento, câmera e narração.

## Preparar as imagens novamente

Com Python e Pillow, na raiz do projeto:

```powershell
python docs/acervo/preparar-pinturas-met.py
```

O script consulta os IDs 11122 e 11311, confirma o domínio público e baixa as imagens originais antes de preparar os JPEGs e o manifesto.
