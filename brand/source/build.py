import json,base64,sys
tpl=open(sys.argv[1] if len(sys.argv)>1 else 'tpl.html').read()
font=base64.b64encode(open('font/DynaPuff-Bold.ttf','rb').read()).decode()
variants=json.load(open('variants.json'))
for name,p in variants.items():
    open(f'out_{name}.html','w').write(tpl.replace('__FONT__',font).replace('__PARAMS__',json.dumps(p)))
print(' '.join(variants))
