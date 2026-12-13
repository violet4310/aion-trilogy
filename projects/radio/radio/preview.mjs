import {paint} from './sky.js'
import {createCanvas} from '@napi-rs/canvas'
import webp from 'node-webpmux'
const {Image}=webp
const frames=[],v=createCanvas(640,360),c=v.getContext('2d')
for (let k=0;k<7;k++) for(let i=0;i<14;i++){
 paint(c,k,3+i*.125)
 frames.push(await Image.generateFrame({buffer:await v.encode('webp',88),delay:125,blend:false}))
}
await Image.save('dist/第七频率.webp',{frames,width:640,height:360,loops:0})
