/**
 * The heart's surface: frosted glass with a little plastic in it, lighter
 * towards the edges, with a pebbled skin (bumped normals)
 * over the ventricles, the great vessels and the left auricle that catches the
 * light. The panel lines of the earlier white render (a fine mesh over the
 * apex, mesh strips, triple hairlines along the grooves) are still drawn in
 * the shader, laid out in the model's own space on the frame heartField
 * exports: off on the outside (uGrid), they make up the line art the pointer
 * reveals inside. Each beat adds a warm glow from the centre.
 */

import type * as THREE_NS from "three";
import { heartFrame } from "./heartField";
import { STONE_AT } from "./heartStone";

const COMMON = /* glsl */ `
varying vec3 vObj;
uniform float uGrid,uLen,uR0,uGlow,uBeatAge; uniform vec3 uGlowC,uGlowAt; uniform vec3 uB,uA,uF,uL,uGN,uAc,uAh,uAn,uP1,uSN;
float ln(float x){ float w=fwidth(x); float d=abs(fract(x-0.5)-0.5); return (1.0-smoothstep(0.2,0.95,d/max(w,1e-5)))*(1.0-smoothstep(0.12,0.4,w)); }
float band(float x,float a,float b,float s){ return smoothstep(a-s,a,x)*(1.0-smoothstep(b,b+s,x)); }
float hsh(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
float vn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(hsh(i),hsh(i+vec3(1,0,0)),f.x),mix(hsh(i+vec3(0,1,0)),hsh(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hsh(i+vec3(0,0,1)),hsh(i+vec3(1,0,1)),f.x),mix(hsh(i+vec3(0,1,1)),hsh(i+vec3(1,1,1)),f.x),f.y),f.z); }
vec3 h3(vec3 p){ return fract(sin(vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))))*43758.5453); }
float worley(vec3 p){ vec3 i=floor(p),f=fract(p); float d=8.0;
  for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){ vec3 o=vec3(x,y,z); vec3 r=o+h3(i+o)*0.85-f; d=min(d,dot(r,r)); }
  return sqrt(d); }
// ventricle frame: t along the long axis (0 base -> 1 apex), th angle around it (0 = front, + = viewer's left)
void vframe(vec3 p,out float t,out float th,out float body){
  vec3 q=p-uB; t=dot(q,uA)/uLen; vec3 rv=q-uA*dot(q,uA);
  th=atan(dot(rv,uL),dot(rv,uF)); body=smoothstep(0.35,0.6,length(rv)); }
float heartLines(vec3 p){
  float t,th,body; vframe(p,t,th,body); vec3 q=p-uB;
  // panel 1: fine mesh over the apex, lower right
  float mA=band(t,0.62,1.2,0.03)*band(th,-2.3,0.35,0.12)*body;
  // panel 2: mesh strip along the lower left wall
  float mB=band(t,0.22,0.44,0.02)*band(th,0.7,1.8,0.1)*body;
  float g=max(ln(th*5.0),ln(t*13.0))*max(mA,mB);
  // panel borders: triple hairlines around both mesh panels
  float bA=ln(t*75.0)*band(t,0.565,0.61,0.006)*band(th,-2.3,0.45,0.12)*body;
  float bA2=ln(th*55.0)*band(th,0.36,0.47,0.01)*band(t,0.58,1.0,0.05)*body;
  float bB=ln(t*90.0)*(band(t,0.175,0.215,0.005)+band(t,0.445,0.485,0.005))*band(th,0.65,1.85,0.1)*body;
  // hairlines parallel to the atrioventricular groove, under the right auricle
  float sg=dot(p-uP1,uSN);
  float c1=ln(sg*42.0)*band(sg,0.05,0.13,0.01)*band(t,-0.1,0.5,0.05)*smoothstep(-0.6,0.0,th)*body;
  // hairlines along the interventricular groove
  float gd=dot(q,uGN);
  float c2=ln(gd*32.0+0.5)*band(gd,-0.17,0.0,0.02)*band(t,0.12,0.6,0.05)*smoothstep(0.1,0.4,dot(q,uF));
  // aortic arch mesh + strip
  vec3 a=p-uAc; float X=dot(a,uAh),Y=a.y,Z=dot(a,uAn); float rho=length(vec2(X,Y));
  float s=length(vec2(rho-uR0,Z)); float phi=atan(Y,X); float psi=atan(Z,rho-uR0);
  float tube=(1.0-smoothstep(0.3,0.36,s))*smoothstep(0.0,0.15,Y);
  float mC=tube*band(phi,0.1,2.25,0.2)*band(psi,-1.2,1.9,0.15);
  float g2=max(ln(phi*5.0),ln(psi*2.5))*mC;
  float c3=ln(psi*14.0)*band(psi,-2.4,-1.65,0.05)*tube*band(phi,0.4,2.7,0.3);
  // superior vena cava: vertical hairlines down its front
  float cx=-0.66+0.08*(p.y-0.1); vec2 sv=vec2(p.x-cx,p.z+0.11); float sa=atan(sv.y,sv.x);
  float c4=ln(sa*22.0)*band(sa,0.95,1.3,0.02)*band(p.y,0.45,1.05,0.06)*band(length(sv),0.16,0.32,0.03);
  return clamp(max(max(max(g,g2),max(bA,bA2)),max(max(bB,c1),max(max(c2,c3),c4))),0.0,1.0);
}
// pebbled skin: the ventricles' front and right, the vessels up top and the left auricle
float poreMask(vec3 p){
  float t,th,body; vframe(p,t,th,body);
  float m=band(t,-0.15,1.1,0.2)*band(th,-2.8,0.2,0.6)*body;
  m=max(m,smoothstep(0.35,0.9,p.y)*0.85);
  m=max(m,1.0-smoothstep(0.32,0.5,length((p-vec3(0.84,-0.06,0.4))*vec3(1.1,1.1,1.2))));
  return m; }
// blood vessels: the ridges of warped value noise, branching like a network;
// a coarse family of vessels and a finer one of capillaries
float ridge(float n,float w){ float r=abs(n*2.0-1.0); return 1.0-smoothstep(0.0,w+fwidth(r)*1.2,r); }
// cell edges (F2 - F1 of a Voronoi field): a fine net, like capillaries
float capNet(vec3 p){ vec3 i=floor(p),f=fract(p); float d1=8.0,d2=8.0;
  for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){
    vec3 o=vec3(x,y,z); vec3 r=o+h3(i+o)*0.85-f; float d=dot(r,r);
    if(d<d1){ d2=d1; d1=d; } else if(d<d2){ d2=d; } }
  float e=sqrt(d2)-sqrt(d1); return 1.0-smoothstep(0.0,0.035+fwidth(e)*1.2,e); }
float veins(vec3 p){
  // a few larger vessels, branching out of warped noise ridges
  float a=ridge(vn(p*2.4+vn(p*1.2)*1.8),0.07);
  // and, in patches between them, a finer, fainter capillary net
  vec3 q=p*6.0+vec3(vn(p*2.0),vn(p*2.0+7.0),vn(p*2.0+13.0))*1.4;
  float patchy=smoothstep(0.5,0.75,vn(p*2.6+5.0));
  return max(a,0.4*patchy*capNet(q)); }
// each beat's light running out from the stone along the vessels: lit inside a
// front that spreads outwards, fading as the beat ages
float beatWave(vec3 p){ float d=length(p-uGlowAt); float R=uBeatAge*3.0;
  return (1.0-smoothstep(R-0.45,R,d))*exp(-uBeatAge*1.4); }
vec3 bumpN(vec3 sp,vec3 n,float h){
  vec3 dx=dFdx(sp),dy=dFdy(sp); vec3 r1=cross(dy,n),r2=cross(n,dx);
  float det=dot(dx,r1)*(gl_FrontFacing?1.0:-1.0);
  vec3 gr=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);
  return normalize(abs(det)*n-gr); }`;

const COLOR = /* glsl */ `
  float grain=vn(vObj*90.0)*0.6+vn(vObj*210.0)*0.4;
  diffuseColor.rgb*=0.985-0.035*grain;
  diffuseColor.rgb*=1.0-0.42*uGrid*heartLines(vObj);
  { vec3 gq=vObj-uGlowAt; float core=exp(-dot(gq,gq)/0.9);
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.0,0.46,0.2),clamp(uGlow*(0.2+1.1*core),0.0,1.0)); }`;

/** The beat's glow: warm light from the heart's centre, strongest where the surface faces the viewer. */
const GLOW = /* glsl */ `
  { vec3 gq=vObj-uGlowAt; float core=exp(-dot(gq,gq)/1.5);
    float face=pow(clamp(dot(normal,normalize(vViewPosition)),0.0,1.0),2.0);
    totalEmissiveRadiance+=uGlowC*uGlow*1.8*(0.08+0.92*core)*(0.2+0.8*face);
    // the beat's orange running out through the vessels under the glass
    totalEmissiveRadiance+=vec3(1.0,0.22,0.03)*3.2*veins(vObj)*(0.015+beatWave(vObj));
    // Frosted, a little translucent: light seems to gather towards the edges.
    totalEmissiveRadiance+=vec3(0.86,0.88,0.9)*0.22*pow(1.0-face,2.2); }`;

const NORMAL = /* glsl */ `
  { vec3 pp=vObj*40.0; float fw=length(fwidth(pp));
    float pm=poreMask(vObj)*(1.0-smoothstep(0.45,1.1,fw));
    if(pm>0.001){ float w=worley(pp); float hgt=(1.0-smoothstep(0.1,0.75,w))*0.0032*pm; normal=bumpN(-vViewPosition,normal,hgt); } }`;

/**
 * The pointer's pixel window: around the pointer (in drawing-buffer pixels)
 * the outer surface breaks up into square cells and drops away, showing the
 * inside of the shell drawn as line art; the window's edge is ragged and
 * wobbles, and a scatter of lit cells rings it.
 */
const REVEAL = /* glsl */ `
uniform vec2 uMouse; uniform float uReveal,uPx,uRad,uTime;
float cellHash(vec2 c){ return fract(sin(dot(c,vec2(12.9898,78.233)))*43758.5453); }
// > 0 inside the window, in cells; the cell's own hash roughens the edge.
float revealField(out vec2 cell){
  cell=floor(gl_FragCoord.xy/uPx);
  vec2 d=(cell+0.5)*uPx-uMouse; float a=atan(d.y,d.x);
  float wob=0.16*sin(a*3.0+uTime*1.3)+0.1*sin(a*5.0-uTime*0.9)+0.07*sin(a*2.0+uTime*0.5);
  float r=uRad*uReveal*(1.0+wob);
  return (r-length(d))/uPx+(cellHash(cell)-0.5)*2.2;
}
vec3 lineArt(vec3 p,vec3 n){
  // fine contour lines flowing over the form, like a scan sliced into layers,
  // with a sparse family across them
  float sl=dot(p,normalize(vec3(0.35,1.0,0.25)))+0.05*vn(p*2.5);
  float l=ln(sl*30.0);
  l=max(l,0.4*ln(dot(p,normalize(vec3(1.0,-0.2,0.4)))*10.0));
  // navy, lifted a touch where it faces the viewer, with pale lines
  float shade=0.6+0.4*abs(n.z);
  vec3 col=mix(vec3(0.196,0.102,0.878)*shade,vec3(0.93,0.93,1.0),clamp(l,0.0,1.0)*0.85);
  // the capillaries, orange, brightening as each beat runs through them
  float v=veins(p);
  return mix(col,vec3(1.0,0.48,0.14),v*(0.6+0.4*beatWave(p)));
}`;

const REVEAL_CUT = /* glsl */ `
  vec2 rCell; float rField=uReveal>0.001?revealField(rCell):-1e3;
  // (three draws a BackSide material with the winding flipped, so gl_FrontFacing
  // can't tell the walls apart: the inner wall's material defines HEART_INNER.)
  #ifndef HEART_INNER
  if(rField>0.0) discard;
  #endif`;

const REVEAL_LIT = /* glsl */ `
  #ifdef HEART_INNER
  if(rField>0.0){ gl_FragColor=vec4(lineArt(vObj,normal),1.0); }
  #else
  if(rField>-1.6&&cellHash(rCell+7.0)>0.62){ gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(0.196,0.102,0.878),0.8); }
  #endif`;

export function makeHeartMaterial(T: typeof THREE_NS) {
  const f = heartFrame;
  const uniforms = {
    // The panel lines on the outside: off for the frosted look (the inside's line art keeps them).
    uGrid: { value: 0 },
    uMouse: { value: new T.Vector2(-1e4, -1e4) },
    uReveal: { value: 0 },
    uPx: { value: 8 },
    uRad: { value: 90 },
    uTime: { value: 0 },
    uGlow: { value: 0 },
    uBeatAge: { value: 99 },
    uGlowC: { value: new T.Color(1.0, 0.36, 0.08) },
    uGlowAt: { value: new T.Vector3(...STONE_AT) },
    uB: { value: f.B },
    uA: { value: f.ax },
    uF: { value: f.fr },
    uL: { value: f.la },
    uLen: { value: f.L },
    uGN: { value: f.gN },
    uP1: { value: f.P1 },
    uSN: { value: f.SN },
    uAc: { value: f.archCenter },
    uAh: { value: f.archDir },
    uR0: { value: f.archRadius },
    uAn: {
      value: new T.Vector3()
        .crossVectors(f.archDir, new T.Vector3(0, 1, 0))
        .normalize(),
    },
  };
  const compile = (sh: THREE_NS.WebGLProgramParametersWithUniforms) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vObj;")
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvObj=position;",
      );
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>\n${COMMON}\n${REVEAL}`)
      .replace(
        "#include <clipping_planes_fragment>",
        `#include <clipping_planes_fragment>\n${REVEAL_CUT}`,
      )
      .replace(
        "#include <dithering_fragment>",
        `#include <dithering_fragment>\n${REVEAL_LIT}`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>\n${COLOR}`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>\n${NORMAL}`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>\n${GLOW}`,
      );
  };
  const base = {
    color: 0xeef0f2,
    metalness: 0,
    vertexColors: true,
    clearcoat: 0.35,
    clearcoatRoughness: 0.3,
    sheen: 0.3,
    sheenColor: 0xffffff,
    sheenRoughness: 0.5,
    envMapIntensity: 0.8,
  };
  /**
   * The shell: frosted glass with a little plastic in it. It transmits most
   * of the light through a rough surface, so the stone inside shows only as a
   * soft orange blur and the page behind as a pale haze. (three renders what
   * is opaque behind it, the stone, into a buffer and blurs it by roughness.)
   */
  const material = new T.MeshPhysicalMaterial({
    ...base,
    roughness: 0.5,
    transmission: 0.78,
    thickness: 1.2,
    ior: 1.45,
    // Thicker glass greys a little, which keeps the heart's form readable.
    attenuationColor: 0xcfd5dc,
    attenuationDistance: 1.4,
    side: T.FrontSide,
  });
  material.onBeforeCompile = compile;
  /**
   * The shell's inner wall, drawn after it: hidden behind the glass except
   * inside the pointer's window, where the outer surface drops away and the
   * wall turns to line art.
   */
  const inner = new T.MeshPhysicalMaterial({
    ...base,
    roughness: 0.42,
    side: T.BackSide,
    transparent: true,
  });
  inner.defines = { HEART_INNER: "" };
  inner.onBeforeCompile = compile;
  return { material, inner, uniforms };
}
