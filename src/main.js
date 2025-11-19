import './style.css'
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader'
import {DRACOLoader} from 'three/examples/jsm/loaders/DRACOLoader'
import fragmentShader from './shaders/fragment.glsl'
import vertexShader from './shaders/vertex.glsl'
import { FBXLoader, OrbitControls } from 'three/examples/jsm/Addons.js';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js'
import { AmbientLight } from 'three';
import { MeshPhysicalMaterial } from 'three';
import {GUI} from 'lil-gui';
import { AnimationMixer } from 'three';
import { Clock } from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { AfterimagePass } from 'three/examples/jsm/postprocessing/AfterimagePass.js'

console.clear()


const canvas = document.querySelector('canvas')

canvas.width = innerWidth;
canvas.height = innerHeight;

const scene = new THREE.Scene()

const renderer = new THREE.WebGLRenderer({canvas,antialias:true})
// Renderer settings for bloom + HDR
renderer.setClearColor(0x11151c);
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = 1
renderer.outputColorSpace = THREE.SRGBColorSpace
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))


const camera = new THREE.PerspectiveCamera(75,innerWidth/innerHeight,1,1000)
camera.position.z = 5


const lil = new GUI()



const Controls = new OrbitControls(camera,canvas)
const Manager = new THREE.LoadingManager();
const FBX = new FBXLoader(Manager)
const RGBE = new RGBELoader(Manager)

// TRY OTHER HDRs
//.load( 'https://miroleon.github.io/daily-assets/GRADIENT_01_01_comp.hdr', function () {
//.load( 'https://miroleon.github.io/daily-assets/gradient_13.hdr', function () {
//.load( 'https://miroleon.github.io/daily-assets/gradient_4_comp.hdr', function () {
//.load( 'https://miroleon.github.io/daily-assets/gradient_5_comp.hdr', function () {
  
let HDRI;
// HDRI = await RGBE
// .loadAsync('/gradient1.hdr',texture => {
// })
HDRI = await RGBE
.loadAsync('https://miroleon.github.io/daily-assets/GRADIENT_01_01_comp.hdr',texture => {
})
// HDRI = await RGBE
// .loadAsync('https://miroleon.github.io/daily-assets/gradient_4_comp.hdr',texture => {
// })
// HDRI = await RGBE
// .loadAsync('https://miroleon.github.io/daily-assets/gradient_5_comp.hdr',texture => {
// })
HDRI.mapping = THREE.EquirectangularReflectionMapping
scene.environment = HDRI;



const material = new MeshPhysicalMaterial({
  color:0xffffff,
  metalness:0,
  roughness:.3,
  envMap:HDRI,
  envMapIntensity:.5
})
const materialeye = new MeshPhysicalMaterial({
  envMap:HDRI,
  envMapIntensity:0,
  emissive:0x11151c
})

lil.add(material,'metalness').min(0).max(1)
lil.add(material,'roughness').min(0).max(1)
lil.add(material,'envMapIntensity').min(0).max(5)


let human,eyes;

human = await FBX.loadAsync('/model.fbx',model => {
})
eyes = await FBX.loadAsync('/eyes.fbx',model => {
})
human.traverse(node => {
  if(node.isMesh) {
    node.material = material
  }
})
human.scale.setScalar(.005)
human.position.set(0,-2,0)
eyes.traverse(node => {
  if(node.isMesh) {
    node.material = materialeye
  }
})
eyes.scale.setScalar(.005)
eyes.position.set(0,-2,0)

scene.add(human,eyes)
// Animations

const HumanMixer = new AnimationMixer(human)
const WalkAction = HumanMixer.clipAction(human.animations[0])
WalkAction.play()
const EyesMixer = new AnimationMixer(eyes)
const EyesAction = EyesMixer.clipAction(eyes.animations[0])
EyesAction.play()



// Fog 

scene.fog = new THREE.FogExp2(0x11151c, 0.03);



// Postprocessing

const Render = new RenderPass(scene,camera)
const composer = new EffectComposer(renderer)
const bloom = new UnrealBloomPass(
  new THREE.Vector2(canvas.width,canvas.height),
  0.5,.65,.1
)
const AfterPass = new AfterimagePass(.86)
composer.addPass(Render)
composer.addPass(bloom)
composer.addPass(AfterPass)

lil.add(bloom,'strength').min(0).max(2).onChange(v => bloom.strength = v)
lil.add(bloom,'radius').min(0).max(2).onChange(v => bloom.radius = v)
lil.add(bloom,'threshold').min(0).max(1).onChange(v => bloom.threshold = v)

lil.destroy()


function AnimateCamera(time = 0) {
  const theta = time * .3;
  const x = Math.cos(theta) * 5
  const z = Math.sin(theta) * 5

  camera.position.set(x,0,z)
  camera.lookAt(0,0,0)
}


const clock = new Clock()
let Elapsed = clock.getElapsedTime()

function Animate(){
  const NewElapsed = clock.getElapsedTime()
  const DT = NewElapsed - Elapsed
  Elapsed = NewElapsed

  // renderer.render(scene,camera)
  
  HumanMixer.update(DT/2)
  EyesMixer.update(DT/2)
  
  AnimateCamera(NewElapsed)
  
  Controls.update()
  composer.render()
  requestAnimationFrame(Animate)
}

requestAnimationFrame(Animate)


function resize(){
  camera.aspect = innerWidth/innerHeight
  camera.updateProjectionMatrix()
  canvas.width = innerWidth;
  canvas.height = innerHeight;
  renderer.setSize(innerWidth,innerHeight)
}
resize()
window.addEventListener('resize',resize)
