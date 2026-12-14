import gsap from 'gsap'
import { MorphSVGPlugin } from 'gsap/MorphSVGPlugin'

gsap.registerPlugin(MorphSVGPlugin)
const shapes={
  dot:'M50 0C78 0 100 22 100 50S78 100 50 100S0 78 0 50S22 0 50 0Z',
  line:'M0 0H100V100H0Z',
  1:'M14 23L48 0H66V82H89V100H17V82H42V27L24 38Z',
  2:'M9 30C10 -10 91 -12 91 29C91 50 67 64 43 81H92V100H8V83C32 60 68 42 68 29C68 13 32 14 31 32Z',
  3:'M10 28C12 -11 89 -10 89 25Q89 43 72 48C106 56 97 100 50 100Q10 100 6 70H29C35 88 70 85 70 68Q70 56 40 58V40Q67 41 67 29C67 13 34 14 32 28Z',
  arrow:'M0 88L71 17H12V0H100V88H83V29L12 100Z'
}

function runner(reduced){
  const rat=document.querySelector('.rat')
  const body=rat.querySelector('.body')
  const tail=rat.querySelector('.tail')
  const [front,back]=rat.querySelectorAll('.feet path')
  const facing=rat.querySelector('.runner')
  // Keep the hips attached and plant alternate paws against the progress rail.
  const gait={step:0}
  function pose(){
    const stride=Math.sin(gait.step)*8
    const lift=Math.cos(gait.step)*4
    function pair(path,x,y){
      const a=45+x, b=65+x
      path.setAttribute('d', 'M45 15L'+(a-2)+' 8L'+a+' '+y+'h4 M64 14L'+(b-2)+' 8L'+b+' '+y+'h4')
    }
    pair(front,stride,2+Math.max(0,lift))
    pair(back,-stride,2+Math.max(0,-lift))
    body.setAttribute('transform','translate(0 '+Math.abs(lift*.42)+')')
    tail.setAttribute('transform','rotate('+stride+' 35 19)')
  }
  const stride=gsap.to(gait,{step:Math.PI*2,duration:.34,ease:'none',paused:true,repeat:-1,onUpdate:pose})
  const rest=gsap.delayedCall(.15,()=>stride.pause(0)).pause()
  let previous=scrollY
  return ()=>{
    const delta=scrollY-previous
    previous=scrollY
    const range=document.documentElement.scrollHeight-innerHeight
    const fraction=gsap.utils.clamp(0,1,scrollY/Math.max(1,range))
    rat.style.transform='translateX('+fraction*(document.documentElement.clientWidth-rat.clientWidth)+'px)'
    if(!delta||reduced)return
    facing.setAttribute('transform',delta<0?'translate(88 0) scale(-1 1)':'')
    stride.timeScale(Math.min(2.2,.75+Math.abs(delta)/30)).play()
    rest.restart(true)
  }
}

function training(rows,reduced){
  const stack=document.querySelector('.stack')
  const pages=rows.map(row=>{
    const page=document.createElement(row.href?'img':'div')
    if(row.href){
      page.src=row.href
      page.alt=''
      page.loading='lazy'
    }else{
      page.className='score'
      page.innerHTML='<strong>95<span>%</span></strong>NTI · 120 hours'
    }
    stack.append(page)
    return page
  })
  let current=-1
  return index=>{
    if(current===index)return
    const direction=index>current?1:-1
    current=index
    pages.forEach((page,i)=>{
      const depth=(i-index+pages.length)%pages.length
      page.style.zIndex=pages.length-depth
      gsap.killTweensOf(page)
      if(i===index&&!reduced)gsap.set(page,{yPercent:direction*24,xPercent:8,rotation:direction*13,opacity:.25})
      gsap.to(page,{rotation:-5+depth*3.5,yPercent:-depth*1.8,xPercent:depth*2,opacity:1,
        scale:1-depth*.035,duration:reduced?0:.58,ease:'power3.out'})
    })
  }
}

export function journey(reduced){
  const mark=document.querySelector('.traveller')
  const path=mark.querySelector('path')
  const home=document.querySelector('h1 i')
  const about=document.querySelector('#about h2')
  const contact=document.querySelector('#contact h2 i')
  const numbers=[...document.querySelectorAll('.project-nav a')]
  const rows=[...document.querySelectorAll('.credentials > *')]
  const showPage=training(rows,reduced)
  const run=runner(reduced)
  const stage=document.querySelector('#training .left')
  const work=document.querySelector('#work')
  const end=document.querySelector('#contact')
  const clamp=gsap.utils.clamp
  let override=null, current=null, destination, origin
  let point={x:0,y:0,w:0,h:0}
  const flight={progress:1}
  document.body.classList.add('journey')

  // Measure each destination live so an in-flight jump can follow a scrolling target.
  function center(node,size){
    const r=node.getBoundingClientRect()
    return {x:r.left+r.width/2,y:r.top+r.height/2,w:size||r.width,h:size||r.height}
  }
  function anchor(item){
    if(item.kind==='line'){
      const r=about.getBoundingClientRect()
      return {x:r.left+r.width/2,y:r.bottom+9,w:r.width,h:clamp(4,9,r.width*.037)}
    }
    if(item.kind==='number')return center(item.node,innerWidth<=950?16:19)
    if(item.kind==='arrow'){
      const svg=item.node.querySelector('svg')
      return center(svg,svg.clientWidth)
    }
    if(item.kind==='side'){
      return {x:innerWidth*(item.right ? .974 : .026),y:item.y,w:12,h:12}
    }
    return center(item.node)
  }
  function render(){
    if(!destination)return
    const to=anchor(destination)
    const t=flight.progress
    const lift=Math.sin(t*Math.PI)
    const mix=(a,b)=>a+(b-a)*t
    const isHop=destination.kind==='number'&&origin.kind==='number'
    const isArrow=destination.kind==='arrow'&&origin.kind==='arrow'
    const scale=clamp(0,1,(t-.53)/.47)
    const dimension=(start,finish)=> t<.47 ? start+(14-start)*t/.47 : 14+(finish-14)*scale
    point={
      x:mix(origin.x,to.x)-lift*(isArrow?34:0),
      y:mix(origin.y,to.y)-lift*(isHop?28:isArrow?0:Math.min(64,Math.abs(to.y-origin.y)*.22)),
      w:dimension(origin.w,to.w),h:dimension(origin.h,to.h)
    }
    mark.style.transform='translate3d('+(point.x-point.w/2)+'px,'+(point.y-point.h/2)+'px,0) scale('+point.w/100+','+point.h/100+')'
  }

  function move(item){
    if(current!==item.key)document.body.classList.toggle('number-active',item.kind==='number')
    destination=item
    if(current!==item.key){
      const instant=reduced||!current
      origin={...point,kind:current?.split('-')[0]}
      current=item.key
      mark.dataset.state=current
      const duration=instant?0:item.kind==='number'&&origin.kind==='number' ? .5 : .66
      gsap.killTweensOf([flight,path])
      const target=shapes[item.shape||'dot']
      if(instant){
        flight.progress=1
        path.setAttribute('d',target)
      }else{
        flight.progress=0
        gsap.to(flight,{progress:1,duration,ease:'power2.inOut',onUpdate:render})
        gsap.to(path,{morphSVG:shapes.dot,duration:duration*.32,ease:'power2.out'})
        gsap.to(path,{morphSVG:target,delay:duration*.52,duration:duration*.48,ease:'power2.out'})
      }
    }
    render()
  }

  function update(){
    run()
    const h=innerHeight
    const small=innerWidth<=750
    const limit=small&&h>510?stage.getBoundingClientRect().bottom:80
    const aim=small?Math.max(h*.58,Math.min(h*.72,limit+h*.17)):h*.44
    const boxes=rows.map(row=>row.getBoundingClientRect())
    let active=0
    if(override)active=rows.indexOf(override)
    else boxes.forEach((r,i)=>{if(r.top<=aim)active=i})
    showPage(active)
    const arrow=boxes[active]
    const bottom=scrollY+h>=document.documentElement.scrollHeight-3
    const atContact=bottom||end.getBoundingClientRect().top<h*.58
    const onRow=!atContact && arrow.top+arrow.height/2<h*.92 && arrow.bottom>80
    rows.forEach((row,i)=>row.toggleAttribute('data-active',onRow&&i===active))
    if(atContact)return move({key:'contact',kind:'dot',node:contact})
    if(onRow)return move({key:'arrow-'+active,kind:'arrow',shape:'arrow',node:rows[active]})

    const selected=numbers.find(a=>a.hasAttribute('aria-current'))||numbers[0]
    const number=center(selected)
    const workBox=work.getBoundingClientRect()
    if(number.y<h*.91&&number.y>68&&workBox.bottom>100){
      return move({key:'number-'+selected.textContent,kind:'number',node:selected,shape:selected.textContent})
    }
    if(workBox.top<0){
      return move({key:'side-right',kind:'side',right:true,y:clamp(110,h*.78,h-workBox.bottom)})
    }
    const heading=about.getBoundingClientRect()
    if(heading.bottom<82){
      return move({key:'side-left',kind:'side',y:clamp(112,h*.76,145-heading.bottom)})
    }
    if(heading.bottom<h*.92)return move({key:'line',kind:'line',shape:'line'})
    if(center(home).y<120)return move({key:'side-entry',kind:'side',y:h*.6})
    move({key:'home',kind:'dot',node:home})
  }

  rows.forEach(row=>{
    row.addEventListener('pointermove',e=>{
      if(e.pointerType==='mouse'&&override!==row){override=row;update()}
    })
    row.addEventListener('focus',()=>{override=row;update()})
    row.addEventListener('click',()=>{override=row;update()})
  })
  document.querySelector('.credentials').addEventListener('pointerleave',()=>{override=null;update()})
  window.addEventListener('scroll',()=>{override=null;update()},{passive:true})
  new ResizeObserver(update).observe(document.body)
  new MutationObserver(update).observe(document.querySelector('.project-nav'),{subtree:true,attributes:true,attributeFilter:['aria-current']})
  window.addEventListener('resize',update)
  update()
  if(!reduced){
    gsap.from(mark,{opacity:0,delay:scrollY?0:.7,duration:.35})
    gsap.to({},{duration:1.6,onUpdate:render})
  }
}
