"""Repack pinned browser runtimes and the pretrained model. Only this step needs a network."""
import base64, hashlib, pathlib, re, urllib.request, sys
out = pathlib.Path(__file__).parent
base = 'https://cdn.jsdelivr.net/npm/@tensorflow/'
wasm = base+'tfjs-backend-wasm@4.22.0/dist/'
graph = 'https://storage.googleapis.com/tfjs-models/savedmodel/bodypix/mobilenet/quant1/075/'
def grab(url, sha):
    if len(sys.argv) > 1:
        b = (pathlib.Path(sys.argv[1])/url.rsplit('/',1)[-1]).read_bytes()
    else:
        with urllib.request.urlopen(url, timeout=60) as res: b = res.read()
    if hashlib.sha256(b).hexdigest()!=sha: raise ValueError('Integrity check failed: '+url)
    return b
def script(url, sha):
    return re.sub(r'\n//# sourceMappingURL=.*','',grab(url,sha).decode())
def encoded(url, sha):return base64.b64encode(grab(url,sha)).decode()
tf=script(base+'tfjs@4.22.0/dist/tf.min.js','300dfae273d20b4046f46a06d735688f03675a807561e9bcb5f664eb2f3d2831')
backend=script(wasm+'tf-backend-wasm.min.js','691bbec0ef8b5a7f17f212e9c5d85832030f90d030b46e99acb4dea1fb16f009')
baseline=encoded(wasm+'tfjs-backend-wasm.wasm','70a5d516060464e5269f01c74bac1772d6b8ab6cb612acf16b5cdaf61f78d892')
simd=encoded(wasm+'tfjs-backend-wasm-simd.wasm','77ebb28a6d34f371dbbf2086b7f2de8994acd8ea5a3cf1fa24d2c26c840cac7b')
model=grab(graph+'model-stride16.json','3fe1675b33cc32dd9cb69d9ff3139a0068232e60b1b09328cf18007d2293f65b').decode()
weights=encoded(graph+'group1-shard1of1.bin','01fd14c9f46978c0e7dca221ec7b282ebf28a11aad1822dd512885b0b6bcecc1')
lic=(out/'LICENSE-APACHE-2.0.txt').read_text()
js='''/*!
 * TensorFlow.js 4.22.0 and BodyPix MobileNet 0.75, Apache 2.0
 * Copyright Google LLC. Packaged by Hand Echo with embedded weights,
 * local WebAssembly, UMD adapters and external source-map comments removed.
'''+lic+'''
 */
window.ArmModel=function createArmRuntime(){
  const tf=(function(exports,module){
'''+tf+'''
  return exports;
  })({},{});
  const wasm=(function(exports,module,require){
'''+backend+'''
  return exports;
  })({},{}, id=>id==='@tensorflow/tfjs-core'?tf:{});
  const raw="data:application/octet-stream;base64,'''+baseline+'''";
  const simd="data:application/octet-stream;base64,'''+simd+'''";
  tf.env().set('WASM_HAS_MULTITHREAD_SUPPORT',false);
  wasm.setWasmPaths({'tfjs-backend-wasm.wasm':raw,'tfjs-backend-wasm-simd.wasm':simd,'tfjs-backend-wasm-threaded-simd.wasm':simd});
  const graph='''+model+''';
  const bytes=atob("'''+weights+'''");
  const data=new Uint8Array(bytes.length);
  for(let i=0;i<bytes.length;i++)data[i]=bytes.charCodeAt(i);
  const io=tf.io.fromMemory({modelTopology:graph.modelTopology,weightSpecs:graph.weightsManifest[0].weights,weightData:data.buffer});
  return {tf,io};
};
'''
if '</script' in js.lower(): raise ValueError('Unsafe inline script')
(out.parent/'dist/vendor/bodypix.bundle.js').write_bytes(js.encode())
