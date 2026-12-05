# Acervo de oito obras — versão de testes

A branch `feature/acervo-3d` reúne duas abas: **Pinturas** e **Monumentos e Esculturas**. A branch `master` e a galeria anterior (`frontend/poc-mindar/galeria.html`) permanecem preservadas. Quarto em Arles e Noite Estrelada estão fora do catálogo ativo; arquivos e pesquisa anteriores continuam no histórico do projeto.

## Testar

Execute `frontend/poc-mindar/testar-acervo.cmd` e abra `http://localhost:8765/acervo.html`. Mantenha o terminal aberto. Alternativa: na pasta `frontend/poc-mindar`, execute `python -m http.server 8765 --bind 127.0.0.1`. Não abra com `file://`.

No celular, use HTTPS. O endereço localhost do computador não abre o aplicativo no telefone. A visita carrega e reconhece as oito imagens independentemente da aba selecionada. As abas organizam a navegação do catálogo.

## Seleção e ordem dos alvos

| Índice MindAR | Obra | Aba | Apresentação |
| --- | --- | --- | --- |
| 0 | Campo de Trigo com Ciprestes | Pinturas | Relevo e movimento da galeria original |
| 1 | A Grande Onda de Kanagawa | Pinturas | Relevo e movimento da galeria original |
| 2 | Íris | Pinturas | Relevo e movimento da galeria original |
| 3 | A Aula de Dança | Pinturas | Relevo e movimento da galeria original |
| 4 | A Torre de Babel | Monumentos e Esculturas | Giro, paleta de pedra, ocre e terracota, e 24 trabalhadores |
| 5 | O Pensador | Monumentos e Esculturas | Respiração e movimento da cabeça, retornando à pose original |
| 6 | Torre Eiffel | Monumentos e Esculturas | Balanço flexível de 4 segundos |
| 7 | Estátua da Liberdade | Monumentos e Esculturas | Pose original → braços abertos → giro → retorno, em 16 segundos |

## Movimento e pose original

As quatro pinturas reaproveitam a fábrica `estudos/art-scene.mjs`, utilizada pela galeria original. Uma apresentação de 16 segundos parte da imagem plana, introduz relevo e movimento gradualmente e retorna à imagem plana antes de repetir. Não se tratam de reconstruções completas em 3D.

Babel usa o giro de apresentação e grupos de trabalhadores para sugerir escala. O Pensador usa um ciclo interpretativo de 12 segundos: respiração e movimento da cabeça, com pés e apoio fixos e retorno à pose original. Eiffel usa o clip Balanco_Mole, com transição de peso para partir da posição neutra e retornar a ela a cada ciclo. Liberdade usa exclusivamente o arquivo `liberdade-inicio-original.glb` aprovado, baseado no STL enviado pelo usuário: a pose inicial mantém tocha erguida e livro junto ao corpo, depois abre os braços, gira e retorna. O runtime usa a duração real de cada clip, sem acrescentar outro giro ao modelo.

Cada reconhecimento reinicia no tempo zero. Perder a imagem interrompe e restaura a apresentação; o botão Pose original restaura também a câmera da prévia.

## Imagens de reconhecimento

Use a página `acervo/alvos.html` para mostrar as imagens em outra tela ou imprimir. As fotos de Eiffel e Liberdade foram enviadas pelo usuário e redimensionadas sem recorte. A autoria/licença dessas fotografias não foi informada; não se presume licença aberta. As quatro pinturas usam exatamente os arquivos da galeria original, em `estudos/assets`.

O arquivo `acervo/assets/acervo.mind`, formato2/MindAR1.2.5, contém oito entradas nesta ordem. As quatro pinturas foram reaproveitadas de `estudos/assets/obras.mind`, reordenando [3,0,2,1]; Babel e Pensador foram reaproveitados do acervo anterior; Eiffel e Liberdade foram compiladas localmente no navegador. As dimensões das oito entradas foram verificadas contra as imagens. `alvos-manifesto.json` registra índices, dimensões e SHA-256 dos arquivos finais. Para recompilar tudo, use `acervo/compilar.html`, baixe o resultado e atualize o manifesto com os novos hashes.

## Fontes e contexto histórico

### Campo de Trigo com Ciprestes

Vincent van Gogh · 1889

Versão do Metropolitan Museum, realizada em 1889. Não confundir com a versão posterior da National Gallery de Londres.

Van Gogh pintou esta paisagem em Saint-Rémy em 1889, quando os ciprestes se tornaram um de seus temas recorrentes. A versão do Metropolitan Museum foi realizada diante da paisagem e apresenta camadas espessas de tinta, ou impasto. O artista retomou depois a composição em outras telas; por isso, identificar a versão faz parte da leitura da obra. Nesta imagem, as árvores escuras oferecem uma direção vertical, enquanto o campo e as nuvens conduzem o olhar pela largura da tela. Observe como as marcas de pincel mudam entre céu, montanhas e vegetação. O movimento sugerido nasce da organização dessas marcas, mesmo quando a pintura permanece imóvel. No aplicativo, o relevo e o vento animado são interpretações visuais dessa energia, não uma reconstrução física da paisagem.

Fontes:

- [The Metropolitan Museum of Art — Wheat Field with Cypresses — ficha da obra](https://www.metmuseum.org/art/collection/search/436535)
- [The Metropolitan Museum of Art — Van Gogh’s Materials and Process](https://www.metmuseum.org/perspectives/van-goghs-materials-and-process)
- [National Gallery, London — A Wheatfield, with Cypresses](https://www.nationalgallery.org.uk/paintings/vincent-van-gogh-a-wheatfield-with-cypresses)

### A Grande Onda de Kanagawa

Katsushika Hokusai · c. 1830–32

Impressão JP2569, da série Trinta e Seis Vistas do Monte Fuji. Existem outras impressões da mesma matriz, inclusive no próprio Met.

Hokusai criou A Grande Onda para a série Trinta e Seis Vistas do Monte Fuji, por volta de 1830–32. Trata-se de uma gravura impressa com matrizes de madeira, não de uma pintura a óleo. O exemplar de referência pertence ao Metropolitan Museum. A perspectiva faz o monte Fuji, tão importante para a série, parecer uma pequena forma triangular sob a curva da onda. A análise científica de impressões da obra mostrou o uso de índigo e azul da Prússia em combinações e camadas de impressão. Observe o ritmo das pontas de espuma, as curvas dos barcos e a distância entre as figuras e a montanha. O contraste entre grandes e pequenas formas permite refletir sobre escala, trabalho humano e força da natureza sem impor uma interpretação única.

Fontes:

- [The Metropolitan Museum of Art — Under the Wave off Kanagawa — JP2569](https://www.metmuseum.org/art/collection/search/39799)
- [The Metropolitan Museum of Art — The Great Wave: Anatomy of an Icon](https://www.metmuseum.org/essays/hokusai-great-wave)

### Íris

Vincent van Gogh · 1890

Natureza-morta com íris em um vaso, de 1890, pertencente ao Met. Não é a composição de íris no jardim de 1889 conservada no Getty.

Em maio de 1890, antes de deixar Saint-Rémy, Van Gogh pintou quatro grandes buquês: dois de íris e dois de rosas. Nesta tela, hoje no Metropolitan Museum, ele organizou as flores e o fundo em relações de cor cuidadosamente pensadas. Alguns pigmentos vermelhos eram sensíveis à luz e perderam intensidade; a aparência atual, portanto, não reproduz integralmente as cores que o artista viu ao terminar. O Met investigou essas mudanças em estudos de conservação e numa exposição dedicada ao conjunto. Ao olhar a pintura, compare a agitação das pétalas e hastes com a estabilidade do vaso. Também é possível perceber contrastes entre áreas densas e espaços vazios. A animação do aplicativo propõe uma brisa discreta, sem substituir a imagem de referência por uma suposta restauração cromática.

Fontes:

- [The Metropolitan Museum of Art — Irises — ficha da obra](https://www.metmuseum.org/art/collection/search/436528)
- [The Metropolitan Museum of Art — Van Gogh: Irises and Roses](https://www.metmuseum.org/exhibitions/listings/2015/van-gogh)

### A Aula de Dança

Edgar Degas · 1874

Versão do Metropolitan Museum, de 1874. Não confundir com a composição semelhante do Musée d’Orsay, trabalhada entre 1873 e 1875–76.

Degas apresenta bailarinas e suas mães enquanto uma aluna é avaliada pelo mestre Jules Perrot. A versão de 1874 do Metropolitan Museum faz parte de uma investigação do artista sobre o balé; uma composição semelhante está no Musée d’Orsay. A sala representada é imaginária e remete à antiga Ópera de Paris, já destruída por um incêndio. Em vez de mostrar apenas um espetáculo, a pintura distribui a atenção entre preparação, disciplina, espera e gestos cotidianos. Observe a inclinação do piso e o percurso das figuras do fundo até o primeiro plano. Algumas se concentram na avaliação, outras parecem ocupadas consigo mesmas. Esses contrastes permitem pensar na diferença entre uma performance vista pelo público e o trabalho necessário para construí-la.

Fontes:

- [The Metropolitan Museum of Art — The Dance Class — ficha e áudio curatorial](https://www.metmuseum.org/art/collection/search/438817)
- [The Fitzwilliam Museum, University of Cambridge — Portrait of the dancer Jules Perrot](https://french-impressionists.fitzmuseum.cam.ac.uk/artists/degas/portrait-of-the-dancer-jules-perrot)

### A Torre de Babel

Pieter Bruegel, o Velho · 1563

Grande versão de Viena, assinada e datada 1563. Não confundir com a versão menor e não datada de Rotterdam.

Na grande versão de Viena, Bruegel transforma a narrativa bíblica da Torre de Babel em um amplo cenário de construção. A história de Gênesis associa a tentativa de alcançar o céu à dispersão dos povos e à confusão das línguas. A pintura permite observar o empreendimento ainda em atividade: a escala da torre contrasta com a pequenez das figuras e da paisagem. O edifício de Viena cresce em torno de uma grande formação rochosa, detalhe que o distingue da outra versão conservada em Rotterdam. À esquerda, um grupo de personagens pode representar Nimrod e seu séquito; essa identificação é uma interpretação, não uma certeza. Olhar para os diferentes níveis da construção convida a pensar no trabalho coletivo necessário para realizar um projeto e nas consequências de uma ambição sem medida. A reprodução 3D do aplicativo explora essa escala monumental, preservando a distinção entre a pintura histórica e uma interpretação arquitetônica livre.

Fontes:

- [Kunsthistorisches Museum — The Tower of Babel — comparação Viena/Rotterdam](https://bruegel.at/en/the-tower-of-babel/)
- [Museum Boijmans Van Beuningen — Bruegel's Tower of Babel](https://www.boijmans.nl/en/collection/in-depth/bruegel-s-tower-of-babel)
- [Kunsthistorisches Museum — Bruegel 2018 — informações e fichas de obras](https://press.khm.at/fileadmin/content/KHM/Presse/2018/Bruegel/PT_Bruegel_E.pdf)

### O Pensador

Auguste Rodin · c.1880 / 1904

A obra tem várias escalas e fundições. A foto mostra o exemplar de Paris; o modelo Rigsters foi escaneado em Copenhague. A ficha monumental S.01295 do Musée Rodin registra concepção em 1903 e fundição em 1904; a ideia original é de c.1880.

Rodin concebeu a figura por volta de 1880 para a parte superior da Porta do Inferno, conjunto inspirado na Divina Comédia de Dante. Inicialmente chamada O Poeta, ela representava Dante refletindo sobre a cena abaixo. Ao ser apresentada isoladamente, em 1888, passou a circular como uma obra autônoma. A figura reúne duas forças: a energia sugerida pelos músculos e a imobilidade de alguém concentrado em pensar. O olhar pode acompanhar essa tensão pelo tronco curvado, pelas mãos e pelo apoio do corpo na rocha. No início do século XX, o tema ganhou escala monumental: a ficha S.01295 do Musée Rodin registra concepção em 1903 e fundição em 1904. Existem diversas fundições, em diferentes tamanhos e museus. Por isso, data de concepção, data da ampliação e data de uma fundição não são equivalentes. No aplicativo, a escultura pode ser observada de vários lados enquanto sua pose permanece preservada, destacando a relação entre volume, equilíbrio e expressão.

Fontes:

- [Musée Rodin — The Thinker](https://www.musee-rodin.fr/en/musee/collections/oeuvres/thinker)
- [Cleveland Museum of Art — The Thinker,1979.138](https://www.clevelandart.org/art/1979.138)
- [National Museum of Western Art, Tokyo — The Thinker,S.1959-0039](https://collection.nmwa.go.jp/S.1959-0039.html)

### Torre Eiffel

Gustave Eiffel e equipe: Maurice Koechlin, Émile Nouguier e Stephen Sauvestre · 1889

Monumento inaugurado em 1889. Os 330 m incluem antenas posteriores. O modelo animado do aplicativo é uma interpretação estilizada, não uma réplica dimensional nem uma simulação de engenharia.

A Torre Eiffel foi construída para a Exposição Universal de Paris de 1889, que marcou o centenário da Revolução Francesa. O projeto reuniu a empresa de Gustave Eiffel, os engenheiros Maurice Koechlin e Émile Nouguier e o arquiteto Stephen Sauvestre. A estrutura de ferro, formada por uma trama de peças e rebites, torna visível a relação entre construção e desenho. Sua altura mudou com a instalação de equipamentos de comunicação: a antena adicionada em 2022 levou o total a 330 metros. Observe como as quatro bases afastadas convergem para o alto e como os vazios participam da forma. No aplicativo, o balanço elástico propõe uma brincadeira visual com essa estrutura. Ele não representa uma medição nem uma simulação do comportamento real do monumento.

Fontes:

- [Société d’Exploitation de la Tour Eiffel — Eiffel Tower history, architecture, design & construction](https://www.toureiffel.paris/en/the-monument/history)
- [Société d’Exploitation de la Tour Eiffel — From 300 to 330 meters: the story of the Tower’s height](https://www.toureiffel.paris/en/news/history-and-culture/300-330-meters-story-towers-height)
- [Société d’Exploitation de la Tour Eiffel — Once upon a time — educational sheet](https://www.toureiffel.paris/themes/custom/tour_eiffel/assets/Fiches/EN/en_02_il_etait_une_fois.pdf)

### Estátua da Liberdade

Frédéric Auguste Bartholdi; estrutura de Eiffel e Companhia; pedestal de Richard Morris Hunt · 1886

Monumento inaugurado em 28 de outubro de 1886, em Liberty Island. A animação de abrir os braços e girar é uma criação para a apresentação do modelo, sem correspondência no monumento real.

Inaugurada em 28 de outubro de 1886, a Estátua da Liberdade foi concebida como um presente de amizade da França aos Estados Unidos. Frédéric Auguste Bartholdi desenhou a figura; Eiffel e Companhia trabalharam em sua estrutura, enquanto Richard Morris Hunt projetou o pedestal. Construída na França, a estátua atravessou o Atlântico desmontada e foi remontada no porto de Nova York. Sua superfície de cobre adquiriu naturalmente a pátina verde. A tocha representa a iluminação, e a tábua registra a data da Declaração de Independência norte-americana. Correntes quebradas aos pés também participam da linguagem simbólica do monumento. Observe como objetos, gesto e escala constroem uma ideia pública de liberdade. A abertura dos braços e o giro no aplicativo são uma animação interpretativa, não movimentos do monumento histórico.

Fontes:

- [National Park Service — Statue of Liberty Facts](https://www.nps.gov/stli/learn/statue-of-liberty-facts.htm)
- [National Park Service — Creating the Statue of Liberty](https://www.nps.gov/stli/learn/historyculture/places_creating_statue.htm)

## Arquivos, cores e proveniência

Babel: 6,19 MB, 306.800 triângulos, simplificado a partir do GLB oficial fornecido pelo usuário (original de aproximadamente256 MB e3,8 milhões de triângulos). O original não foi alterado. O modelo recebeu cores por vértice em pedra, ocre e terracota e solo verde oliva. São cores de apresentação do projeto, sem pretensão de reconstrução histórica. Scripts reproduzíveis: `otimizar-babel.mjs` e `colorir-babel.mjs`; ferramentas glTFTransform4.5.1 e meshoptimizer1.2.0.

O Pensador: modelo Rigsters, CC BY4.0, escaneado em Copenhague; fotografia de referência de Frank Kovalchek em Paris, CC BY2.0. Foto e escaneamento representam fundições diferentes.

Eiffel: modelo procedural estilizado produzido para este projeto, 761.156 bytes e17.940 triângulos, com animação e materiais incluídos. Não representa uma réplica dimensional nem simulação estrutural.

Liberdade: derivado do STL fornecido pelo usuário; 3.838.028 bytes e89.984 triângulos, com esqueleto, correção de forma e clip de16 segundos. A licença do STL de origem não foi informada; não se atribui CC BY4.0 a esse modelo.

As atribuições de imagens, modelos e efeitos continuam discretas em Ficha e fontes e na documentação. A seção de créditos da página principal permanece removida. Os registros de origem estão em `proveniencia-modelos.json`, `proveniencia-oito-obras.json` e `CREDITOS-MODELOS.txt`.

Three0.160.0, MindAR1.2.5 e MeshoptDecoder1.2.0 continuam locais em `acervo/vendor`, com suas licenças.

## Validação e limites

Execute `node --test tests/acervo.test.mjs tests/anchor-placement.test.mjs tests/painting-motion.test.mjs`. Os testes verificam reinício, pausa, fechamento de ciclos, envelope de relevo, envelope da pose neutra, duração dos clips, descarte, catálogo, abas, arquivos locais e correspondência dos alvos. As prévias e os clips foram conferidos no navegador; o teste físico de reconhecimento das oito obras, desempenho e permissões em iPhone/Android ainda depende de aparelho real.

O reconhecimento desta experiência usa MindAR. O experimento acadêmico ORB/MobileNet permanece separado.

## Explorar os monumentos ao redor da imagem

Os modelos permanecem filhos da âncora de imagem MindAR. O visitante pode mover o celular para observar a perspectiva enquanto a referência continuar visível. Perder a referência oculta e restaura a animação; reenquadrá-la reinicia na pose original. Não há retenção de posição no espaço sem rastrear a imagem.

A Eiffel inicia em escala2,5×. O controle Tamanho permite0,5× a4× nos monumentos, sem reiniciar a animação nem alterar a matriz de rastreamento. A base usa um grupo de posicionamento separado da animação. A orientação Em pé/na tela mantém a base junto à borda inferior da referência; Deitada na mesa coloca a base sobre a imagem e aponta o eixo vertical do monumento para fora do plano do papel. Pinturas mantêm o registro e tamanho originais.

Para observar a torre inteira, afaste o celular e mova-o devagar, mantendo a foto no enquadramento. Se usar papel sobre uma mesa, selecione Deitada na mesa. Os ajustes permanecem durante a mesma visita; Recomeçar restaura a pose da animação e preserva tamanho/orientação. Uma nova visita usa os valores padrão. A validação física no celular continua necessária.

Referências de implementação: [âncoras Three.js no MindAR1.2.5](https://github.com/hiukim/mind-ar-js/blob/v1.2.5/src/image-target/three.js), [configuração de rastreamento](https://hiukim.github.io/mind-ar-js-doc/quick-start/tracking-config/). Execute `node --test tests/acervo.test.mjs tests/anchor-placement.test.mjs tests/painting-motion.test.mjs` para validar também posicionamento, escala e orientação.

O botão Recolher reduz o painel a um título discreto durante a exploração; Controles volta a mostrar tamanho, orientação, pausa e reinício. O teste de integração visual usa uma âncora simulada sem solicitar câmera; ele não substitui a validação física do rastreamento em um celular.

## Revisão das pinturas em movimento — 01/12/2026

A seleção ativa usa o perfil expressive-v1 em Campo de Trigo com Ciprestes, Grande Onda e Aula de Dança. Íris permanece no perfil anterior aprovado, sem alteração de máscara ou shader. A fábrica compartilhada aceita o novo perfil como opção; a galeria anterior continua usando os movimentos anteriores.

- Campo: vento mais visível no trigo, céu e copa dos ciprestes, com horizonte estável e ponta do cipreste suavizada na borda da imagem.
- Grande Onda: crista, mar e barco em ritmos distintos; região de referência do monte Fuji estável.
- Aula de Dança: ondulação mais visível dos tutus e pequeno gesto de braço; rosto e pés da figura em primeiro plano permanecem estáveis. Não é uma dança esquelética completa.
- Íris: comparação no mesmo instante resulta em diferença zero em relação à versão aprovada.

Abra `frontend/poc-mindar/acervo/revisao-pinturas.html` por HTTP, ou use Comparar animações das pinturas na Área de testes. A página usa a mesma função createModel da galeria e da experiência com câmera. Selecione a obra, reproduza, pause ou escolha4/8/12 segundos. Verificar as quatro animações renderiza quadros reais WebGL de400×360 pixels na mesma câmera, mede variações de4 a12 segundos (fora da entrada/saída) e compara o início e o fim do ciclo.

Evidência salva: `validacao-pinturas-2026-12-01.json` e `validacao-pinturas-2026-12-01.png`. A alteração média de pixels entre instantes aumentou de30,71% para54,09% em Campo, de24,47% para28,92% na Onda e de2,04% para10,86% em Dança. Íris manteve19,32% nas duas versões. Percentuais usam limiar de12 níveis por canal no retângulo da pintura; são comparação de intensidade, não uma nota de qualidade. As fases4/8/12 segundos também foram inspecionadas visualmente. A pose final foi idêntica à original nas quatro obras. Nas regiões de teste, rosto e pés da bailarina e montanhas de Campo tiveram diferença zero; Fuji variou no máximo1 nível de cor.

Durante a revisão foi detectado o reaproveitamento de módulos antigos pelo cache. Os módulos alterados receberam a versão de carregamento20261201-motion2, e o catálogo é buscado sem cache. O relatório registra a identidade dos programas anterior/atual para evitar comparar duas cópias da versão antiga. Os testes verificam hashes normalizados dos shaders e da fábrica contra a evidência salva: mudanças nesses arquivos exigem nova comparação visual.

Os vinte testes incluem máscaras, regiões estáveis, bordas, Íris preservada, retorno à pose original, evidência WebGL, ancoragem e reconhecimento. As cenas foram verificadas no navegador; captura física da câmera e desempenho em diferentes celulares ainda precisam ser conferidos em aparelhos reais.


## Revisão de reconhecimento em 1 de dezembro de 2026

Relato: Safari no iPhone mostrava “Enquadre uma das imagens” sem reconhecer. A mesma falha física ainda não foi reproduzida em aparelho real; não se afirma uma causa única. Os alvos não foram alterados: o detector e o rastreador reais passaram nas oito imagens locais antes dos ajustes.

A câmera agora usa início explícito do vídeo (muted/playsinline e play), aguarda dados e dimensões válidas e solicita a câmera traseira com resolução limitada a1280pixels e30fps. A sessão começa sem baixar modelos. Depois de reconhecer, carrega somente a obra encontrada e libera o modelo anterior. O primeiro quadro da animação continua na pose original. A confirmação de reconhecimento exige três quadros de rastreamento (warmupTolerance2); a tolerância de perda é8. A busca só é anunciada ativa após um quadro ter sido processado. Vídeo congelado, worker com erro e detector sem novos quadros geram avisos em vez de manter indefinidamente a mensagem de busca.

`acervo/diagnostico-reconhecimento.html` testa o detector/tracker real e a mesma AcervoARSession da galeria. O teste completo substitui somente a fonte da câmera por vídeo de referência gerado localmente. Não acessa câmera nem envia suas imagens. Inclui paisagem640×480 e retrato480×640, reconhecimento das oito imagens e carregamento dos quatro modelos e quatro pinturas. Os relatórios `validacao-detector-2026-12-01.json`, `validacao-sessao-paisagem-2026-12-01.json` e `validacao-sessao-retrato-2026-12-01.json` registram8/8. A rodada em retrato confirma zero modelos antes do vídeo e apenas um modelo residente a cada reconhecimento. Esses testes rodam no navegador do computador, não no Safari do iPhone.

Execute `node --test tests/acervo.test.mjs tests/anchor-placement.test.mjs tests/painting-motion.test.mjs tests/camera-source.test.mjs`:25 testes passaram. Os novos casos verificam início explícito do vídeo, liberação da câmera em erro/cancelamento, identificação de travamento e chegada tardia do modelo a partir da pose original. Próxima validação física: abrir o link atualizado no Safari, usar as imagens completas de `acervo/alvos.html` em outra tela e confirmar reconhecimento e animação no aparelho.


## Babel, Pensador e carregamento da Liberdade — 1 de dezembro de 2026

Após os ajustes de câmera, o usuário confirmou bom funcionamento no Safari do iPhone e informou que somente a Liberdade era reconhecida sem aparecer. Foi corrigida uma corrida no carregamento: perder e reencontrar o mesmo alvo durante um download reiniciava a requisição e invalidava o resultado anterior. `ModelRequest` compartilha a requisição pendente para a mesma obra, descarta resultados de obras substituídas e libera o resultado se a sessão for encerrada. O teste simula 50 reaquisições antes da conclusão e exige um único carregamento seguido de exibição. O modelo original da Liberdade, seus materiais e seu clip de 16 segundos não foram substituídos. A correção ainda precisa ser confirmada no aparelho que apresentou a falha.

Babel ganhou 24 figuras humanas tridimensionais em oito grupos, com cores de roupa e oito caminhantes. As figuras são apoiadas no terreno por raycast e usam duas malhas instanciadas, evitando dezenas de chamadas de desenho adicionais. O ciclo retorna às posições iniciais. Sua altura é aproximadamente 1/20 da altura visual da torre: proporção ilustrativa para leitura de escala, sem atribuir dimensão histórica ao edifício imaginário. A geometria arquitetônica de AlvaroL permanece uma interpretação do tema, não uma reprodução fiel do painel de Bruegel.

O Pensador ganhou respiração e um leve giro/inclinação da cabeça em 12 segundos, sem o giro completo da escultura. A malha do scan é convertida para atributos Float32 antes de aplicar transformações, inclusive quando o arquivo usa atributos quantizados/intercalados. Pés, rocha e regiões inferiores permanecem fixos. Normais acompanham o giro da cabeça. O início, o fim e o comando Pose original restauram os vértices e normais originais. A ficha identifica essa ação como interpretação animada do projeto.

Abra `acervo/revisao-monumentos.html` para observar Babel, Pensador e Liberdade com reprodução e seleção de tempo. O método seek também atualiza os clips nativos quando a apresentação está pausada. O botão Verificar os três modelos e poses usa a mesma fábrica da câmera e da galeria, renderiza imagens reais WebGL de 400×400 e verifica visibilidade, mudança durante a animação e retorno ao primeiro quadro. `validacao-monumentos-2026-12-01.json` registra os três aprovados com diferença máxima RGB zero entre início e fim. `validacao-sessao-monumentos-2026-12-01.json` registra os oito alvos reconhecidos com modelos carregados na sessão de vídeo em retrato, mantendo um modelo residente por vez. Esses ensaios usam vídeo de referência gerado no computador e não substituem a confirmação no iPhone.

Execute `node --test tests/acervo.test.mjs tests/anchor-placement.test.mjs tests/camera-source.test.mjs tests/painting-motion.test.mjs tests/model-request.test.mjs tests/monument-motion.test.mjs`: os 31 testes passaram. A branch de trabalho e de envio continua `feature/acervo-3d`; não há merge em master.


## Audioguia ElevenLabs em português e inglês — 4 de dezembro de 2026

As oito obras têm narrações MP3 locais em português brasileiro e inglês, geradas no ElevenLabs com o texto integral de suas fichas. Vozes: Brian - Natural, Engaging & Expressive (PT-BR) e Jarnathan - Confident and Versatile (inglês), ambas com Eleven Multilingual v2. Os 16 arquivos estão em `frontend/poc-mindar/acervo/audio`; hashes, durações e origem estão no manifesto e no catálogo. A geração consumiu 13.171 créditos. A reprodução usa os arquivos prontos e não consome novos créditos.

O botão Ouvir narração seleciona a obra e o idioma atuais, permite interromper e encerra a reprodução ao trocar a ficha ou idioma. Falhas de rede são informadas sem trocar silenciosamente para outra voz. Os áudios só são requisitados após o toque em ouvir. Todos os MP3s passaram na decodificação completa e os 37 testes passaram. Reprodução PT/EN e parada foram verificadas no navegador do computador; a confirmação física no iPhone permanece pendente. Consulte `docs/acervo/AUDIOS.md` para o inventário, roteiro e procedimento de importação/regeneração.

## Retorno à câmera, estabilidade e referências individuais — 5 de dezembro de 2026

### Leitura durante a visita em RA

“Ler história” abre a ficha sobre a sessão de câmera existente, com o comando “Voltar à câmera”. A ficha nesse contexto apresenta o texto e o audioguia, sem carregar outra cópia 3D. A atualização da animação e a renderização da cena são suspensas durante a leitura; o vídeo e o rastreamento permanecem ativos para o retorno imediato. Os callbacks de reconhecimento não interrompem o áudio da ficha. Fechar pelo botão, Escape ou Voltar do navegador retorna à sessão; abrir uma ficha a partir dos cartões mantém o visualizador 3D da galeria. Verificados no navegador: botão de retorno, Voltar do navegador, câmera ainda ativa e ficha normal com canvas 3D.

### Suavização do posicionamento

O MindAR recebe `filterMinCF: .001` e `filterBeta: 100`, preservando as tolerâncias de reconhecimento já aprovadas (`warmupTolerance: 2`, `missTolerance: 8`, `maxTrack: 1`). Depois do filtro nativo, `AnchorPoseSmoother` filtra a translação, rotação com quaternion e escala do anchor; não altera a animação nem a colocação dos modelos. As distâncias são normalizadas pela largura do marcador. O corte adaptativo de 1,4 a 12 Hz suaviza tremores pequenos e responde mais rapidamente a movimentos deliberados. O estado é reiniciado após perda do alvo, lacuna longa entre quadros ou mudança grande de pose, evitando interpolação a partir de outra referência. Matrizes não finitas ou degeneradas não substituem a última pose válida.

Os testes sintéticos exigem ruído RMS de translação abaixo de 40% da entrada para um alvo parado, sem alterar a escala; movimento deliberado fica a menos de 15 unidades de atraso para um marcador de 500 unidades, com quaternion normalizado. Também verificam reaquisição e matrizes inválidas. Esses resultados não medem a câmera do iPhone: o ganho físico ainda precisa ser conferido no aparelho, inclusive atraso ao mover o celular.

### Referências sem disputa visual

`acervo/alvos.html` apresenta somente uma imagem por vez, inteira e sem recorte, com margem neutra, seletor, Anterior/Próxima, setas do teclado e contador. Não há miniaturas de outras obras. “Tela cheia” usa a API do navegador quando permitida e oferece um modo ampliado na própria página como alternativa. A impressão e o download se referem à obra selecionada. O parâmetro `?obra=iris`, por exemplo, abre uma referência diretamente; cada ficha oferece esse link. Os mesmos arquivos usados na compilação continuam sendo exibidos, sem alteração das imagens ou do arquivo `.mind`.

Verificadas as oito opções, sempre com uma única imagem no DOM, o modo ampliado, navegação por teclado e Escape; referência vertical conferida em 390 × 844. Para apresentação presencial, imprimir uma obra por folha e evitar que outras referências apareçam na câmera.

### Validação

A suíte passou com 47 testes. O diagnóstico da sessão real, alimentada por vídeo de referências em retrato (480 × 640), reconheceu as oito obras e carregou os oito modelos, mantendo um modelo residente por vez. Relatório: `validacao-sessao-2026-12-05.json`. O diagnóstico usa temporizadores para avançar entre referências mesmo quando o navegador limita requestAnimationFrame; o rastreador e a sessão são os mesmos da galeria. Não houve erros de console. O aviso preexistente de outputEncoding do Three.js continua presente. A confirmação física da suavização e do fluxo de retorno no Safari do iPhone permanece pendente.

Branch: `feature/acervo-3d`; a branch original `master` permanece preservada. Cache da aplicação: `20261205-visit1`.
