import os,sys,shutil
base=os.path.abspath(os.path.join(os.path.dirname(__file__),'../..'))
out=sys.argv[1] if len(sys.argv)>1 else '/tmp/lztest/web'; shutil.rmtree(out,ignore_errors=True); os.makedirs(out+'/runpotential')
head='<!DOCTYPE html>\n<html lang="de"><head><meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n<script>window.LZ_APP_VERSION="1.0.0";</script>\n<script src="bridge.js"></script>\n'
open(out+'/index.html','w').write(head+open(base+'/index.html').read()+'\n</html>\n')
shutil.copy(base+'/runpotential/index.html',out+'/runpotential/index.html')
shutil.copy(base+'/android/app/src/web/bridge.js',out+'/bridge.js')
