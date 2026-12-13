const {sin,cos,PI,floor:F,round:R,abs,max,min,sqrt}=Math
const tau=2*PI,W=640,H=360
const palettes=[
 ['#282152','#963f77','#fc765e','#ffbd70','#ffdf96','#542d59','#1e203e','#fe835a','#421e4d'],
 ['#080e2a','#101f51','#17579c','#358dba','#7fe7ee','#132d5b','#08152c','#28749c','#06142b'],
 ['#443762','#ba5363','#ff8653','#ffc46b','#ffe29a','#804450','#291e38','#f98952','#4e2942'],
 ['#0d0f2c','#1c2250','#2e4974','#5e8aa2','#e68da7','#283658','#0e152a','#355383','#0d1528'],
 ['#140f38','#2f2771','#624697','#d579a4','#ffc7b1','#331e62','#151232','#754c93','#151438'],
 ['#477fa9','#89bcd2','#ffdcab','#ffcf85','#fff4b4','#49755a','#153e39','#83ad66','#234c46'],
 ['#0a082a','#201452','#58348f','#b968b3','#ffc6d6','#39205c','#110f2e','#6871aa','#1d204c']
]
export function paint(c,k,t) {
 let seed=1957+k*528
 const r=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296
 const n=(a,b)=>a+F((b-a)*r())
 const p=palettes[k],night=[1,3,4,6].includes(k),deep=p[6],lit=p[4],sea=219
 c.save();c.imageSmoothingEnabled=false
 function b(x,y,w,h,col){c.fillStyle=col;c.fillRect(F(x),F(y),R(w),R(h))}
 function line(x,y,X,Y,col,w=1){
   const len=max(1,abs(R(X-x)),abs(R(Y-y)))
   c.fillStyle=col
   for(let i=0;i<=len;i++)c.fillRect(R(x+(X-x)*i/len),R(y+(Y-y)*i/len),w,w)
 }
 function disk(x,y,a,col,d=a){
   c.fillStyle=col
   for(let i=-F(d);i<=d;i++){
     const w=R(a*sqrt(max(0,1-i*i/d/d)))
     c.fillRect(R(x)-w,R(y)+i,w*2+1,1)
   }
 }
 function poly(points,col){
   let lo=H,hi=0
   for(const a of points){lo=min(lo,F(a[1]));hi=max(hi,F(a[1]))}
   c.fillStyle=col
   for(let y=lo;y<=hi;y++){
     const xs=[]
     let a=points.at(-1)
     for(const q of points){
       if((a[1]<=y)!==(q[1]<=y))xs.push(R(a[0]+(q[0]-a[0])*(y-a[1])/(q[1]-a[1])))
       a=q
     }
     xs.sort((a,b)=>a-b)
     for(let j=0;j<xs.length;j+=2)c.fillRect(xs[j],y,xs[j+1]-xs[j]+1,1)
   }
 }
 function grad(y,Y,colors){
   const g=c.createLinearGradient(0,y,0,Y)
   colors.forEach((q,i)=>g.addColorStop(i/(colors.length-1),q))
   b(0,y,W,Y-y,g)
 }
 function glow(x,y,a,col,alpha=1){
   const g=c.createRadialGradient(x,y,0,x,y,a)
   g.addColorStop(0,col);g.addColorStop(.36,col+'73');g.addColorStop(1,col+'00')
   c.globalAlpha=alpha;b(x-a,y-a,a*2,a*2,g);c.globalAlpha=1
 }
 function star(x,y,l,col){
   b(x-l,y,2*l+1,1,col);b(x,y-l,1,2*l+1,col);b(x,y,1,1,'#fffdf2')
 }
 grad(0,255,p.slice(0,5));b(0,255,W,105,p[4])
 for(let i=0;i<135;i++)b(n(0,623),n(0,214),n(4,110),1,'#ffd6e509')
 if(k===6||k===4||k===1){
   for(let i=0;i<2100;i++){
     const x=n(0,640),y=235-x*.361+54*(r()+r()+r()-1.5)
     b(x,y,n(1,3),1,i%3?'#e9bbff42':'#69e4ff33')
   }
 }
 if(k===6){
   for(let j=0;j<3;j++)for(let x=0;x<W;x++){
     const y=111+sin(x*.021+j*.74+t*.19)*29+sin(x*.033+t*.146)*20+j*16
     const g=c.createLinearGradient(0,y-102,0,y+9),q=['#627dff','#43f7d8','#eda9ff'][j]
     g.addColorStop(0,q+'00');g.addColorStop(.9,q+'7d');g.addColorStop(1,q+'00')
     c.globalAlpha=.35+.31*r()+.29*cos(.14*x+t);b(x,y-102,1,112,g)
   }
   c.globalAlpha=1
 }
 for(let i=0;i<(night?658:111);i++){
   const x=n(0,W),y=n(0,night?195:86),a=sin(i*2.3+t*.88)
   if(i%31===1&&night){glow(x,y,6,'#a7faff',.38);star(x,y,1+R(a+1),'#fff8ea')}
   else b(x,y,1,1,a>.46?'#ffefc6':a<-.1?'#fff3d95d':'#acdeffbd')
 }
 const sx=[365,503,412,490,445,342,416][k],sy=[153,68,139,105,120,121,117][k]
 function moon(x,y,a){
   glow(x,y,a*1.82,lit,.46);glow(x,y,a+14,'#fff4d1',.72)
   disk(x,y,a,night?'#fff4d4':'#fffac4')
   if(night){
     c.save()
     c.beginPath();c.arc(x,y,a,0,tau);c.clip()
     for(let i=0;i<114;i++){
       const X=x+(r()-.36)*2*a,Y=y+(r()-.47)*2*a,w=n(1,max(2,a*.17))
       disk(X,Y,w,'#cc819f1a',w*.62)
       b(X-w,Y,w,1,'#f7bb9c62')
     }
     for(let i=0;i<a*2;i++)b(x-a,y-a+i,2*a,1,'#e4789940')
     c.restore()
   }else for(let i=1;i<7;i++)b(x-a,y+a*.24+i*5,a*2,i<4?1:2,p[3]+'84')
 }
 if(k!==3&&k!==6)moon(sx,sy,[49,24,51,1,86,39][k])
 function cloud(x,y,w,h,colors){
   for(let j=0;j<3;j++){
     for(let i=0;i<10;i++){
       const u=i/9,d=h*(.24+.86*sin(u*PI)**2)*(.66+.32*sin(i*27.86+x*.017))
       const X=x+u*w, Y=y+.1*h*j
       disk(X,Y,(.057+.056*sin(u*PI))*w,colors[j],max(1,d*(1.5-j*.14)))
     }
     b(x-w*.13,y+h*.1*j,w*1.21,1+j,colors[j])
   }
 }
 const cloudColors=[
   ['#feb575','#c75769','#753f71'],['#6096ce','#315487','#172c5d'],
   ['#ffbf71','#ec7258','#b54b5d'],['#314872','#202c52','#171e3e'],
   ['#df93bc','#995f9e','#523a86'],['#fff7d7','#ffdab5','#f0a79b'],['#a878c7','#67469a','#33226d']
 ][k]
 for(let i=0;i<17;i++){
   const u=n(0,936),x=(u+t*(.84+i*.05))%936-203,y=n(44,201)
   const w=n(58,194),h=n(6,23)
   if(u>443&&u<715&&y<158)continue
   c.save();c.beginPath();c.rect(-32,0,724,y+4);c.clip()
   cloud(x,y,w,h,cloudColors)
   c.restore()
 }
 for(let i=0;i<93;i++){
   const x=n(0,640), y=n(77,208)
   b(x,y,n(5,75),1,cloudColors[i%2]+'79')
 }
 if(k===1||k===6){
   for(let j=0;j<7;j++){
     const u=(t/(j===0?6.7:4.53+j*.42)+.73*j+.25)%1
     const X=(j? n(201,670):532)-u*214,Y=(j? n(-60,72):-12)+u*231
     const h=j?37:111
     for(let i=0;i<h;i++){
       c.globalAlpha=(1-i/h)**1.8
       b(X+i*1.44,Y-i*(j?.6:1.08),j?2:4,j?1:2,'#e1fff9')
       if(!j) b(X+i*1.44,Y-i*1.08+2,4,3,'#53daff')
     }
     c.globalAlpha=1
     glow(X,Y,j?13:40,'#51d9ff',.8);star(X,Y,j?2:5,'#fffed1')
   }
 }
 function ridge(y,h,col,phase=0,trees=false){
   for(let x=0;x<W;x++){
     const Y=y+h*(.4*sin(x*.013+phase)+.36*sin(x*.031+phase*3)+.18*sin(x*.072)+.06*sin(x*.216+phase))+.8*r()
     b(x,Y,1,H-Y,col)
     if(trees&&x%4===0)pine(x,Y+4,n(6,20),col)
   }
 }
 function pine(x,y,h,col){
   b(x-1,y-h,2,h,col)
   for(let j=0;j<4;j++) {
     const w=h*(.115+.034*j),Y=y-h*(1-j*.155)
     poly([[x,Y],[x+w,Y+h*.41],[x-w,Y+h*.41]],col)
   }
 }
 function rock(x,y,w,h,q){
   poly([[x-w,y],[x-w*.73,y-h*.75],[x+w*.21,y-h],[x+w*.71,y-h*.53],[x+w,y+1]],q)
   line(x-w*.72,y-h*.75,x+w*.21,y-h,cloudColors[0])
 }
 function hut(x,y,w,h){
   b(x,y-h,w,h,'#452f48');b(x,y-h,w*.58,h,'#974353')
   poly([[x-4,y-h],[x+5,y-h-8],[x+w-4,y-h-8],[x+w+4,y-h]],'#272038')
   line(x-4,y-h,x+5,y-h-8,'#ffad6b',2);line(x+5,y-h-8,x+w-4,y-h-8,'#f87755')
   b(x+w-6,y-h-12,4,9,deep)
   for(let i=3;i<w-2;i+=7){
     b(x+i,y-h+3,3,5,'#ffe091');glow(x+i,y-h+4,8,'#ff9b45',.38)
   }
 }
 function tower(x,y){
   poly([[x-17,y],[x-9,y-66],[x+9,y-66],[x+16,y]],'#ffe1ac')
   for(const [i,h,w] of [[1,24,14],[2,55,11]])b(x-w,y-h,w*2,13,'#dc4943')
   poly([[x+2,y-66],[x+10,y-66],[x+16,y],[x+4,y]],'#482543a4')
   for(let j=0;j<3;j++)b(x-5+j*2,y-15-18*j,4,7,'#321c34')
   b(x-20,y-68,41,5,deep)
   b(x-11,y-87,23,21,'#25182c')
   b(x-8,y-85,17,16,'#ffb144')
   for(let j=-17;j<=17;j+=6)b(x+j,y-74,1,6,deep)
   b(x-19,y-75,39,1,deep)
   poly([[x-16,y-87],[x,y-98],[x+16,y-87]],'#aa303d')
   line(x-16,y-87,x,y-98,'#ff955f',2)
   b(x-15,y-89,31,3,deep);b(x,y-107,1,11,deep);b(x-1,y-109,3,3,'#fece63')
   const L=.48+.52*cos(t*.86)
   c.globalAlpha=.21*L+.076
   poly([[x,y-78],[x-267,y-116+12*sin(t)],[x-281,y-50+10*sin(t)]],'#ffedaa')
   c.globalAlpha=1
   glow(x,y-78,45,'#ffaf45',.56+.39*L);glow(x,y-78,17,'#fff699')
   star(x,y-78,6,'#fff8da')
 }
 function island(x,y,space=false){
   if(space){
     poly([[x-106,y],[x+99,y-4],[x+63,y+39],[x+9,y+91],[x-59,y+54]],'#271446')
     for(let i=0;i<60;i++){
       const u=n(-88,83)
       b(x+u,y,n(2,12),(91-abs(u)*.74)*(.43+.63*r()),['#120d30','#352257','#4e2a72'][i%3])
     }
     for(let j=0;j<8;j++){
       const X=x+n(-87,90),Y=y+n(17,112)
       rock(X,Y,n(3,12),n(4,13),deep)
     }
     for(let j=0;j<4;j++) {
       const X=x-58+j*4
       b(X,y,4,136,'#89c9ff93')
       for(let i=0;i<12;i++)b(X,y+(i*19+t*42+j*13)%134,1,8,'#b1feff')
     }
   } else {
     poly([[x-149,y+27],[x-75,y+4],[x-14,y-2],[x+64,y+3],[x+142,y+29]],deep)
     for(let i=0;i<75;i++){
       const u=n(-129,129)
       rock(x+u,y+27,n(4,24),min(22,31-abs(u)*.21),i%3?deep:p[5])
     }
   }
   for(let i=0;i<24;i++){
     const X=n(-96,96)
     if(abs(X)>37)pine(x+X,y+5,n(14,55),i%4?deep:p[5])
   }
   b(x-95,y-2,187,7,deep)
   hut(x-51,y,32,17);hut(x+18,y+1,27,14)
   tower(x,y)
 }
 function water(y=sea){
   grad(y,H,[p[7],p[8],deep])
   for(let i=0;i<1800;i++){
     const Y=n(y,H),ratio=(Y-y)/(H-y)
     const X=n(-25,640)+7*sin(t*(.57+ratio)+Y*.71+i),len=n(2,13)+ratio*17
     b(X,Y,len,1,i%3?deep+'54':lit+'41')
   }
   for(let i=0;i<226;i++){
     const Y=n(y,H),f=(Y-y)/(H-y)
     const X=sx+(r()-.5)*(39+f*171)+sin(Y*3+t)*10
     b(X,Y,n(3,27),1,i%3?lit+'75':'#ffefbc')
   }
   b(0,y,640,1,lit+'9f')
 }
 if(k!==6){ridge(211,30,p[5],1);ridge(224,21,deep,4)}
 else{
   grad(165,H,['#a660a400','#985299','#312664','#0a1337'])
   for(let i=0;i<206;i++)b(n(0,640),n(193,360),1,1,'#ffdcf5aa')
   for(let i=0;i<26;i++){
     const x=n(0,640),y=n(177,330),w=n(2,26)
     rock(x,y+sin(t*.48+i)*3,w,w*.53,'#421c61')
   }
 }
 if(k===0)b(355,197,193,22,deep)
 if(k===0||k===6)island(k===6?431:456,k===6?174:193,k===6)
 if(k===5){
   ridge(197,36,'#729781',2)
   ridge(223,23,'#658054',3,true)
   ridge(239,29,'#adc466',1)
   for(let i=0;i<54;i++){
     const x=n(206,634);pine(x,245+sin(x*.043)*11,n(13,47),'#375c44')
   }
   for(let i=0;i<4;i++)hut(261+i*25,233+3*sin(i),22,14)
   ridge(257,29,'#678b43',1.6)
   ridge(295,41,'#325f38',.7)
   for(const [x,y,s] of [[382,221,.58],[533,225,.53],[461,232,1.25]]){
     c.save();c.translate(x,y);c.scale(s,s)
     poly([[-21,0],[-12,-57],[12,-57],[21,0]],'#ffe3ae')
     poly([[6,-57],[12,-57],[21,0],[9,0]],'#94664b')
     poly([[-18,-54],[0,-71],[18,-54]],'#9d382c')
     b(-23,-24,46,4,'#51392b');b(-5,-14,10,14,'#473637')
     for(let j=0;j<4;j++){
       const a=t*.66+j*PI/2+.48
       const q=(l,w)=>[l*cos(a)-w*sin(a),-51+l*sin(a)+w*cos(a)]
       poly([q(12,0),q(53,0),q(53,9),q(12,9)],'#fff6d8')
       line(...q(0,0),...q(56,0),'#502c25',2)
       for(let i=15;i<55;i+=6)line(...q(i,0),...q(i,9),'#af6a3e')
     }
     disk(0,-51,4,'#472830')
     c.restore()
   }
   for(let i=0;i<1104;i++){
     const x=n(0,W),y=n(258,360)+sin(x*.021)*11
     b(x,y,1,n(2,8),deep)
     b(x-1,y,3,2,['#ffdc69','#fff8d1','#f07140'][i%3])
   }
 }else if(k!==6)water()
 if(k===2){
   for(let j=0;j<8;j++){
     const x=j*96-7
     b(x,234,15,91,deep)
     for(let i=0;i<44;i++){
       const h=46-sqrt(44*44-i*i)
       b(x+55-i,233,1,h,deep);b(x+55+i,233,1,h,deep)
     }
   }
   b(0,227,640,11,deep);b(0,225,640,2,'#ffa260')
   for(let i=0;i<4;i++){
     const x=(405+t*13-i*109+870)%870-80
     b(x,184,106,38,'#ffe095')
     b(x+3,179,100,6,'#642e3a')
     b(x+17,175,22,4,deep);b(x+70,175,17,4,deep)
     b(x,207,106,14,'#cf3d2e')
     for(let j=0;j<9;j++){
       b(x+3+j*11,189,9,14,deep)
       b(x+4+j*11,190,7,7,'#ff9e43')
       b(x+4+j*11,191,5,3,'#fff09e')
     }
     b(x+9,221,88,4,deep)
     if(i===0){glow(x+104,209,24,'#ffe579');b(x+104,208,4,4,'#fffbd9')}
   }
   for(let i=0;i<6;i++){
     const x=21+147*i
     b(x,139,4,90,deep);b(x-11,144,26,3,deep)
     for(let j=0;j<147;j++)b(x+j,144+sin(j/147*PI)*13,1,1,deep)
   }
 }
 if(k===3){
   for(let j=0;j<3;j++){
     for(let x=-12;x<W;){
       const w=n(14,37),h=n(25,104+j*21),y=220-h
       b(x,y,w,h,['#455485','#283767','#151b39'][j])
       b(x+7,y-7,w*.53,8,deep);b(x+9,y-18,1,16,'#7484a2')
       for(let l=0;l<h-7;l+=6)for(let a=3;a<w-3;a+=5)if(r()<.47)b(x+a,y+3+l,2,3,['#6fbdcf','#df898e','#4786b5'][n(0,3)])
       if(j===2){
         const q=r()>.5?'#f25187':'#43ded6'
         b(x+1,y+6,2,h-17,q)
         for(let i=0;i<13;i++)b(x+n(-22,23),221+i*4,n(2,24),1,q+'aa')
       }
       x+=w+1
     }
   }
   for(const x of [449,489]){
     const y=x===449?46:85
     b(x-11,y,22,222-y,deep);b(x,y-44,1,49,'#b5b8e2')
     b(x-5,y-18,11,22,deep)
     for(let j=y;j<219;j+=6)b(x-9,j,17,2,'#6fcddb')
     for(let i=0;i<3;i++){
       disk(x,y+22+i*11,26-i*3,'#ec5289',6)
       disk(x,y+20+i*11,26-i*3,'#342149',5)
     }
     glow(x,y+22,49,'#ff3f98',.48);star(x,y-39,3,'#ff6294')
   }
   for(let i=0;i<516;i++){
     const x=n(0,640),y=(n(0,360)+t*265)%360
     line(x,y,x-2,y+9,'#98d2ff62')
   }
 }
 if(k===4){
   c.save();c.translate(421,133+6*sin(t*.63))
   const f=sin(t*.86)*12
   poly([[-113,1],[-94,-17],[-62,-24],[-21,-22],[24,-8],[57,1],[82,-4+f],[91,-21+f],[93,-8+f],[123,-13+f],[108,-1+f],[87,3+f],[62,17],[21,24],[-42,29],[-88,20],[-110,14]],'#100e2b')
   poly([[-110,10],[-65,14],[-22,22],[35,18],[-28,29],[-74,26],[-105,17]],'#545098')
   for(let i=0;i<19;i++)line(-105+5*i,15+sin(i*.075)*8,-92+i*5,22+sin(i*.132)*6,'#9896c8')
   poly([[-43,10],[-24,12],[14,46],[28,57],[-6,47],[-32,29]],'#1c173c')
   line(-34,27,-5,46,'#a08cdf')
   line(-94,-17,-62,-24,'#fed9e4');line(-62,-24,-21,-22,'#ffc4b1')
   for(let i=0;i<84;i++)b(n(-86,13),n(-4,10),1,1,'#7066b7')
   glow(-69,2,9,'#67dada');b(-72,1,4,2,'#fff5bb')
   c.restore()
 }
 if(k===1||k===4){
   for(let i=0;i<7;i++){
     const x=n(289,608)
     b(x,216,1,2,'#fff5b6');glow(x,217,9,'#ffc651',.44)
   }
   const x=432+6*sin(t*.43),y=246+sin(t*1.43)
   poly([[x-24,y],[x+24,y],[x+17,y+7],[x-15,y+7]],deep)
   b(x,y-34,1,34,deep)
   poly([[x-2,y-32],[x-2,y-3],[x-19,y-3]],'#bdbad5')
   poly([[x+2,y-27],[x+2,y-5],[x+16,y-5]],'#f4d1b4')
   glow(x,y-4,15,'#ffae48');b(x-1,y-5,3,3,'#ffe59d')
 }
 if(k!==5&&k!==6){
   for(let i=0;i<24;i++){
     const x=n(0,213)
     rock(x,302,n(21,58),n(19,69),deep)
   }
   for(let i=0;i<11;i++)pine(626+n(-54,31),297,n(46,126),deep)
 }
 if(k===0||k===5||k===2){
   for(let i=0;i<9;i++){
     const x=249+(55*i+t*4)%246,y=66+18*sin(33*i)+sin(i+t)*3
     const Y=y-3*sin(2*t+i)
     line(x-4,Y,x,y,'#392840');line(x,y,x+4,Y,'#392840')
   }
 }
 for(let i=0;i<2600;i++)b(n(0,640),n(0,330),1,1,'#fff8df18')
 c.restore()
}
