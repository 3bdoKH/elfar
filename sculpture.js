import { WebGLRenderer, Scene, OrthographicCamera, InstancedMesh, ShaderMaterial, Object3D, Color } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import gsap from 'gsap'
import { flight } from './flight'

export function sculpture(canvas, reduced) {
  const renderer = new WebGLRenderer({canvas, antialias:true, alpha:true})
  const scene = new Scene()
  const camera = new OrthographicCamera(-3,3,3,-3,.1,30)
  camera.position.z = 10
  const material = new ShaderMaterial({
    vertexShader: `
      varying vec3 n, p, tint;
      void main(){
        mat4 model = modelViewMatrix * instanceMatrix;
        n = mat3(model)*normal;
        p = position;
        tint = instanceColor;
        gl_Position = projectionMatrix * model * vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 n, p, tint;
      float strip(float x,float width){return exp(-x*x/width);}
      void main(){
        vec3 N = normalize(n);
        vec3 R = reflect(vec3(0.,0.,-1.),N);
        float edge = smoothstep(.86,1.,max(abs(p.x)/1.04,abs(p.y)/.63));
        float key = max(0.,dot(N,normalize(vec3(-.5,.9,.35))));
        float soft = strip(R.y-.65,.12)*.25+strip(R.x+.55,.032)*.16;
        float light = .043 + key*.23 + soft + .38*strip(R.y-.88,.008) + .19*strip(R.x-.78,.014);
        float ao = mix(.26,1.,max(edge,smoothstep(.91,1.,abs(p.z)/.036)*.19));
        vec3 c = vec3(light*ao);
        if(tint.r>.5) c = vec3(1.,.31,.0)*(.57+.43*ao+.29*key)+soft*ao*.4;
        gl_FragColor = vec4(c,1.);
      }`
  })
  const count = 112
  const mesh = new InstancedMesh(new RoundedBoxGeometry(2.08,1.26,.072,1,.035),material,count)
  const leaf = new Object3D()
  const orientation = new Object3D()
  const transition = reduced ? null : flight(count)
  const hit = canvas.parentElement
  if(transition){
    hit.classList.add('flight')
    for(const attr of ['role','aria-label','tabindex']){
      hit.setAttribute(attr,canvas.getAttribute(attr))
      canvas.removeAttribute(attr)
    }
    canvas.setAttribute('aria-hidden','true')
  }
  const pose = {turn:0, tilt:0, wave:0, coil:0, scroll:0, assembly:reduced?1:0, drift:0, x:0, y:0}
  const black=new Color(0), orange=new Color(0xff4f00)
  function shape(){
    const tilt = -.65+pose.tilt+pose.y
    const turn = .28+pose.turn+pose.scroll*1.45+pose.x
    orientation.rotation.set(tilt,turn,-.35+pose.scroll*.85,'YXZ')
    if(transition)transition.measure(camera,pose.scroll)
    else mesh.quaternion.copy(orientation.quaternion)
    for(let i=0;i<count;i++){
      const a=i/count*Math.PI*2
      const {wave,coil}=pose
      const base=1-wave-coil
      const radius=1.76*base+wave*(1.53+.34*Math.cos(3*a))+coil*1.43
      const depth=.43*base*Math.sin(2*a+.4)+wave*.85*Math.sin(3*a)+coil*.78*Math.sin(a*2)
      leaf.position.set(radius*Math.cos(a),radius*Math.sin(a),depth)
      leaf.scale.set(1-.23*wave+.14*coil,1-.28*coil,1)
      leaf.rotation.set(0,0,a,'ZXY')
      leaf.rotateX(Math.PI/2)
      leaf.rotateZ(1.5*a*base+wave*Math.sin(3*a)+coil*(a*3+.7))
      if(pose.assembly<1){
        // Stagger the blades along the ring, folding them out of a single spindle.
        const t=Math.min(1,Math.max(0,pose.assembly*1.7-i/count*.7))
        const rest=(1-t)**3
        leaf.position.multiplyScalar(1-rest)
        leaf.position.y+=rest*(i/count-.5)*4
        leaf.rotateY(rest*2.7)
        leaf.scale.multiplyScalar(1-rest)
      }
      transition?.place(leaf,i,orientation.quaternion)
      leaf.updateMatrix()
      mesh.setMatrixAt(i,leaf.matrix)
      mesh.setColorAt(i,i===94?orange:black)
    }
    mesh.instanceMatrix.needsUpdate=true
    mesh.instanceColor.needsUpdate=true
  }
  mesh.frustumCulled=false
  scene.add(mesh)
  let visible=true
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting
    if(visible)draw()
  }).observe(hit)
  const gl=renderer.getContext()
  const info=gl.getExtension('WEBGL_debug_renderer_info')
  const software=info&&/swiftshader|llvmpipe|software/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
  let pending=false, settle, fullRatio
  function draw(){
    if(transition){
      canvas.hidden=pose.scroll>=1
      if(canvas.hidden)transition.finish()
    }
    if(pending||(!visible&&!transition)||pose.scroll>=1)return
    pending=true
    requestAnimationFrame(render)
  }
  function render(){
    pending=false
    if(pose.scroll>=1)return
    shape()
    if(software && fullRatio){
      if(renderer.getPixelRatio()!==.56)renderer.setPixelRatio(.56)
      clearTimeout(settle)
      settle=setTimeout(()=>{
        if(!visible||pose.scroll>=1)return
        renderer.setPixelRatio(fullRatio)
        renderer.render(scene,camera)
      },160)
    }
    renderer.render(scene,camera)
  }
  const resize = new ResizeObserver(()=>{
    const size = transition ? innerWidth : hit.clientWidth
    fullRatio=Math.min(Math.max(1,devicePixelRatio),2,transition?1900/size:1050/size)
    renderer.setPixelRatio(fullRatio)
    renderer.setSize(size,transition?innerHeight:size,false)
    draw()
  })
  resize.observe(hit)
  resize.observe(document.documentElement)
  const rotate = gsap.quickTo(pose,'turn',{duration:reduced?0:.65,ease:'power3.out',onUpdate:draw})
  const tilt = gsap.quickTo(pose,'tilt',{duration:reduced?0:.65,ease:'power3.out',onUpdate:draw})
  let start
  hit.onpointerdown=e=>{
    intro?.kill()
    hit.setPointerCapture(e.pointerId)
    start={x:e.clientX,y:e.clientY,turn:pose.turn,tilt:pose.tilt}
  }
  hit.onpointermove=e=>{
    if(start){
      rotate(start.turn+(e.clientX-start.x)*.011)
      tilt(start.tilt+(e.clientY-start.y)*.007)
    }
  }
  hit.onlostpointercapture=()=>start=null
  hit.onkeydown=e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault()
      rotate(pose.turn+(e.key==='ArrowLeft'?-.5:.5))
    }
  }
  const intro = reduced ? null : gsap.from(pose,{turn:-1.45,duration:1.85,ease:'power3.out',onUpdate:draw})
  if(!reduced){
    gsap.to(pose,{assembly:1,duration:1.65,ease:'none',onUpdate:draw})
    const followX=gsap.quickTo(pose,'x',{duration:.95,onUpdate:draw})
    const followY=gsap.quickTo(pose,'y',{duration:.95,onUpdate:draw})
    document.querySelector('#home').addEventListener('pointermove',e=>{
      if(start || e.pointerType!=='mouse')return
      followX((e.clientX/innerWidth-.5)*.5)
      followY((e.clientY/innerHeight-.5)*.35)
    })
  }
  let index=0
  document.querySelectorAll('.controls button').forEach((button,i)=>{
    button.onclick=()=>{
      index=(index+(i?1:2))%3
      document.querySelector('.count strong').textContent='0'+(index+1)
      gsap.to(pose,{
        wave:index===1?1:0, coil:index===2?1:0,
        duration:reduced?0:1.05,overwrite:'auto',ease:'power3.inOut',
        onUpdate:draw
      })
    }
  })
  return {pose,draw}
}
