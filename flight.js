import { Object3D, Vector3, MathUtils } from 'three'

const { smoothstep, lerp } = MathUtils
const tau = 2*Math.PI

// Work in camera space after applying the user's rotation. Each blade gets
// the same path on the way back, even if scrolling stops mid-flight.
export function flight(count) {
  const target = new Object3D()
  const position = new Vector3()
  const home = document.querySelector('.art')
  const photo = document.querySelector('.portrait')
  const bar = document.querySelector('.bar')
  let desktop, span, startX, startY, endX, endY, size, progress

  function measure(camera, t) {
    const origin = home.getBoundingClientRect()
    const frame = photo.getBoundingClientRect()
    const unit = 6/origin.width
    desktop = innerWidth>750
    span = Math.min(6,innerWidth/origin.width*4.6)
    progress = t
    startX = (origin.left+origin.width/2)*unit
    startY = -(origin.top+origin.width/2)*unit
    size = frame.width*unit
    endX = (frame.left+frame.width/2)*unit
    endY = -(frame.top+frame.height/2)*unit
    camera.left = 0
    camera.right = innerWidth*unit
    camera.top = 0
    camera.bottom = -innerHeight*unit
    camera.updateProjectionMatrix()
    bar.style.visibility = t>.29 ? 'hidden' : ''
    bar.style.filter = t>0 && t<=.29 ? 'opacity('+(1-smoothstep(t,.06,.29))+')' : ''
    photo.style.visibility = t<.77 ? 'hidden' : ''
  }

  function place(leaf, index, rotation) {
    const t = progress
    const u = (index+.5)/count
    const angle = u*tau
    const flare = smoothstep(t,.02,.33)
    const release = smoothstep(t,.035+.1*(.5+.5*Math.sin(5*angle)),.37)
    const sweep = smoothstep(t,.24+.09*u,.48+.11*u)
    const land = smoothstep(t,.52+.09*u,.71+.06*u)
    const open = smoothstep(t,.77+.095*u,.86+.10*u)

    leaf.position.applyQuaternion(rotation)
    leaf.quaternion.premultiply(rotation)
    leaf.position.x += startX
    leaf.position.y += startY
    if(t<=0)return

    // Loosen the ring in offset clusters, then unfurl it into a travelling wave.
    const radius = release*(.48+.89*Math.cos(angle*13)+.58*Math.sin(angle*23))
    leaf.position.x += radius*Math.cos(angle+.65)
    leaf.position.y += radius*Math.sin(angle+.65)-flare*(desktop?1.18:.32)
    leaf.position.z += release*Math.sin(angle*7)
    leaf.rotateY(release*(.7+Math.sin(angle*5)))
    leaf.scale.multiplyScalar(1-release*(.77+.075*Math.cos(angle*7)))
    const phase = angle*1.25-t*7
    const waveX = lerp(endX,startX,desktop ? .5 : .85)+(u-.5)*span
    const waveY = lerp(startY,endY,desktop ? .36 : .27)+.6*Math.sin(phase)
    position.set(waveX,waveY,.72*Math.cos(phase))
    target.rotation.set(phase*.78,.28*Math.cos(phase),Math.PI/2+.42*Math.sin(phase),'ZXY')
    target.scale.set(.48,.33,.48)
    leaf.position.lerp(position,sweep)
    leaf.quaternion.slerp(target.quaternion,sweep)
    leaf.scale.lerp(target.scale,sweep)

    // Close the louvres over the portrait before revealing it from top to bottom.
    position.set(endX,endY+(.5-u)*size,0)
    target.rotation.set(open*Math.PI/2,0,0)
    target.scale.set(size/2.08,size/count/1.26*1.12,size/count/.072*.22)
    if(desktop){
      // Bring the ribbon over the gutter, then unfold each slat from
      // the right edge of the photograph, clear of both columns of type.
      const enter=smoothstep(land,0,.48)
      const drop=smoothstep(land,.25,.82)
      const unfold=smoothstep(land,.73,1)
      const gutter=endX+size*.39
      leaf.position.x=lerp(lerp(leaf.position.x,gutter,enter),endX,unfold)
      leaf.position.y=lerp(leaf.position.y,position.y,drop)
      leaf.position.z=lerp(leaf.position.z,0,land)
      target.scale.x*=.08+.92*unfold
    }else{
      leaf.position.lerp(position,land)
    }
    leaf.quaternion.slerp(target.quaternion,land)
    leaf.scale.lerp(target.scale,land)
    leaf.scale.y *= 1-open
    leaf.scale.z *= 1-open
  }
  function finish(){
    photo.style.visibility=''
    bar.style.visibility='hidden'
  }
  return {measure,place,finish}
}
