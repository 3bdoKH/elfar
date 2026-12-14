import gsap from 'gsap'
import {ScrollTrigger} from 'gsap/ScrollTrigger'
import {SplitText} from 'gsap/SplitText'
import AOS from 'aos'
import 'aos/dist/aos.css'

gsap.registerPlugin(SplitText,ScrollTrigger)

export function motion(reduced){
  const header=document.querySelector('header')
  const links=[...document.querySelectorAll('nav a')]
  const sections=links.map(a=>document.querySelector(a.hash))
  function track(){
    const bottom=window.scrollY+innerHeight>=document.documentElement.scrollHeight-2
    const index=bottom?links.length-1:sections.findLastIndex(s=>s.getBoundingClientRect().top<innerHeight*.35)
    links.forEach((link,i)=>{
      if(i===index)link.setAttribute('aria-current','location')
      else link.removeAttribute('aria-current')
    })
    header.classList.toggle('compact',scrollY>50)
  }
  ScrollTrigger.create({start:0,end:'max',onUpdate:track,onRefresh:track})
  gsap.fromTo('.progress',{scaleX:0},{scaleX:1,ease:'none',scrollTrigger:{start:0,end:'max',scrub:true}})
  if(reduced)return

  const title=SplitText.create('h1 b',{type:'chars',ignore:'i'}).chars
  gsap.timeline({defaults:{ease:'power4.out'}})
    .from(title,{yPercent:118,rotate:8,duration:.93,stagger:.033},0)
    .from('header',{yPercent:-100,duration:.8},.05)
    .from('.role,.intro p,.cta,.bar',{y:22,opacity:0,stagger:.1,duration:.8},.36)
  gsap.to('.intro',{yPercent:-20,opacity:0,ease:'none',scrollTrigger:{
    trigger:'#home',start:'top top',end:'75% top',scrub:true
  }})
  const words=SplitText.create('.lead',{type:'words'}).words
  gsap.from(words,{color:'#bcbcbc',stagger:.08,ease:'none',scrollTrigger:{
    trigger:'.lead',start:'top 90%',end:'bottom 54%',scrub:.2
  }})
  gsap.fromTo('.portrait img',{scale:1.35,yPercent:-6},{scale:1.12,yPercent:4,ease:'none',scrollTrigger:{trigger:'.portrait',start:'top bottom',end:'bottom top',scrub:true}})
  document.querySelectorAll('.chapter h2,#contact h2').forEach(h=>{
    const split=SplitText.create(h,{type:'chars',mask:'chars',ignore:'i'})
    gsap.from(split.chars,{yPercent:115,duration:.85,stagger:.038,ease:'power4.out',scrollTrigger:{trigger:h,start:'top 93%'}})
  })
  gsap.from('.out',{rotate:90,scale:.25,ease:'power3.out',duration:1.1,scrollTrigger:{trigger:'#contact',start:'top 80%'}})
  document.querySelectorAll('.copy>p+ p,dt,dd,.left p,#contact .external').forEach(node=>{
    node.dataset.aos='fade-up'
  })
  AOS.init({duration:750,easing:'ease-out-quart',offset:25,once:true,disableMutationObserver:true})
  if(matchMedia('(hover:hover)').matches){
    document.querySelectorAll('.cta,.controls button').forEach(el=>{
      const x=gsap.quickTo(el,'x',{duration:.45})
      const y=gsap.quickTo(el,'y',{duration:.45})
      el.onpointermove=e=>{
        const r=el.getBoundingClientRect()
        x((e.clientX-r.left-r.width/2)*.24)
        y((e.clientY-r.top-r.height/2)*.3)
      }
      el.onpointerleave=()=>{x(0);y(0)}
    })
  }
}
