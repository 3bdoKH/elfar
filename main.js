import gsap from 'gsap'
import {ScrollTrigger} from 'gsap/ScrollTrigger'
import { motion } from './motion'
import { journey } from './journey'
import { projects } from './projects'
gsap.registerPlugin(ScrollTrigger)
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const canvas=document.querySelector('canvas')

motion(reduced)
projects(reduced)

async function start(){
  try {
    const {sculpture}=await import('./sculpture')
    const {pose,draw}=sculpture(canvas,reduced)
    if(!reduced){
      // Scroll chooses the destination. The tween owns the entire flight,
      // including the last few frames after the wheel or finger stops.
      const flight=gsap.to(pose,{
        scroll:1,paused:true,duration:1.45,ease:'sine.inOut',onUpdate:draw
      })
      let leaving=false
      function update({progress}){
        // Separate thresholds prevent trackpad jitter from flipping direction.
        const threshold=innerWidth<=750 ? .5 : .42
        if(!leaving && progress>=threshold){
          leaving=true
          flight.play()
        }else if(leaving && progress<=threshold-.1){
          leaving=false
          flight.reverse()
        }
        const fast=leaving ? progress>.82 : progress<.08
        flight.timeScale((leaving ? 1 : -1)*(fast ? 1.8 : 1))
        // The fixed canvas still has to track the hero while the model is at rest.
        if(!flight.isActive() && !leaving)draw()
      }
      const trigger=ScrollTrigger.create({
        trigger:'#home',start:'top top',end:'bottom 64px',
        onUpdate:update,onRefresh:update
      })
      if(trigger.progress>=.95)flight.progress(1).pause()
      update(trigger)
    }
  } catch(error) {
    console.warn('Using static sculpture',error)
    const image=new Image()
    image.src=import.meta.env.BASE_URL+"sculpture.webp"
    image.alt=''
    image.style.width='100%'
    canvas.replaceWith(image)
    document.querySelector('.controls').hidden=true
  }
}
start()

const menu=document.querySelector('.menu')
function setMenu(open){
  menu.setAttribute('aria-expanded',String(open))
  menu.textContent=open?'Close':'Menu'
}
document.addEventListener('click',e=>setMenu(e.target===menu && menu.getAttribute('aria-expanded')==='false'))
document.addEventListener('keydown',e=>{if(e.key==='Escape')setMenu(false)})

const modal=document.querySelector('dialog')
const preview=modal.querySelector('img')
const info=modal.querySelector('.training-info')
document.querySelectorAll('.credentials > *').forEach(link=>{
  link.append(document.querySelector('header .external svg').cloneNode(true))
  link.onclick=e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey)return
    e.preventDefault()
    info.hidden=!!link.href
    preview.hidden=!link.href
    modal.setAttribute('aria-label',link.firstChild.textContent)
    if(link.href){
      preview.src=link.href
      preview.alt=link.firstChild.textContent+' certificate'
    }
    modal.showModal()
    if(!reduced){
      const origin=link.getBoundingClientRect()
      gsap.fromTo(modal,{opacity:0,scale:.74,y:origin.top-innerHeight/2,rotate:-4},
        {opacity:1,y:0,rotate:0,scale:1,duration:.52,ease:'power3.out'})
    }
  }
})
modal.onclick=e=>{if(e.target===modal)modal.close()}


journey(reduced)
