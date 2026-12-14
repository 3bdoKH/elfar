import gsap from 'gsap'
import {ScrollTrigger} from 'gsap/ScrollTrigger'

// All three drawings use the same 64 closed paths, so each contour can
// travel to its new position even if the visitor reverses mid-transition.
function contour(type,t,a){
  const x=Math.cos(a), z=Math.sin(a)
  if(type===2){
    const pageX=Math.sign(x)*Math.abs(x)**.42
    const pageZ=Math.sign(z)*Math.abs(z)**.34
    const arch=Math.sin(Math.abs(pageX)*2.65)
    return [pageX*1.41, .62*(1-t)-.52*arch+.26*pageZ-.13, pageZ*.86]
  }
  let radius, y
  if(type===0){
    y=1.04-2.08*t
    if(t<.11)radius=1.35+.13*Math.sin(t/.11*Math.PI)
    else if(t<.85)radius=1.24*Math.sqrt(1-((t-.11)/.74)**2)
    else radius=.18*Math.sqrt(Math.max(0,1-((t-.925)/.075)**2))
    y-=.19
  }else{
    y=1.26-2.52*t
    radius=t<.075||t>.925 ? 1.03 : .085+.9*Math.sin(Math.abs(t-.5)*3.42)**1.7
  }
  return [x*radius,y,z*radius]
}

export function projects(reduced){
  const canvas=document.querySelector('.drawing')
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  const links=[...document.querySelectorAll('.project-nav a')]
  const articles=[...document.querySelectorAll('.projects article')]
  const forms=articles.map((_,k)=>Array.from({length:64},(_,i)=>
    Array.from({length:49},(_,j)=>contour(k,i/63,j*Math.PI/24))))
  const weights=[1,0,0]
  const state={angle:0,phase:0}
  let queued=false
  function paint(){
    if(queued)return
    queued=true
    requestAnimationFrame(render)
  }
  function render(){
    queued=false
    const scale=canvas.width/3.65
    ctx.setTransform(scale,0,0,scale,canvas.width/2,canvas.height/2)
    ctx.clearRect(-2,-2,4,4)
    ctx.rotate(-.21+state.angle+.12*Math.sin(state.phase))
    ctx.lineWidth=1.05*3.65/canvas.clientWidth
    const pitch=.29+.08*Math.cos(state.phase)
    for(let i=0;i<64;i++){
      if(i%2 && i<63 && weights[2]>.95)continue
      const row=forms[0][i]
      ctx.beginPath()
      for(let j=0;j<row.length;j++){
        const a=row[j], b=forms[1][i][j], c=forms[2][i][j]
        const [w,v,u]=weights
        const x=a[0]*w+b[0]*v+c[0]*u
        const y=a[1]*w+b[1]*v+c[1]*u
        const z=a[2]*w+b[2]*v+c[2]*u
        ctx.lineTo(x+z*u*.38,y+pitch*z)
      }
      ctx.closePath()
      ctx.fillStyle='#101010'
      ctx.fill()
      ctx.strokeStyle=Math.abs(i-31-23*Math.sin(state.phase))<1.8?'#ff4f00':'#fafafa'
      ctx.stroke()
    }
  }
  new ResizeObserver(()=>{
    canvas.width=canvas.height=Math.round(canvas.clientWidth*Math.min(devicePixelRatio,2))
    paint()
  }).observe(canvas)
  let active=-1
  function select(index){
    if(active===index)return
    active=index
    links.forEach((link,i)=>{
      if(i===index)link.setAttribute('aria-current','true')
      else link.removeAttribute('aria-current')
    })
    gsap.to(weights,{0:+(index===0),1:+(index===1),2:+(index===2),duration:reduced?0:.88,ease:'power3.inOut',overwrite:true,onUpdate:paint})
  }
  function update(){
    const center=innerHeight*(innerWidth<=750 ? .69 : .5)
    const distances=articles.map(el=>{
      const rect=el.getBoundingClientRect()
      return Math.abs(rect.top+rect.height/2-center)
    })
    select(distances.indexOf(Math.min(...distances)))
  }
  ScrollTrigger.create({trigger:'#work',start:'top bottom',end:'bottom top',onUpdate:update,onRefresh:update})
  if(reduced)return
  const loop=gsap.to(state,{phase:Math.PI*2,duration:9,repeat:-1,ease:'none',paused:true,onUpdate:paint})
  new IntersectionObserver(([entry])=>loop.paused(!entry.isIntersecting)).observe(canvas)
  const lean=gsap.quickTo(state,'angle',{duration:.8,onUpdate:paint})
  canvas.addEventListener('pointermove',e=>lean((e.offsetX/canvas.clientWidth-.5)*.65))
  canvas.addEventListener('pointerleave',()=>lean(0))
  articles.forEach(article=>{
    gsap.from(article.firstElementChild,{y:60,opacity:0,ease:'none',scrollTrigger:{
      trigger:article.firstElementChild,start:'top 100%',end:'top 76%',scrub:.24
    }})
  })
}
