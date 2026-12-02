#!/bin/bash
# usage: render.sh name  (out_name.html must exist) -> name.png (2048, with alpha)
cd "$(dirname "$0")"
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --use-angle=swiftshader --enable-unsafe-swiftshader --window-size=400,300 --virtual-time-budget=120000 --dump-dom out_$1.html 2>/dev/null > dom_$1.txt
python3 -c "
import re,base64,sys
t=open('dom_$1.txt').read(); m=re.search(r'data:image/png;base64,([A-Za-z0-9+/=]+)',t)
open('$1.png','wb').write(base64.b64decode(m.group(1))) if m else sys.exit('NO PNG $1')"
