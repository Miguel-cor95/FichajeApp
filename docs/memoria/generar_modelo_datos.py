# Genera img/modelo_datos.svg con posiciones fijas. Uso: python3 docs/memoria/generar_modelo_datos.py docs/memoria/img/modelo_datos.svg
import math, sys
W,H=960,720
HDR,ROW=33,25
E={'EMPRESA':(380,20,200,['PK id']),
 'EMPLEADO':(60,150,220,['PK id','FK empresa_id']),
 'ADMINISTRADOR':(680,150,220,['PK id','FK empresa_id']),
 'CODIGO_VINCULACION':(370,270,220,['PK id','FK empleado_id','FK generado_por']),
 'VINCULACION':(20,340,190,['PK id','FK empleado_id']),
 'ACCION_ADMIN':(750,340,190,['PK id','FK administrador_id']),
 'FICHAJE':(230,480,200,['PK id','FK empleado_id']),
 'CORRECCION':(580,480,220,['PK id','FK fichaje_id','FK administrador_id']),
 'AVISO_TRAMO':(230,640,200,['PK, FK fichaje_id'])}
# (p1 lado "1", p2 lado "muchos", verbo, cardinalidad, lado de las cifras ±1, posición de la etiqueta (x,y,anclaje))
R=[((380,55),(200,150),'tiene','N',1,(292,92,'end')),
 ((580,55),(760,150),'tiene','N',-1,(668,92,'start')),
 ((110,239),(110,340),'se vincula con','N',-1,(122,290,'start')),
 ((280,200),(420,270),'recibe','N',-1,(352,222,'start')),
 ((680,200),(540,270),'genera','N',1,(608,222,'end')),
 ((220,239),(300,480),'registra','N',1,(288,400,'start')),
 ((850,239),(850,340),'realiza','N',1,(862,290,'start')),
 ((740,239),(700,480),'hace','N',-1,(698,400,'end')),
 ((430,515),(580,515),'se corrige con','N',-1,(505,505,'middle')),
 ((330,569),(330,640),'avisa de','0..1',-1,(344,610,'start'))]
o=[f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" font-family="Arial, Helvetica, sans-serif">',
 '<!-- Modelo de datos de FichajeApp: tablas, claves y relaciones. Columnas completas en specs/001-fichaje-mvp/plan.md, apartado 3. -->',
 f'<rect width="{W}" height="{H}" fill="#ffffff"/>']
lab=[]
for p1,p2,v,c,side,(lx,ly,anc) in R:
    o.append(f'<line x1="{p1[0]}" y1="{p1[1]}" x2="{p2[0]}" y2="{p2[1]}" stroke="#555" stroke-width="1.5"/>')
    L=math.dist(p1,p2); ux,uy=(p2[0]-p1[0])/L,(p2[1]-p1[1])/L; nx,ny=-uy*side,ux*side
    for (px,py),s,sg in ((p1,'1',1),(p2,c,-1)):
        qx,qy=px+sg*ux*16+nx*14,py+sg*uy*16+ny*14
        lab.append(f'<text x="{qx:.1f}" y="{qy+5:.1f}" font-size="16" font-weight="bold" text-anchor="middle" fill="#8a3b12">{s}</text>')
    lab.append(f'<text x="{lx}" y="{ly}" font-size="15" font-style="italic" text-anchor="{anc}" fill="#444">{v}</text>')
for n,(x,y,w,r) in E.items():
    h=HDR+ROW*len(r)+6
    o.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="4" fill="#ffffff" stroke="#7a8ca5" stroke-width="1.3"/>')
    o.append(f'<rect x="{x+0.7}" y="{y+0.7}" width="{w-1.4}" height="{HDR-1.4}" rx="4" fill="#e8eef6"/><path d="M{x},{y+HDR} h{w}" stroke="#7a8ca5"/>')
    o.append(f'<text x="{x+w/2}" y="{y+22}" font-size="17" font-weight="bold" text-anchor="middle" fill="#1f2d40">{n}</text>')
    for i,f in enumerate(r):
        k,col=f.rsplit(' ',1); yy=y+HDR+19+i*ROW
        o.append(f'<text x="{x+10}" y="{yy}" font-size="14" font-weight="bold" fill="#8a3b12">{k}</text><text x="{x+(78 if "," in k else 44)}" y="{yy}" font-size="16" fill="#222">{col}</text>')
o+=lab
o.append(f'<text x="{W-12}" y="{H-12}" font-size="14" text-anchor="end" fill="#666">1 / N / 0..1: cardinalidad · PK: clave primaria · FK: clave ajena</text></svg>')
open(sys.argv[1],'w').write('\n'.join(o)+'\n')
