"""Surfaces of the deep structures the Study view draws, from the Harvard-Oxford probability atlas (FSL).
Usage: python3 deep_structures.py atlas.nii.gz labels.csv out.json   (needs numpy, scipy, scikit-image)"""
import sys,gzip,json,csv,base64,struct,numpy as np
from scipy.ndimage import gaussian_filter
from skimage.measure import marching_cubes
raw=gzip.open(sys.argv[1]).read(); d=struct.unpack('<8h',raw[40:56])[1:5]; off=int(struct.unpack('<f',raw[108:112])[0])
A=np.array(struct.unpack('<12f',raw[280:328])).reshape(3,4)
V=np.frombuffer(raw,np.uint8,offset=off).reshape(d[3],d[2],d[1],d[0])
names={r[1]:int(r[0]) for r in list(csv.reader(open(sys.argv[2])))[1:]}
want={'thalamus':'Thalamus','caudate':'Caudate','putamen':'Putamen','pallidum':'Pallidum','hippocampus':'Hippocampus','amygdala':'Amygdala','accumbens':'Accumbens'}
def mesh(k,step):
    p=V[k].transpose(2,1,0).astype(np.float32)/100            # x,y,z voxels of 1 mm
    p=gaussian_filter(p,0.8)
    v,f,_,_=marching_cubes(p,0.5,step_size=step,allow_degenerate=False)
    # the largest piece only
    par=np.arange(len(v))
    def find(a):
        while par[a]!=a: par[a]=par[par[a]]; a=par[a]
        return a
    for a,b,c in f:
        ra,rb,rc=find(a),find(b),find(c); par[rb]=ra; par[find(rc)]=find(ra)
    root=np.array([find(i) for i in range(len(v))]); big=np.bincount(root).argmax(); keep=root==big
    m=-np.ones(len(v),int); m[keep]=np.arange(keep.sum()); v=v[keep]; f=m[f[keep[f[:,0]]]]
    # light smoothing, volume kept close by a small push back (Taubin)
    nb=[set() for _ in v]
    for a,b,c in f: nb[a]|={b,c}; nb[b]|={a,c}; nb[c]|={a,b}
    nb=[list(s) for s in nb]
    for _ in range(6):
        for l in (.5,-.53): v=v+l*(np.array([v[s].mean(0) for s in nb])-v)
    w=v@A[:,:3].T+A[:,3]
    if np.linalg.det(A[:,:3])<0: f=f[:,::-1]
    # outward faces
    vol=np.einsum('ij,ij->i',w[f[:,0]],np.cross(w[f[:,1]],w[f[:,2]])).sum()/6
    if vol<0: f=f[:,::-1]; vol=-vol
    return w,f,vol
b=lambda a:base64.b64encode(a.tobytes()).decode()
out={}
for k,n in {**{f'{i}.{s}':f'{"Left" if s=="L" else "Right"}_{n}' for i,n in want.items() for s in 'LR'},'brainstem':'Brain-Stem'}.items():
    w,f,vol=mesh(names[n],3 if k=='brainstem' else 2)
    out[k]={'v':b(np.round(w*10).astype('<i2')),'f':b(f.astype('<u2'))}
    print(k,len(w),len(f),'center',np.round(w.mean(0),1),'cm3',round(vol/1000,2))
json.dump({'about':'Deep structures as surfaces, MNI152 space. v: x, y, z in tenths of a millimeter (int16); f: triangles (uint16). Harvard-Oxford probability atlas (FSL), 50% level, lightly smoothed. Made by scripts/deep_structures.py.','shapes':out},open(sys.argv[3],'w'),separators=(',',':'))
