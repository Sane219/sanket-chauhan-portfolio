# <python with numpy, scipy and Pillow> art/fx/bake.py <out folder>, then save both sheets as webp in public/textures/fx/.
# Six-way lit dust puff: a noise volume is eroded over 16 frames and lit from five sides.
import numpy as np, sys
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter, map_coordinates, zoom
from PIL import Image
OUT=sys.argv[1]
rng=np.random.default_rng(7); N=144; S=256; F=16
G=np.linspace(-1,1,N,dtype=np.float32)
Z,Y,X=np.meshgrid(G,G,G,indexing='ij')
P=np.stack([X,Y,Z],-1)
def worley(freq,seed):
    r=np.random.default_rng(seed); M=96; n=freq**3
    pts=r.random((n,3)); allp=np.concatenate([pts+np.array([i,j,k]) for i in(-1,0,1) for j in(-1,0,1) for k in(-1,0,1)])
    g=(np.arange(M)+.5)/M; q=np.stack(np.meshgrid(g,g,g,indexing='ij'),-1).reshape(-1,3)
    d,_=cKDTree(allp).query(q,workers=-1); d=d*freq
    return np.clip(1-d,0,1).reshape(M,M,M).astype(np.float32)
W=[worley(f,i) for i,f in enumerate((3,6,12,24))]
warp=[gaussian_filter(rng.standard_normal((48,)*3),4,mode='wrap') for _ in range(3)]; warp=[w/w.std() for w in warp]
def tile(v,q): M=v.shape[0]; return map_coordinates(v,[(q[...,2]%1)*M,(q[...,1]%1)*M,(q[...,0]%1)*M],order=1,mode='grid-wrap')
A=np.zeros((4*S,4*S,3),np.uint8); B=A.copy()
for f in range(F):
    t=f/(F-1)
    R=0.47+0.31*(1-(1-t)**2.2)
    q=P/(2.6*(0.6+0.55*t))+0.37
    w=np.stack([tile(x,q*0.7+0.1*t) for x in warp],-1)
    q=q+w*(0.018+0.05*t)
    w1,w2,w3,w4=[tile(v,q) for v in W]
    n=w1*.56+w2*.27+w3*.15*(1+.3*t)+w4*.08
    lump=np.sqrt((P[...,0]*1.0)**2+(P[...,1]*1.12)**2+P[...,2]**2)/R
    d=np.clip((n*1.75+0.32-lump*(0.98)-0.34*t),0,None)
    soft=0.10+0.55*t
    d=np.clip(d/soft,0,1)*np.clip((1-np.abs(P).max(-1))/.08,0,1)
    d=gaussian_filter(d,.5)*(26*(1-t)**1.5+2.6*(1-t)+0.25)
    h=2/N
    def lit(ax,rev):
        v=np.flip(d,ax) if rev else d
        tau=(np.cumsum(v,ax)-v*.5)*h
        if rev: tau=np.flip(tau,ax)
        return .62*np.exp(-tau*1.1)+.26*np.exp(-tau*.3)+.12*np.exp(-tau*.07)
    # view from +z: march z from high to low
    v=np.flip(d,0); tv=(np.cumsum(v,0)-v)*h; a=1-np.exp(-v*h); wt=np.exp(-tv)*a
    al=wt.sum(0)
    out=[]
    for ax,rev in((2,True),(1,True),(2,False),(1,False),(0,False)):  # right, top, left, bottom, back
        L=np.flip(lit(ax,rev),0); c=(wt*L).sum(0)/np.maximum(al,1e-4)
        c=np.where(al>.004,c,np.nan)
        m=np.nan_to_num(c); k=(al>.004).astype(float)
        fill=gaussian_filter(m,6)/np.maximum(gaussian_filter(k,6),1e-4)
        out.append(np.where(k>0,m,np.clip(fill,0,1)))
    out.append(al)
    im=[np.clip(zoom(np.flipud(o),S/N,order=1),0,1) for o in out]
    r,c=divmod(f,4); sl=np.s_[r*S:(r+1)*S,c*S:(c+1)*S]
    A[sl]=(np.stack([im[0],im[1],im[2]],-1)*255+.5).astype(np.uint8)
    B[sl]=(np.stack([im[3],im[5],im[4]],-1)*255+.5).astype(np.uint8)
    print(f,al.max(),al.mean(),flush=True)
Image.fromarray(A).save(f'{OUT}/puff-side.png'); Image.fromarray(B).save(f'{OUT}/puff-body.png')
a=B[...,1:2]/255.; c=(A[...,1:2]*.6+A[...,0:1]*.5)/255.
Image.fromarray(np.uint8(np.clip((c*np.array([1,.86,.7])+.12)*a+(1-a)*np.array([.25,.35,.5]),0,1)**(1/1.6)*255)).save(f'{OUT}/preview.png')
