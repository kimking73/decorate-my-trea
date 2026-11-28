import sys, numpy as np
from PIL import Image
src=sys.argv[1]; out=sys.argv[2]
im=np.asarray(Image.open(src).convert('RGB')).astype(np.float32)
mn=im.min(axis=2)
a=np.clip((250-mn)/70,0,1)            # 흰 종이 → 투명
a[a<0.04]=0
au=np.maximum(a,1e-3)[...,None]
col=np.clip((im-(1-au)*255)/au,0,255)  # 흰 배경 섞인 색 되돌리기
ys,xs=np.where(a>0.05); y0,y1,x0,x1=ys.min(),ys.max(),xs.min(),xs.max()
col=col[y0:y1+1,x0:x1+1]; a=a[y0:y1+1,x0:x1+1]
R,G,B=col[...,0],col[...,1],col[...,2]
L=0.3*R+0.59*G+0.11*B
trunk=(R>G+8)&(R>B+8)
def hexs(h): return np.array([int(h[i:i+2],16) for i in (1,3,5)],np.float32)
def gmap(L,mask,stops,g=1.0):
    v=L[mask]; lo,hi=np.percentile(v,2),np.percentile(v,98)
    t=np.clip((L-lo)/(hi-lo),0,1)**g
    cs=[hexs(c) for c in stops]; n=len(cs)-1
    k=np.minimum((t*n).astype(int),n-1); f=(t*n-k)[...,None]
    C=np.stack(cs); return C[k]*(1-f)+C[k+1]*f
THEMES={
 'chalkboard':(['#7B8C80','#B0B4A7','#E6DDCF','#F7F3EC','#FAF7F3'],['#6B6047','#8A6A4A','#A78F77'],0.92,0.55),
 'lab':(['#3B3936','#534F4C','#6B6762','#8C8782','#B2AFAB'],['#9E9B96','#D9D5CF','#E1DED9'],1,0.85),
 'postech':(['#85596B','#9E858B','#B9B3AC','#DDD9D4','#E6E2DC'],['#70565E','#7A7570','#99948F'],1,0.6),
 
}
def save(rgb,alpha,name):
    h,w=alpha.shape; s=min(560/w,700/h)
    img=Image.fromarray(np.dstack([np.clip(rgb,0,255),alpha*255]).astype(np.uint8),'RGBA').resize((round(w*s),round(h*s)),Image.LANCZOS)
    canvas=Image.new('RGBA',(600,740),(0,0,0,0)); canvas.paste(img,((600-img.width)//2,740-20-img.height),img)
    canvas.save(f'{out}/tree-{name}.png'); canvas.save(f'{out}/tree-{name}.webp',quality=88)
save(col,a,'classic')
leaf=~trunk
for k,(st,tr,op,g) in THEMES.items():
    rgb=np.where(trunk[...,None],gmap(L,trunk,tr),gmap(L,leaf,st,g))
    save(rgb,a*op,k)
print('ok', x1-x0, y1-y0)
