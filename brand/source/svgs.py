import json
P=json.load(open('paths.json'))
SP='M12 0c.8 6.4 5.6 11.2 12 12-6.4.8-11.2 5.6-12 12-.8-6.4-5.6-11.2-12-12C6.4 11.2 11.2 6.4 12 0z'
W=P['Lumoz']; adv=W['adv']; bb=W['bb']
ss=30/104*1000; sx=adv+22/104*1000-ss; sy=-14/104*1000
pad=40
def wordmark(fill,spark=True):
    x1=bb['x1']-pad; y1=(sy if spark else bb['y1'])-pad
    x2=(sx+ss if spark else bb['x2'])+pad; y2=bb['y2']+pad
    sp=f'<path transform="translate({sx:.1f} {sy:.1f}) scale({ss/24:.4f})" d="{SP}"/>' if spark else ''
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x1:.1f} {y1:.1f} {x2-x1:.1f} {y2-y1:.1f}" width="{x2-x1:.0f}" height="{y2-y1:.0f}"><g fill="{fill}"><path d="{W["d"]}"/>{sp}</g></svg>', (x2-x1, y2-y1)
L=P['L']; lb=L['bb']
def mark(fill, canvas=1000, frac=0.62):
    # flat L centered in square canvas, height = frac*canvas
    h=lb['y2']-lb['y1']; w=lb['x2']-lb['x1']; k=frac*canvas/h
    tx=canvas/2-(lb['x1']+w/2)*k; ty=canvas/2-(lb['y1']+h/2)*k
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {canvas} {canvas}" width="{canvas}" height="{canvas}"><path fill="{fill}" transform="translate({tx:.2f} {ty:.2f}) scale({k:.5f})" d="{L["d"]}"/></svg>'
out='/Users/macbook/Desktop/appdeneme/brand/logo/'
dims={}
for name,fill in [('black','#0B0B0C'),('white','#FFFFFF'),('lime','#D4FF3A')]:
    s,d=wordmark(fill,True); open(out+f'lumoz-wordmark-{name}.svg','w').write(s); dims[f'lumoz-wordmark-{name}']=d
    s,d=wordmark(fill,False); open(out+f'lumoz-wordmark-nospark-{name}.svg','w').write(s); dims[f'lumoz-wordmark-nospark-{name}']=d
    open(out+f'lumoz-mark-L-{name}.svg','w').write(mark(fill))
# monochrome for android (inside 66/108 safe zone): L height ~ 46% of canvas
open('mono_android.svg','w').write(mark('#FFFFFF',1024,0.46))
open('mono_notif.svg','w').write(mark('#FFFFFF',96,0.80))
json.dump(dims,open('dims.json','w')); print(dims)
