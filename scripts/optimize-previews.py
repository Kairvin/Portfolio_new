from PIL import Image
import struct,json,io
from pathlib import Path
p=Path('public/assets/stereo-microscope.glb');b=p.read_bytes();jl=struct.unpack_from('<I',b,12)[0];g=json.loads(b[20:20+jl]);binary=b[28+jl:];image_views={i['bufferView'] for i in g.get('images',[])};out=bytearray()
for i,v in enumerate(g['bufferViews']):
 data=binary[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]
 if i in image_views:
  im=Image.open(io.BytesIO(data));im.thumbnail((1024,1024));f=io.BytesIO();im.save(f,format='JPEG',quality=82);data=f.getvalue()
 while len(out)%4:out.append(0)
 v['byteOffset']=len(out);v['byteLength']=len(data);out.extend(data)
while len(out)%4:out.append(0)
g['buffers'][0]['byteLength']=len(out);j=json.dumps(g,separators=(',',':')).encode();j+=b' '*((-len(j))%4);p.write_bytes(struct.pack('<III',0x46546c67,2,28+len(j)+len(out))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(out),0x004e4942)+out)
print('Lab optimized bytes:',p.stat().st_size)
for name in ['app-1','app-2','app-3','app-4','app-5','bottle','stereo-microscope','meadow','dish','pasta','virat','virat-helmet']:
 p=Path('public/assets')/(name+'.png');im=Image.open(p);im.thumbnail((1000,1400));im.save(p.with_suffix('.webp'),format='WEBP',quality=85)
print('Preview images converted.')
