"""Download the two approved public-domain Met images and prepare local textures.

Requires Pillow. Keeps the whole image, with no crop, retouching or generation.
"""
from pathlib import Path
from urllib.request import urlopen, Request
from PIL import Image
import hashlib, io, json

ROOT=Path(__file__).resolve().parents[2]
ASSETS=ROOT/'frontend/poc-mindar/estudos/assets'
WORKS=[
    ('gulf',11122,'A Corrente do Golfo',
     'O mar e a tempestade se movem ao redor da embarcação. A figura humana e o barco permanecem preservados.',
     'Homer retrata um homem em uma embarcação avariada, cercado por tubarões e ameaçado por uma tromba-d’água. O Met relaciona a corrente oceânica do título às conexões entre Caribe, Estados Unidos e Europa e à história da escravidão e dos impérios.'),
    ('cannon',11113,'Cannon Rock',
     'As ondas avançam e a espuma sobe e recua entre os rochedos. As pedras permanecem firmes enquanto as nuvens se deslocam lentamente.',
     'Homer pintou Cannon Rock em 1895. Nas últimas décadas de sua vida, ele viveu em Prouts Neck, no Maine, onde os rochedos e a arrebentação vistos de seu ateliê se tornaram temas centrais de sua pintura. A obra explora o movimento do oceano e a força da natureza com pinceladas marcantes.')
]

def download(url):
    with urlopen(Request(url,headers={'User-Agent':'AnimaArt3D/1.0'}),timeout=90) as response:
        return response.read()

works=[]
for name,object_id,title,note,context in WORKS:
    endpoint=f'https://collectionapi.metmuseum.org/public/collection/v1/objects/{object_id}'
    record=json.loads(download(endpoint))
    if not record['isPublicDomain']:raise ValueError('This preparation expects a public-domain image.')
    original=download(record['primaryImage'])
    image=Image.open(io.BytesIO(original)).convert('RGB');source_size=list(image.size)
    image.thumbnail((2560,2560),Image.Resampling.LANCZOS)
    output=ASSETS/(name+'.jpg');image.save(output,quality=94,subsampling=0,optimize=True)
    raw=output.read_bytes();aspect=image.height/image.width
    works.append({'id':name,'titles':{'pt-BR':title,'en-US':record['title']},
        'artist':record['artistDisplayName'],'date':record['objectDate'],'note':note,'context':context,
        'image':{'path':'estudos/assets/'+name+'.jpg','aspect':aspect,'width':image.width,'height':image.height,
                 'bytes':len(raw),'sha256':hashlib.sha256(raw).hexdigest(),'sourceSize':source_size,
                 'sourceSha256':hashlib.sha256(original).hexdigest(),'sourceURL':record['primaryImage'],
                 'credit':'The Metropolitan Museum of Art — Public Domain / Open Access'},
        'sources':[record['objectURL'],endpoint],
        'model':{'renderer':'painting','fieldId':name,'motionProfile':'met-v1','fitImage':True,'camera':[0,aspect*.25,1.65]}})
    print(name,image.size,len(raw),flush=True)
manifest={'status':'studio-preview','durationSeconds':16,'artworks':works}
(ROOT/'frontend/poc-mindar/acervo/novas-pinturas.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
