# Ateliê de novos monumentos

## Torre de Pisa

Modelo estilizado original, gerado por `criar_pisa.py`, com materiais incluídos, seis galerias com 30 colunas cada, campanário com 12 colunas e embasamento com arcadas cegas. Oito níveis arquitetônicos, cornijas, porta e pequenos sinos compõem a interpretação. Referências de forma e proporção: [Opera della Primaziale Pisana](https://www.opapisa.it/wp-content/uploads/2025/06/Storia-della-Torre-in-CAA.pdf) e [Visit Tuscany](https://www.visittuscany.com/en/attractions/the-leaning-tower/). Não é uma réplica dimensional ou reconstrução técnica.

O arquivo `frontend/poc-mindar/models/acervo/pisa.glb` contém o clip `Equilibrio_de_Pisa`, de oito segundos: inclinação original de −4°, pausa inicial, desequilíbrio até −9°, recuperação até +0,5° e retorno à primeira pose. A plataforma é um nó independente e não recebe animação. A arquitetura se movimenta como um conjunto rígido, sem ondular as colunas. O movimento é uma interpretação lúdica. O GLB pode ser importado no Blender e a geometria pode ser regenerada pelo script.

Regenerar com Python e NumPy:

```powershell
python docs/acervo/modelos/criar_pisa.py
```

Prévia: `acervo/novos-monumentos.html`, com arraste da câmera, play/pause, pose original, seleção de tempo e download do GLB. Usa a mesma fábrica `createModel` e o mesmo reprodutor de clips do acervo. A torre ainda não foi adicionada ao catálogo/reconhecimento: a expansão completa incluirá referências, fichas, alvos e áudios próprios.

`pisa-modelo.json` registra tamanho, hash e geometria. O modelo tem 70.434 triângulos, sete primitivas de desenho e cerca de 2,8 MB. Vértices com mesma posição e normal são compartilhados, sem alterar a forma. `pisa-validacao-glb.json` registra zero erros e zero avisos no Khronos glTF Validator. A verificação real em WebGL de 400 × 400 (`pisa-validacao-webgl.json`) confirmou visibilidade, diferenças durante os movimentos e diferença RGB zero entre início e fim. Reprodução, pausa e pose original foram verificadas na prévia pública; layout observado em 390 × 844. A confirmação de desempenho físico no iPhone permanece pendente.

## Motherland Calls

O usuário autorizou a criação/adaptação da escultura e ofereceu fornecer o modelo-base. O arquivo ainda não foi recebido. O modelo enviado inicialmente, de Piter3D, não permite download no Sketchfab. A [alternativa de Neo_minigan](https://sketchfab.com/3d-models/the-motherland-calls-893bf47bc20b4d6d9b88a55c9d40dfe9) permite download e usa CC Attribution, com aproximadamente 1,87 milhão de triângulos e sem animações nativas (dados conferidos em 05/12/2026). Conservar os créditos da fonte ao derivar o modelo.

Entrada esperada: GLB ou ZIP completo, incluindo texturas. Ao receber o arquivo, inspecionar orientação, componentes, materiais e densidade; reduzir a geometria preservando silhueta, rosto, mãos, espada e pregas. A separação dos membros ou a criação de articulações depende da malha. Definir o movimento após essa inspeção, começando pela pose original e retornando a ela. Não há arquivo 3D substituto ou animação provisória apresentado como se fosse a escultura pronta.
