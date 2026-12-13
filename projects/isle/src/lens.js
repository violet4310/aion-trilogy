import * as T from 'three'
// A small photographic finishing pass. All radii are normalized to the frame.
const frag = `
uniform sampler2D sceneColor,sceneDepth;
uniform float focus,near,far,lens,night,rain;
varying vec2 uv0;
float zAt(vec2 uv){
 float z=texture2D(sceneDepth,uv).x;
 return near*far/(far+(near-far)*z);
}
vec3 col(vec2 uv){ return textureLod(sceneColor,uv,0.).rgb; }
void main(){
 vec2 p=uv0;
 float z=zAt(p);
 vec2 pixel=vec2(1.)/vec2(textureSize(sceneColor,0));
 float radius=min(1.,abs(z-focus)/max(.1,focus));
 radius=smoothstep(.23,.78,radius)*lens;
 vec3 mid=col(p);
 vec3 c=mid,bloom=vec3(0.);
 float occ=0.;
 float phi=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.28;
 vec2 dir=vec2(cos(phi),sin(phi));
 const mat2 rot=mat2(-.73737,.67549,-.67549,-.73737);
 vec2 px=vec2(pixel.x/pixel.y,1.)*.001;
 for(int i=1;i<=12;i++){
    dir=rot*dir;
    float j=float(i)/12.;
    if(radius>.03)c+=col(p+px*dir*sqrt(j)*radius*2.05);else c+=mid;
    vec3 v=textureLod(sceneColor,p+dir*px*13.*j,2.6).rgb;
    bloom+=max(v-vec3(.48,.43,.41),vec3(0.));
    if(z<48.){
      float dz=(z-zAt(p+dir*px*(1.5+6.5*j)))/max(.01,z);
      occ+=smoothstep(.004,.012,dz)*(1.-smoothstep(.012,.067,dz));
    }
 }
 c/=13.;
 c*=1.-.48*occ*(1.-smoothstep(32.,48.,z))/12.;
 c+=bloom*(.21+night*1.37)/12.;
 // Soft roll-off, without dimming light paper whites.
 c=max(c,vec3(0.));
 c=pow(c,vec3(1.016,1.003,1.0));
 c=mix(c,1.-max(vec3(0.),1.-c)*max(vec3(0.),1.-c),.045);
 c*=1.015-dot(p-.5,p-.5)*(.145+.24*night+.21*rain);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`
export function makeLens(renderer, camera) {
  const target = new T.WebGLRenderTarget(1, 1, {
    samples: 4,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  })
  target.depthTexture = new T.DepthTexture(1, 1)
  const scene = new T.Scene(),
    ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const uniforms = {
    sceneColor: { value: target.texture },
    sceneDepth: { value: target.depthTexture },
    near: { value: camera.near },
    far: { value: camera.far },
    focus: { value: 32 },
    lens: { value: 1 },
    night: { value: 0 },
    rain: { value: 0 },
  }
  const mat = new T.ShaderMaterial({
    uniforms,
    vertexShader: `varying vec2 uv0;void main(){gl_Position=vec4(position,1.);uv0=uv;}`,
    fragmentShader: frag,
    depthTest: false,
    depthWrite: false,
  })
  scene.add(new T.Mesh(new T.PlaneGeometry(2, 2), mat))
  return (world, focus, { night, rain }) => {
    const { width, height } = renderer.domElement
    target.setSize(width, height)
    uniforms.focus.value = focus
    uniforms.night.value = night
    uniforms.rain.value = rain
    uniforms.lens.value = focus > 10 ? 0.95 : 0.21
    renderer.setRenderTarget(target)
    renderer.render(world, camera)
    renderer.setRenderTarget(null)
    renderer.render(scene, ortho)
  }
}
