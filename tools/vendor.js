import { build } from 'esbuild'
import { copyFile, mkdir } from 'node:fs/promises'
await mkdir('docs/vendor', { recursive: true })
await build({
  stdin: {
    contents: `export {WebGLRenderer,Scene,PerspectiveCamera,FogExp2,Color,Vector2,Vector3,Plane,Vector4,LineCurve3,CatmullRomCurve3,TubeGeometry,PointLight,SpotLight,Fog,WebGLRenderTarget,ShaderMaterial,RepeatWrapping,LinearFilter,NearestFilter,BackSide,BoxGeometry,SphereGeometry,CylinderGeometry,TorusGeometry,OctahedronGeometry,PlaneGeometry,CircleGeometry,BufferGeometry,BufferAttribute,Float32BufferAttribute,Group,Object3D,Mesh,Points,PointsMaterial,MeshBasicMaterial,MeshLambertMaterial,MeshPhongMaterial,SpriteMaterial,Sprite,CanvasTexture,HemisphereLight,DirectionalLight,DoubleSide,AdditiveBlending,SRGBColorSpace,TextureLoader,InstancedMesh,Quaternion,Matrix4,Euler} from 'three'
  export {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'`,
    resolveDir: process.cwd(),
  },
  bundle: true,
  format: 'esm',
  minify: true,
  legalComments: 'inline',
  outfile: 'docs/vendor/three.js',
  banner: { js: '/*! Three.js, MIT license. See THREE-LICENSE.txt */' },
})
await copyFile('node_modules/three/LICENSE', 'docs/vendor/THREE-LICENSE.txt')
