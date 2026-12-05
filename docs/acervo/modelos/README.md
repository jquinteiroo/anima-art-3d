# Ateliê de novos monumentos

## Torre de Pisa

Modelo estilizado original, gerado por `criar_pisa.py`, com materiais incluídos, seis galerias com 30 colunas cada, campanário com 12 colunas e embasamento com arcadas cegas. Oito níveis arquitetônicos, cornijas, porta e pequenos sinos compõem a interpretação. Referências de forma e proporção: [Opera della Primaziale Pisana](https://www.opapisa.it/wp-content/uploads/2025/06/Storia-della-Torre-in-CAA.pdf) e [Visit Tuscany](https://www.visittuscany.com/en/attractions/the-leaning-tower/). Não é uma réplica dimensional ou reconstrução técnica.

O arquivo `frontend/poc-mindar/models/acervo/pisa.glb` contém o clip `Balanco_Elastico_Pisa`, de seis segundos. A inclinação original de −4° é preservada na pose neutra. Dezesseis articulações permitem uma curvatura progressiva, com atraso de fase e balanço em dois eixos; a parte inferior e o pedestal ficam firmes. Há duas oscilações amplas e uma transição suave de volta ao primeiro quadro. O topo se desloca mais de 1,2 unidade em relação à pose original, para uma torre com aproximadamente 7,2 unidades de altura. O movimento é uma interpretação lúdica, no estilo flexível da Eiffel. A geometria não representa comportamento estrutural real.

A versão inicial, de oito segundos, tinha apenas um balanço rígido. O usuário pediu uma animação mais explícita; ela foi substituída pela versão elástica. O GLB pode ser importado no Blender e a geometria pode ser regenerada pelo script.

Regenerar com Python e NumPy:

```powershell
python docs/acervo/modelos/criar_pisa.py
```

Prévia: `acervo/novos-monumentos.html`, com arraste da câmera, play/pause, pose original, seleção de tempo e download do GLB. Usa a mesma fábrica `createModel` e o mesmo reprodutor de clips do acervo. A torre ainda não foi adicionada ao catálogo/reconhecimento: a expansão completa incluirá referências, fichas, alvos e áudios próprios.

`pisa-modelo.json` registra tamanho, hash e geometria. O modelo tem 70.434 triângulos, sete primitivas de desenho e cerca de 3,8 MB, incluindo pesos e articulações. Vértices com mesma posição e normal são compartilhados. `pisa-validacao-glb.json` registra zero erros e zero avisos no Khronos glTF Validator. A verificação real em WebGL de 400 × 400 (`pisa-validacao-webgl.json`) confirmou visibilidade, diferenças durante os movimentos e diferença RGB zero entre início e fim. Reprodução, pausa e pose original foram verificadas na prévia pública; o balanço também foi observado em 390 × 844. A confirmação de desempenho físico no iPhone permanece pendente.

## Motherland Calls

O usuário forneceu `the_motherland_calls.glb`, de 69.554.424 bytes. O arquivo contém o scan de [Neo_minigan](https://sketchfab.com/3d-models/the-motherland-calls-893bf47bc20b4d6d9b88a55c9d40dfe9), com licença CC BY 4.0; os créditos foram mantidos no GLB, na prévia e em `motherland-modelo.json`. O original foi somente lido e permanece intacto em Downloads; não é incorporado ao repositório.

`preparar_motherland.py` reúne os 21 blocos com o auxiliar `mesh-tools/reduzir-motherland.mjs`. A redução com atributos do meshoptimizer 1.3.0 preserva as coordenadas UV e as normais dos vértices originais, incluindo as separações entre regiões da textura. São 179.953 triângulos, 192.814 vértices e uma primitiva de desenho, contra 1.870.898 triângulos no original. O GLB tem 13.457.996 bytes, com orçamento de 14 MB nos testes. A foto de 8192 × 8192 foi reduzida para 4096 × 4096 por Lanczos e embutida como JPEG de qualidade 95, sem subamostragem de cor (1.238.603 bytes). O material mantém a iluminação já registrada na foto, como no arquivo do autor.

A versão anterior substituía a foto por cores de vértice e perdia os detalhes do rosto e das roupas. Essa aproximação foi removida; agora a fotografia usa o mapeamento original, sem transferência por proximidade. O arquivo maior é uma escolha para recuperar o detalhe visual; a contagem de triângulos e o número de desenhos permanecem reduzidos. A textura 4K requer cerca de 85 MiB na GPU com mipmaps, além da geometria. `motherland-inspecao.png` é uma visualização em quatro direções da geometria/fotografia de Neo_minigan, feita durante a inspeção.

O clip `Gesto_de_Convocacao` dura dez segundos. Seis articulações, com pesos graduais e no máximo quatro influências por vértice, permitem um gesto amplo de convocação: pequena antecipação, elevação do braço aberto, movimento da espada e do tronco, giro da cabeça e resposta atrasada do vestido. As amplitudes máximas locais são 32° no braço aberto, 18° no braço da espada, 20° na cabeça, 7° de giro do tronco e 8° no vestido. As curvas suaves têm a pose principal por volta de 3,2 s, um contramovimento em 6,6 s e retorno à posição neutra antes do fim. O movimento substitui o gesto curto da primeira versão.

Pés e base recebem somente a articulação fixa. A região alta da lâmina acompanha o braço da espada. Todos os canais começam e terminam na transformação neutra, com pequenas pausas nas extremidades. A ponta da espada e o braço aberto se deslocam mais de uma unidade, para uma escultura com oito unidades de altura. A foto 4K, a geometria e o tamanho do arquivo foram preservados. A verificação WebGL de 400 × 400 registrou 7.363 pixels alterados no gesto principal, contra 3.607 na versão anterior, e diferença RGB zero no retorno à primeira pose. Trata-se de uma interpretação animada da escultura.

Regenerar requer Python com NumPy e Pillow, Node e a dependência fixada no arquivo de lock. O auxiliar preserva os atributos durante a simplificação e o Python restaura a textura e a animação:

```powershell
npm ci --prefix docs/acervo/modelos/mesh-tools
python docs/acervo/modelos/preparar_motherland.py "C:/caminho/the_motherland_calls.glb"
```

O importador foi preparado para a orientação e a organização desse arquivo específico. `motherland-validacao-glb.json` registra zero erros e zero avisos no Khronos Validator. `motherland-validacao-webgl.json` confirma movimento e retorno exato da imagem renderizada. Os testes numéricos verificam que pés não se deslocam, que o gesto é visível e que a malha retorna à pose original. A confirmação no aparelho físico permanece pendente.

## Prévia e validação

`acervo/novos-monumentos.html?v=20261205-gesture1` oferece um seletor para os dois modelos, play/pause, pose original, seleção de tempo e download do GLB correspondente. A prévia usa a mesma fábrica de modelos e reprodução de clips do acervo. As obras ainda estão no ateliê de revisão; o catálogo e os alvos da galeria de oito obras permanecem inalterados. A integração da expansão terá imagens de referência, fichas e áudios próprios.

A suíte completa passou com 53 testes. As duas animações foram renderizadas no navegador sem erros de console e retornaram à pose original com diferença RGB zero. Os relatórios WebGL incluem o hash do GLB verificado. A branch continua `feature/acervo-3d`, sem alterar `master`.
