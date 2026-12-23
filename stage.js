// STYLE in three dimensions: camera, skin, cloth, hair, light and the two rooms. WebGL, no libraries.
const Stage = (() => {
  const cl = Sim.clamp, lerp = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2, ss = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) };
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = a => Math.hypot(a[0], a[1], a[2]), norm = a => { const l = len(a) || 1e-6; return [a[0] / l, a[1] / l, a[2] / l] }, mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const cv = document.createElement('canvas'); let gl, W = 1, H = 1, ratio = 1;
  const cam = { m: new Float32Array(16), eye: [0, 0, 0], C: [0, 1, 0], R: null, f: 1, px: 0, py: 0, d: 7, yaw: 0, pitch: .06 };

  // ---- camera: the plane she moves in keeps its scale, everything else has depth ----
  function look(V, yaw, pitch) {
    const d = cam.d = 6.4, cy = 1.05 + V.y, f = cam.f = V.s * d, px = cam.px = V.w / 2, py = cam.py = V.floor - 1.05 * V.s, w = V.w, h = V.h; cam.C = [V.x, cy, 0]; cam.yaw = yaw; cam.pitch = pitch;
    const ca = Math.cos(yaw), sa = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), r = [ca, 0, -sa], b = [sa * cp, sp, ca * cp], u = cross(b, r); cam.R = [r, u, b]; cam.eye = add(cam.C, b, d);
    const n = .3, F = 60, T = q => -dot(q, cam.C), tr = [T(r), T(u), T(b) - d], ox = 2 * px / w - 1, oy = 1 - 2 * py / h, A = (n + F) / (n - F), B = 2 * n * F / (n - F), kx = 2 * f / w, ky = 2 * f / h, m = cam.m;
    for (let i = 0; i < 4; i++) { const q = [i < 3 ? r[i] : tr[0], i < 3 ? u[i] : tr[1], i < 3 ? b[i] : tr[2]]; m[i * 4] = kx * q[0] - ox * q[2]; m[i * 4 + 1] = ky * q[1] - oy * q[2]; m[i * 4 + 2] = A * q[2] + (i === 3 ? B : 0); m[i * 4 + 3] = -q[2] }
  }
  function proj(x, y, z = 0) { const p = sub([x, y, z], cam.C), q = Math.max(.3, cam.d - dot(p, cam.R[2])); return [cam.px + cam.f * dot(p, cam.R[0]) / q, cam.py - cam.f * dot(p, cam.R[1]) / q, cam.d / q] }
  // where a thumb points, on a plane through `at` facing `n`
  function unproj(sx, sy, at, n) { const [r, u, b] = cam.R, d = add(add([-b[0], -b[1], -b[2]], r, (sx - cam.px) / cam.f), u, (cam.py - sy) / cam.f), t = dot(sub(at, cam.eye), n) / (dot(d, n) || 1e-6); return add(cam.eye, d, t) }

  // ---- shaders ----
  const CLIP = `uniform vec4 uClip;void clip(){if(uClip.w!=0.){float o=distance(gl_FragCoord.xy,uClip.xy)-uClip.z;if(o*uClip.w>0.)discard;}}`;
  const LIGHT = `uniform vec3 uKey,uKeyC,uSky,uGnd,uRim,uEye,uFog;uniform vec2 uFogR;
    vec3 haze(vec3 c,vec3 p){return mix(c,uFog,smoothstep(uFogR.x,uFogR.y,distance(p,uEye))*.85);}`;
  // real shadows: depth seen from the light, read back softly
  const SHADE = `uniform sampler2D uSh;uniform mat4 uSM;uniform vec2 uShK;
    float dep(vec2 p){vec4 c=texture2D(uSh,p);return dot(c,vec4(1.,1./255.,1./65025.,1./16581375.));}
    float shade(vec3 P,vec3 N,float r,float bias){if(uShK.x<.5||P.y<-.003)return 1.;vec3 s=(uSM*vec4(P+N*bias,1.)).xyz*.5+.5;vec2 e=abs(s.xy-.5);if(max(e.x,e.y)>.49)return 1.;
      float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283,o=0.,z=s.z-.0006;vec2 k=vec2(cos(a),sin(a))*r*uShK.y;vec2 j=vec2(-k.y,k.x);
      o+=step(z,dep(s.xy+k*.95));o+=step(z,dep(s.xy-k*.80));o+=step(z,dep(s.xy+j*.65));o+=step(z,dep(s.xy-j*.50));o+=step(z,dep(s.xy+(k+j)*.26));o+=step(z,dep(s.xy-(k+j)*.62));o+=step(z,dep(s.xy+(k-j)*.44));o+=step(z,dep(s.xy-(k-j)*.12));
      return mix(o*.125,1.,smoothstep(.44,.49,max(e.x,e.y)));}`;
  // the jacket is cut to length per pixel, so its shadow has to be cut the same way
  const FDB = `precision highp float;varying vec3 vR;varying vec4 vC;uniform float uKind,uSuit;void main(){float m=vC.a*255.;vec3 q=vec3(abs(vR.x),vR.yz);if(m>89.&&m<90.5&&uKind>1.5&&q.x<.3&&q.y<(uSuit>2.5?.965:uSuit>1.5?.915:uSuit>.5?(q.z>0.&&q.x<.07?.800+11.*pow(.07-q.x,2.):.0):1.035))discard;vec4 c=fract(gl_FragCoord.z*vec4(1.,255.,65025.,16581375.));c-=c.yzww*vec4(1./255.,1./255.,1./255.,0.);gl_FragColor=c;}`;
  const FD = `precision highp float;void main(){vec4 c=fract(gl_FragCoord.z*vec4(1.,255.,65025.,16581375.));c-=c.yzww*vec4(1./255.,1./255.,1./255.,0.);gl_FragColor=c;}`;
  const VB = `attribute vec3 p;attribute vec4 n;attribute vec4 c;attribute vec4 b;attribute vec4 w;attribute vec2 u;attribute vec3 hp,hn;uniform float uEase;uniform mat4 uM;uniform vec4 B[81];uniform float uHi[27];uniform vec4 uFlat;uniform float uFlip;uniform vec4 uMood,uFeel;uniform float uKind;uniform vec4 uShape;
    float sm(float a,float b,float x){return smoothstep(a,b,x);}
    // a living face: x blink, y brow, z mouth corners, w jaw. Worked out on the resting head, so it goes wherever the head goes
    vec3 alive(vec3 q,float m){float man=step(1.5,uKind),ax=abs(q.x),s=q.x<0.?-1.:1.;vec3 e=vec3(ax-(.0305+.005*man),q.y-(1.6227+.0110*man),q.z-.019*man);
      if(m<20.||(m>205.&&m<220.)){float ex=e.x/.0185,op=.0098*max(0.,1.-ex*ex)*uMood.x*sm(-.0005,.0030,e.y)*sm(.0165,.0085,e.y)*step(.05,e.z);q.y-=op;q.z+=op*.20;float ln=max(0.,1.-ex*ex);q.y+=(.0021*uFeel.w-.0012*max(0.,-uMood.y))*ln*sm(-.0005,.0030,e.y)*sm(.0150,.0065,e.y)*step(.05,e.z)*(1.-uMood.x);q.y+=.0030*max(0.,uFeel.y)*ln*sm(.0005,-.0030,e.y)*sm(-.0150,-.0075,e.y)*step(.045,e.z);}
      if(m<20.&&e.z>.045){float b=sm(.0080,.0185,e.y)*sm(.066,.036,e.y)*sm(.058,.040,ax);q.y+=b*(uMood.y*mix(.0074,.0040,sm(.012,.042,ax))+uFeel.x*mix(.0078,-.0030,sm(.010,.036,ax))+uFeel.z*s*.0032*sm(.012,.03,ax));q.x-=s*b*(max(0.,-uMood.y)*.0040+max(0.,uFeel.x)*.0022)*sm(.030,.012,ax);q.z+=b*max(0.,-uMood.y)*.0016*sm(.030,.012,ax);vec2 ck=vec2(ax-(.0365+.004*man),e.y+.0300);float ch=exp(-dot(ck,ck)/(.0135*.0135))*max(0.,max(uFeel.y,uMood.z*.8));q.y+=ch*.0034;q.z+=ch*.0030;q.x+=s*ch*.0014;
        vec3 c=vec3(ax-(.0245+.002*man),q.y-(1.5530-.0060*man),0.);float g=exp(-dot(c,c)/(.0125*.0125)),z1=uMood.z+uFeel.z*s*.62;q.y+=z1*g*mix(.0050,.0074,step(0.,z1));q.x+=s*max(z1,0.)*g*.0072;q.z-=abs(z1)*g*.0026;float md=exp(-ax*ax/(.011*.011))*sm(.0125,.0045,abs(q.y-(1.5560-.0072*man)))*sm(.05,.070,e.z);q.y-=max(uMood.z,0.)*md*.0014;
        float my=1.5640-.0094*man,pr=max(0.,-uMood.w),lp=sm(.024,.014,ax)*sm(.05,.070,e.z)*sm(.013,.005,abs(q.y-my+.001));q.y+=(my-.001-q.y)*lp*pr*.34;q.z-=lp*pr*.0022;float jo=max(0.,uMood.w),lo=sm(my+.0004,my-.0022,q.y)*sm(1.500,1.535,q.y)*sm(.050,.020,ax)*sm(.05,.070,e.z);q.y-=jo*lo*.0062;q.z-=jo*lo*.0014;}
      return q;}
    // the same bones, a different person: x head width, y jaw, z nose, w chin length
    vec3 bones(vec3 q){vec4 sh_=uShape*(1.+.9*step(1.5,uKind));float dy=.0104*step(1.5,uKind),y=q.y-dy,ax=abs(q.x),up=sm(1.49,1.56,y);q.x*=1.+sh_.x*.055*up;
      q.x*=1.+sh_.y*.075*sm(1.590,1.530,y)*sm(1.485,1.505,y)*sm(-.045,.03,q.z);
      float n=sm(1.570,1.578,y)*sm(1.632,1.600,y)*sm(.026,.013,ax)*sm(.080,.096,q.z);q.x*=1.+sh_.z*.20*n;q.z+=sh_.z*.0022*n;
      q.y-=sh_.w*.0055*sm(1.545,1.515,y)*sm(1.490,1.503,y)*sm(.0,.06,q.z);return q;}
    varying vec3 vP,vN,vR,vRN;varying vec4 vC;varying float vA,vH;varying vec2 vU;varying vec3 vT;
    void main(){vU=u;vec3 q=mix(p,hp,uEase)*2.,n_=mix(n.xyz,hn,uEase);vec3 q0=p*2.;if(q.y>1.48){if(uMood!=vec4(0.)||uFeel!=vec4(0.))q=alive(q,c.a*255.);if(uShape!=vec4(0.))q=bones(q);}vec4 r0=vec4(0),r1=vec4(0),r2=vec4(0);float h=0.;
    for(int i=0;i<4;i++){int j=int(b[i]+.5);float k=w[i];r0+=B[j*3]*k;r1+=B[j*3+1]*k;r2+=B[j*3+2]*k;h+=uHi[j]*k;}
    vec4 Q=vec4(q,1);vec3 P=vec3(dot(r0,Q),dot(r1,Q),dot(r2,Q));vec3 N=vec3(dot(r0.xyz,n_),dot(r1.xyz,n_),dot(r2.xyz,n_));
    if(uFlat.w>0.){P.x+=P.y*uFlat.x;P.z+=P.y*uFlat.z;P.y=.004;}if(uFlip<0.){P.y=-P.y;N.y=-N.y;}
    vec3 tg=c.rgb*2.-1.;vT=vec3(dot(r0.xyz,tg),dot(r1.xyz,tg),dot(r2.xyz,tg));if(uFlip<0.)vT.y=-vT.y;vP=P;vN=N;vR=q0;vRN=n.xyz;vC=c;vA=n.w;vH=h;gl_Position=uM*vec4(P,1);}`;
  const FB = `#extension GL_OES_standard_derivatives : enable
precision highp float;varying vec3 vP,vN,vR,vRN;varying vec4 vC;varying float vA,vH;varying vec2 vU;varying vec3 vT;uniform sampler2D uFace,uPaint;uniform vec4 uSolid,uC80,uC90,uHair,uHiC;uniform vec3 uSkin,uCloth;uniform float uGlow,uKind,uAl,uSuit;uniform vec2 uGaze;uniform vec4 uLook,uMood,uFeel;uniform vec3 uIris;${CLIP}${LIGHT}${SHADE}
    float hs(float n){return fract(sin(n*127.1)*43758.5453);}float nz(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(hs(i),hs(i+1.),f);}
    // a drawn line w wide, always smooth at the edge
    float ln(float d,float w){float f=fwidth(d)*.75+.00002;return 1.-smoothstep(w-f,w+f,abs(d));}
    float bump(float x,float c,float w){x=(x-c)/w;return exp(-x*x);}
    // one hairline, shared by the hair (which stops there) and the skin (which darkens into it)
    float strand(vec3 q){float ph=atan(q.x,q.y-1.60);return nz(ph*61.+vR.z*9.+step(0.,vR.x)*7.)*.45+nz(ph*170.+vR.z*14.)*.35+nz(ph*390.+vR.z*20.)*.2;}
    float hairline(vec3 q){float z=q.z;if(uKind>1.5)return mix(mix(1.556,1.614,smoothstep(-.056,-.028,z)),1.704+.010*bump(q.x,.042,.018),smoothstep(.006,.052,z));
      return mix(mix(1.556,1.630,smoothstep(-.052,-.012,z)),1.6935-7.5*q.x*q.x,smoothstep(-.012,.045,z));}
    // 1 on the ear itself, 0 on the scalp behind it
    float ear(vec3 q){float mn=step(1.5,uKind),y=q.y-.0104*mn;float e=smoothstep(1.06,.94,length(vec2((q.z-.002)/.0185,(y-1.596)/.031)))*step(.055,q.x);
      return max(e,smoothstep(.0740,.0752,q.x-.0066*mn)*step(-.05,q.z)*step(q.z,.03)*step(1.55,y)*step(y,1.648));}
    void main(){clip();float m=vC.a*255.;vec3 q=vec3(abs(vR.x),vR.yz);
    // hems are cut per pixel, so every edge is a clean curve
    if(m>60.){
      if(m>119.5&&m<120.5&&uKind<.5&&q.y<1.124&&uSolid.a<.01)discard; // under the sash there is only the sash: folded over, the bodice used to tear through it
      if(m>89.&&m<90.5&&uKind>1.5){if(q.y<(uSuit>2.5?.965:uSuit>1.5?.915:uSuit>.5?(q.z>0.&&q.x<.07?.800+11.*pow(.07-q.x,2.):.0):1.035)&&q.x<.3)discard;}
      else if(m>93.5&&m<94.5){if(uSuit<.5||uSuit>1.5)discard;}
      else if(m>155.&&m<162.){float l=hairline(q)+(strand(q)-.45)*.007;if(q.y<l)discard;if(ear(q)>.5)discard;}
      else if(m>205.&&m<215.){if(fract(vR.x*520.+vR.y*160.)>.72)discard;}
    }
    if(uSolid.a>0.){vec3 N=normalize(vN),E=normalize(uEye-vP);float r=pow(1.-abs(dot(N,E)),1.6);vec3 s=uSolid.rgb*(.72+.5*r);s=mix(s,uHiC.rgb,vH);gl_FragColor=vec4(s,1.)*uSolid.a;return;}
    vec3 N=normalize(vN),E=normalize(uEye-vP);if(!gl_FrontFacing&&m>60.)N=-N;float nv=max(dot(N,E),0.);vec3 a=vC.rgb;float skin=0.,sheen=0.,gl=10.,hair=0.,al=1.,wet=0.,lip=0.;
    if(m<20.){skin=1.;a=texture2D(uFace,vU).rgb;if(uKind<.5&&q.x<.24&&q.y>.79&&q.y<1.06){float tr=smoothstep(.803,.8045,q.y-.05*smoothstep(.10,.02,q.x));a=mix(a,vec3(.33,.13,.24)*uCloth,tr);skin=1.-tr;}if(q.y>1.385&&q.y<1.56&&uKind<1.5){float k=(q.y-1.43)/.125,xs=mix(.012,.055,k),zf=smoothstep(-.02,.015,q.z),ns=smoothstep(1.425,1.445,q.y)*smoothstep(1.55,1.52,q.y)*zf;a*=1.+ns*(.10*bump(q.x,xs,.0055)-.13*bump(q.x,xs-.0125,.0065)-.06*bump(q.x,xs+.012,.007));float yc=1.4275+.10*(q.x-.012),cs=smoothstep(.010,.020,q.x)*smoothstep(.125,.09,q.x)*zf;a*=1.+cs*(.10*bump(q.y,yc,.0045)-.15*bump(q.y,yc+.0125,.0070)-.05*bump(q.y,yc-.012,.006));a*=1.-.16*zf*bump(q.x,0.,.010)*bump(q.y,1.432,.009);}if(q.y>1.49&&q.z>.0){float mn=step(1.5,uKind),fy=q.y-1.50-.0104*mn;float fw=smoothstep(.070,.058,q.x)*smoothstep(.006,.020,fy)*smoothstep(.018,.040,q.z)*smoothstep(.178,.170,fy);
      if(fw>0.){a=mix(a,texture2D(uPaint,vec2((vR.x/.18+.5+mn)*.5,fy/.18)).rgb,fw);{ // skin folds where a face really folds: beside the mouth, between the brows, under the eyes
        float sd=vR.x<0.?-1.:1.,sm1=max(0.,uMood.z+uFeel.z*sd*.62),fu=max(0.,-uMood.y),t=clamp((fy-.050)/.036,0.,1.);
        float nl=mix(.0345,.0185,t*t*(3.-2.*t))+.003*mn;float fo=smoothstep(.044,.056,fy)*smoothstep(.092,.080,fy);a*=1.-fo*bump(q.x,nl,.0042)*.10*sm1;a*=1.+fo*bump(q.x,nl+.0085,.0070)*.07*sm1;
        a*=1.-.13*fu*bump(q.x,.0062,.0026)*smoothstep(.121,.128,fy)*smoothstep(.146,.138,fy);a*=1.-.07*max(0.,uFeel.x)*(bump(fy,.150,.0022)+bump(fy,.157,.0022))*smoothstep(.028,.010,q.x);
        a*=1.-.08*max(0.,uFeel.y)*bump(fy,.1105-.10*abs(q.x-.030),.0016)*smoothstep(.013,.024,q.x)*smoothstep(.052,.042,q.x);a=mix(a,a*vec3(1.05,.95,.94),max(max(0.,uMood.z)*.7,max(0.,uFeel.y)*.4)*bump(q.x,.040,.016)*bump(fy,.094,.014));}
      lip=smoothstep(.20,.32,a.r-a.g)*smoothstep(.030,.024,q.x)*smoothstep(.074,.066,fy)*smoothstep(.036,.042,fy)*(1.-mn*.7);}}if(q.y>1.54&&q.y<1.76){float l=hairline(q),s=strand(q),er=1.-ear(q);if(q.y>l+.012&&er>.99&&!(q.x>.055&&length(vec2((q.z-.002)/.036,(q.y-.0104*step(1.5,uKind)-1.605)/.055))<1.)&&(q.z<.058||q.y>1.652))discard;float k=smoothstep(l-.012,l+.004,q.y+(s-.5)*.011)*er;a=mix(a,uHair.rgb*1.15,k*.94);skin=1.-k;}if(q.y>1.5&&q.y<1.70){float mn=step(1.5,uKind),y=q.y-.0104*mn;
        // uLook: x beard, y years, z lip colour, w brow weight
        if(uLook.x>0.){float ed=smoothstep(1.584,1.560,y+.10*max(0.,.052-q.x)*step(.026,q.x)-.018*smoothstep(.045,.066,q.x))*smoothstep(1.499,1.520,y)*smoothstep(-.012,.02,q.z)*(1.-lip*2.5);ed=max(ed,smoothstep(.0195,.015,q.x)*smoothstep(1.5795,1.574,y)*smoothstep(1.5635,1.5675,y)*step(.08,q.z));ed*=1.-.7*bump(q.x,.0,.010)*bump(y,1.538,.0045)*0.;float gr=nz(vR.x*2600.+nz(vR.y*900.)*9.)*nz(vR.y*2100.+nz(vR.x*1300.)*5.);a=mix(a,uHair.rgb*1.25,clamp(ed,0.,1.)*uLook.x*(.30+.75*gr));}
        if(uLook.y>0.){float nf=max(0.,1.5815-y);float f=.42*bump(q.x,.0200+.52*nf-5.*nf*nf,.0030)*smoothstep(1.553,1.562,y)*smoothstep(1.584,1.578,y);f+=.8*bump(y,1.6085-.16*abs(q.x-.030),.0010)*bump(q.x,.030,.013);f+=.6*(bump(y,1.665,.0008)+bump(y,1.6735,.0008)+.6*bump(y,1.681,.0008))*smoothstep(.042,.015,q.x);f+=.55*(bump(y,1.6225+.5*(q.x-.049),.0007)+bump(y,1.6225-.45*(q.x-.049),.0007)+bump(y,1.6225,.0007))*smoothstep(.048,.0505,q.x)*smoothstep(.060,.055,q.x);f+=.26*bump(q.x,.0275+.10*(1.552-y),.0026)*smoothstep(1.552,1.546,y)*smoothstep(1.531,1.538,y);a*=1.-vec3(.26,.32,.32)*uLook.y*min(f,1.)*step(.02,q.z);}
        if(uLook.z>0.)a=mix(a,a*vec3(.92,.60,.66),lip*uLook.z);}
      }
    else if(m<60.){float g=pow(1.-nv,1.35);a=mix(vec3(.90,.62,.56),vec3(.98,.80,.73),g);al=(.24+.50*g)*uAl;sheen=.12;}
    else if(m<84.){sheen=.05;}
    else if(m<88.){if(uC80.a>0.)a=uC80.rgb;sheen=.03;if(q.x>.1&&q.y>.2)a*=1.-.28*ln(q.z+.006,.0009);}
    else if(m<96.){if(uC90.a>0.)a=uC90.rgb;float g=.030+.030*smoothstep(1.16,1.40,q.y)+.030*smoothstep(1.06,.90,q.y);if(uKind<1.5&&q.z>0.&&m<90.5){g=q.y<1.05?mix(.115,.100,(q.y-.92)/.13):q.y<1.15?mix(.100,.080,(q.y-1.05)*10.):q.y<1.25?mix(.080,.072,(q.y-1.15)*10.):q.y<1.35?mix(.072,.063,(q.y-1.25)*10.):.063;float e=q.x-g;a*=1.+.35*ln(e-.022,.0008);float by=min(min(abs(q.y-1.326),abs(q.y-1.238)),min(min(abs(q.y-1.152),abs(q.y-1.070)),abs(q.y-1.000)));float bt=length(vec2(e-.011,by));if(q.y<.955)a*=1.+.3*ln(q.y-.948,.0008);if(vR.x<0.)a=mix(a,vec3(.86,.66,.40),ln(bt,.0036));}
      if(m>92.5&&m<93.5&&uKind<1.5){float ex=abs(vU.x-.5)*2.,lo=1.-vU.y;a*=1.20;a*=1.+.5*max(ln(ex-.86,.03),ln(lo-.14,.05)*step(ex,.86));a*=1.-.35*smoothstep(.12,.0,vU.y);a=mix(a,vec3(.86,.66,.40),1.-smoothstep(.10,.14,length(vec2(ex*1.1,(vU.y-.66)*1.3))));}if(m>93.5&&m<94.5)a=vec3(.42,.12,.16)*(.86+.22*step(.5,fract((q.x*sign(vR.x)+q.y)*70.)));if(uKind>1.5&&(m>91.5&&m<92.5||m>94.5))a=uSuit<1.5?vec3(.90,.86,.84):uSuit<2.5?vec3(.86,.78,.68):uC90.rgb*1.3;
      if(uKind>1.5&&m<90.5&&q.x<.2){float v=max(0.,(q.y-1.10)*.235),f=step(0.,q.z);
        if(uSuit>.5&&uSuit<1.5){if(f>0.&&q.x<v){a=vec3(.90,.86,.84);if(q.x<.0135+.012*smoothstep(1.40,1.12,q.y))a=vec3(.42,.12,.16)*(.86+.22*step(.5,fract((q.x*sign(vR.x)+q.y)*70.)));else if(q.y>1.405)a*=.94;}else if(f>0.&&q.y>1.10){float lw=q.y<1.352?.050*clamp((q.y-1.10)/.20,0.,1.):q.y<1.364?.022+.028*(1.364-q.y)/.012:.040-.25*max(0.,q.y-1.372),e=q.x-v-lw;if(e<0.){a*=1.22;a*=1.-.5*ln(q.y-1.364+.12*(q.x-v-.02),.0011)*step(.0,q.x-v);}a*=1.-.55*ln(e,.0011);a*=1.-.30*smoothstep(.012,.0,e)*step(0.,e);}if(f>0.&&abs(q.x-v)<.0016)a*=.5;if(f>0.&&q.y<1.10&&abs(vR.x+.014)<.0011)a*=.5;if(f>0.){float bt=min(length(vec2(vR.x,q.y-1.075)),length(vec2(vR.x,q.y-.960)));if(bt<.0068)a*=.45+.5*smoothstep(.0045,.006,bt);a*=1.-.35*ln(q.y-1.005,.0012)*step(.075,q.x)*step(q.x,.150);if(vR.x>0.){float pk=abs(q.y-1.300-.10*(q.x-.09));if(abs(q.x-.098)<.026){a*=pk<.0055?1.16:1.;a*=1.-.35*ln(pk-.0055,.0010);}}}}
        else if(uSuit>1.5&&uSuit<2.5){float g=.040+.030*smoothstep(1.05,1.42,q.y);if(f>0.&&(q.x<g||(q.y>1.436&&q.x<.075)))a=vec3(.86,.78,.68);else if(f>0.&&q.x<g+.004)a*=.55;else if(f>0.&&abs(q.x-g-.030)<.0014&&q.y>1.18)a*=.6;}
        else if(uSuit>2.5){if(f>0.)a=mix(a,vec3(.80,.58,.34),ln(q.x-.018,.0020));if(f>0.&&q.x<.016&&q.y>1.31)a=vec3(.90,.82,.78);if(f>0.)a*=1.+.4*ln(q.x-.075-.02*sin((q.y-1.)*7.),.0009);if(q.y<.965)a*=1.25;}}
      if(uKind>1.5&&uSuit<.5&&q.x<.0022&&q.z>0.)a*=.7;if(q.y>1.2)a*=1.-.22*ln(q.x-.166,.0011);sheen=.06;}
    else if(m<125.){a*=uCloth;sheen=.30;if(q.z>0.)a*=1.-.26*max(ln(q.x-.050-.03*sin((q.y-1.0)*6.),.0008),ln(q.x,.0008));}
    else if(m<132.){a*=mix(vec3(1.),uCloth,.4);sheen=.42;}
    else if(m<140.){sheen=.55;gl=18.;}
    else if(m<185.){hair=1.;a=uHair.rgb*(m>163.5&&m<165.5?1.8:1.);}
    else if(m<205.){vec2 e=(vU-.5)*2.-uGaze;float d=length(e);float ir=smoothstep(.505,.455,d);vec3 ic=mix(uIris*.62,uIris,smoothstep(.10,.42,d));ic=mix(ic,vec3(.07,.04,.04),smoothstep(.36,.50,d));ic*=.80+.45*nz(atan(e.y,e.x)*9.)*smoothstep(.46,.2,d);ic=mix(ic,vec3(.015),smoothstep(.20,.16,d));ic*=1.-.55*smoothstep(-.05,.45,e.y);a=mix(vec3(.93,.88,.85)*(.80-.42*smoothstep(-.1,.55,e.y)-.22*smoothstep(.45,.9,abs(e.x))),ic,ir);wet=1.;a=mix(a,vec3(1.7),smoothstep(.085,.055,length(e-vec2(-.13,.17))));a+=.10*smoothstep(.07,.0,length(e-vec2(.14,-.16)));}
    else if(m<220.){a=vec3(.09,.05,.06);}
    else if(m<245.)sheen=.30;else{sheen=1.;gl=26.;}
    if(m>240.5&&m<241.5&&(uLook.y>.7||uSuit>8.)&&uKind<1.5){a=vec3(.80,.545,.43);skin=1.;sheen=0.;} // the ballet mistress has never worn gloves
    if(skin>0.)a*=mix(vec3(1.),uSkin,skin);
    a*=a;float ndl=dot(N,uKey),ao=.35+.65*vA;
    float shw=shade(vP,N,.011,.013);vec3 shc=mix(vec3(shw),vec3(smoothstep(0.,.72,shw),smoothstep(.04,.9,shw),smoothstep(.08,1.,shw)),skin);vec3 dc=vec3(smoothstep(-.18,1.,ndl));vec3 ds=vec3(smoothstep(-.60,.96,ndl),smoothstep(-.38,.98,ndl),smoothstep(-.28,1.,ndl));vec3 d=mix(dc,ds,skin)*shc;
    vec3 amb=mix(uGnd,uSky,N.y*.5+.5)*mix(vec3(ao),vec3(pow(ao,.6),ao,ao),skin);vec3 col=a*(uKeyC*d*(.55+.45*ao)+amb);
    vec3 Hh=normalize(uKey+E);float sp=max(dot(N,Hh),0.)*(.25+.75*shw)*mix(1.,smoothstep(.0,.45,nv)*.25+.75,skin);col+=skin*(uKeyC*(.045*pow(sp,8.)+.11*pow(sp,38.)+lip*.16*pow(sp,30.)))*ao;col+=sheen*uKeyC*(a*.9+.06)*pow(sp,gl)*.8;col+=wet*uKeyC*pow(sp,90.)*.8;
    if(hair>0.){float lk=step(163.,m),ph=atan(vR.x,vR.y-1.60)+vR.z*.25;vec3 T=normalize(mix(cross(N,cross(vec3(0,1,0),N))+vec3(.0001),vT,lk));
      float c1=mix(ph*60.,vU.x*13.+vU.y*97.,lk),c2=mix(ph*150.,vU.x*34.+vU.y*211.,lk),st=(nz(c1)+nz(c2)*.8)/.9-1.,id=mix(0.,hs(floor(vU.y*997.))-.5,lk);
      vec3 Tp=normalize(T+N*(.06+st*.09+id*.10)),Ts=normalize(T+N*(-.16+st*.12+id*.10));float t1=dot(Tp,Hh),t2=dot(Ts,Hh);float s1=pow(sqrt(max(0.,1.-t1*t1)),70.),s2=pow(sqrt(max(0.,1.-t2*t2)),16.);float lit=smoothstep(-.35,.6,ndl)*(.3+.7*shw),tl=sqrt(max(0.,1.-pow(dot(T,uKey),2.)));
      float dep=mix(1.,.62+.38*smoothstep(0.,.55,nv),lk);vec3 hc=a*(1.+.55*id)*(.72+.48*st);col=(hc*(uKeyC*(.35*d+.55*tl*lit)+amb)+uKeyC*(vec3(.34,.24,.19)*s1*.30+uHair.rgb*uHair.rgb*7.*s2*.42)*lit*(.65+.6*st))*dep;}
    float rim=pow(1.-nv,mix(4.2,5.5,skin))*(.35+.65*smoothstep(-.5,.7,N.y))*smoothstep(-.2,.6,-dot(N,vec3(uKey.x,0,uKey.z))+.35);if(m>84.5&&m<85.5&&uKind>1.5)rim*=1.-smoothstep(.10,.06,q.x)*smoothstep(.68,.74,q.y)*smoothstep(.95,.90,q.y);col+=uRim*rim*(.46-.22*skin)*ao*mix(smoothstep(.0,.8,vA),1.,skin)*mix(1.,smoothstep(-.35,.25,N.y),skin);
    col=haze(col,vP);col=mix(col,uHiC.rgb*uHiC.rgb,vH*uHiC.a*(.30+.55*pow(1.-nv,1.2)));gl_FragColor=vec4(sqrt(max(col,0.))*al,al)*uGlow;}`;
  const VR = `attribute vec3 p;attribute vec3 n;attribute vec4 c;uniform mat4 uM;uniform vec3 uO;uniform float uFlip;varying vec3 vP,vN;varying vec4 vC;void main(){vec3 q=p+uO;vec3 N=n;if(uFlip<0.){q.y=-q.y;N.y=-N.y;}vP=q;vN=N;vC=c;gl_Position=uM*vec4(q,1);}`;
  const FR = `precision highp float;varying vec3 vP,vN;varying vec4 vC;uniform vec3 uHer,uPool,uShC;uniform float uAlpha,uKind,uTime;${CLIP}${LIGHT}${SHADE}
    void main(){clip();vec3 N=normalize(vN),E=normalize(uEye-vP);vec3 a=vC.rgb;a*=a;
    if(uKind>3.5){float g=vC.a*uAlpha;gl_FragColor=vec4(vC.rgb*g,0.);return;}
    if(uKind>1.5&&uKind<2.5){if(dot(N,E)<0.)N=-N;float nv=abs(dot(N,E)),f=pow(1.-nv,1.5),d=smoothstep(-.55,1.,dot(N,uKey)),t=smoothstep(-.2,1.,-dot(N,uKey));d*=mix(.45,1.,shade(vP,N,.018,.03+.06*(1.-clamp(dot(N,uKey),0.,1.))));vec3 col=a*(uKeyC*(d+.35*t)+mix(uGnd,uSky,N.y*.5+.5)*1.1)+a*uRim*f*.5;float al=clamp(vC.a*uAlpha*(1.+f*1.1),0.,.97);gl_FragColor=vec4(sqrt(haze(col,vP))*al,al);return;}
    if(uKind>2.5){float st=.6*sin(vC.a*19.+vC.r*70.)+.4*sin(vC.a*43.+vC.r*190.);float t=dot(N,normalize(uKey+E+vec3(0,.3,0)))+st*.06;float d=smoothstep(-.4,1.,dot(N,uKey));vec3 col=a*(uKeyC*d+mix(uGnd,uSky,N.y*.5+.5))*(.8+.3*st)+uKeyC*vec3(.34,.20,.15)*pow(max(t,0.),20.)*.5+uRim*pow(1.-max(dot(N,E),0.),3.)*.35;gl_FragColor=vec4(sqrt(haze(col,vP)),1.);return;}
    float e=vC.a;float d=smoothstep(-.3,1.,dot(N,uKey));vec3 col=a*(uKeyC*d*.8+mix(uGnd,uSky,N.y*.5+.5));
    if(uKind>.5){float g=length((vP.xz-uHer.xz)*vec2(1.,1.25));col=a*(uSky*1.05)+a*uPool*exp(-g*g*.32)*1.5;vec3 h=normalize(uKey+E);col+=uPool*.12*pow(max(dot(N,h),0.),24.);
      vec2 q=vec2(vP.x*1.15,vP.z*4.);float ln=smoothstep(.035,.0,abs(fract(q.y)-.5)-.47)*0.+.0;float s=fract(vP.z*3.2);float pl=smoothstep(.0,.03,s)*smoothstep(1.,.97,s);col*=mix(.80,1.,pl);
      if(uShK.x>.5){float sw=shade(vP,N,.034,.004);sw=mix(sw,shade(vP,N,.010,.004),.45);col*=mix(uShC,vec3(1.),sw);}float fr=pow(1.-max(dot(N,E),0.),2.5);gl_FragColor=vec4(sqrt(haze(col,vP)),1.)*1.;float al=mix(.84,.62,fr);gl_FragColor=vec4(gl_FragColor.rgb*al,al);return;}
    float hd=distance(vP.xz,uHer.xz);col+=a*uPool*.35*exp(-hd*hd*.1);col=mix(col,a*1.25,e);gl_FragColor=vec4(sqrt(mix(haze(col,vP),col,e*.8)),1.);}`;
  const VS = `attribute vec2 p;varying vec2 u;void main(){u=p;gl_Position=vec4(p,.9999,1);}`;
  const FS = `precision highp float;varying vec2 u;uniform vec3 uA,uB2,uC2;${CLIP}void main(){clip();float t=u.y*.5+.5;gl_FragColor=vec4(t<.5?mix(uA,uB2,t*2.):mix(uB2,uC2,t*2.-1.),1.);}`;
  function prog(v, f, at) {
    const P = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); gl.attachShader(P, o) }
    at.forEach((a, i) => gl.bindAttribLocation(P, i, a)); gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(P));
    const u = {}; for (let i = 0, n = gl.getProgramParameter(P, gl.ACTIVE_UNIFORMS); i < n; i++) { const k = gl.getActiveUniform(P, i).name.replace('[0]', ''); u[k] = gl.getUniformLocation(P, k) } return { P, u };
  }
  let PB, PR, PS, face, paint, quad; const M = {};
  const bytes = s => s instanceof Uint8Array ? s : Uint8Array.from(atob(s), q => q.charCodeAt(0));
  // ---- unpacking: columns of small steps, deflated. Older phones have no built-in inflate, so there is a plain one ----
  function inflate(src) {
    let p = 2, bb = 0, bn = 0, out = new Uint8Array(src.length * 6), n = 0; const need = k => { if (n + k > out.length) { const o = new Uint8Array(Math.max(out.length * 2, n + k)); o.set(out); out = o } };
    const bits = k => { while (bn < k) { bb |= src[p++] << bn; bn += 8 } const v = bb & ((1 << k) - 1); bb >>>= k; bn -= k; return v };
    const tree = L => { const c = new Uint16Array(16), o = new Uint16Array(16), s = new Uint16Array(L.length); for (const l of L) c[l]++; c[0] = 0; for (let i = 1; i < 16; i++) o[i] = o[i - 1] + c[i - 1]; L.forEach((l, i) => { if (l) s[o[l]++] = i }); return { c, s } };
    const sym = t => { let code = 0, first = 0, i = 0; for (let l = 1; l < 16; l++) { code |= bits(1); const c = t.c[l]; if (code - c < first) return t.s[i + code - first]; i += c; first = (first + c) << 1; code <<= 1 } throw Error('inflate') };
    const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LX = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0], DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], DX = DB.map((_, i) => Math.max(0, (i >> 1) - 1));
    for (let last = 0; !last;) {
      last = bits(1); const type = bits(2); if (!type) { bb = bn = 0; const l = src[p] | src[p + 1] << 8; p += 4; need(l); out.set(src.subarray(p, p + l), n); n += l; p += l; continue }
      let lt, dt; if (type === 1) { const L = Array(288); for (let i = 0; i < 288; i++) L[i] = i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8; lt = tree(L); dt = tree(Array(30).fill(5)) }
      else { const a = bits(5) + 257, b = bits(5) + 1, c = bits(4) + 4, C = Array(19).fill(0), O = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]; for (let i = 0; i < c; i++) C[O[i]] = bits(3); const ct = tree(C), L = []; while (L.length < a + b) { const s = sym(ct); if (s < 16) L.push(s); else { const v = s === 16 ? L[L.length - 1] : 0; let r = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7); while (r--) L.push(v) } } lt = tree(L.slice(0, a)); dt = tree(L.slice(a)) }
      for (; ;) { const s = sym(lt); if (s < 256) { need(1); out[n++] = s } else if (s === 256) break; else { const l = LB[s - 257] + bits(LX[s - 257]), e = sym(dt), d = DB[e] + bits(DX[e]); need(l); for (let i = 0; i < l; i++, n++) out[n] = out[n - d] } }
    }
    return out.subarray(0, n);
  }
  const deflated = async u => typeof DecompressionStream === 'undefined' ? inflate(u) : new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
  async function open1(s, w) {
    const d = await deflated(bytes(s)), n = d.length / w, o = new Uint8Array(d.length);
    if (w !== 4) { for (let c = 0; c < w; c++) { let a = 0; for (let r = 0, i = c * n; r < n; r++, i++) { a = (a + d[i]) & 255; o[r * w + c] = a } } return o }
    const u = new Uint32Array(o.buffer); let a = 0; for (let r = 0; r < n; r++) { a = (a + (d[r] | d[r + n] << 8 | d[r + 2 * n] << 16 | d[r + 3 * n] << 24)) | 0; u[r] = a } return o;
  }
  async function unpack(tell) {
    const J = []; let done = 0; for (const T of [BODY, WEAR]) for (const k in T) { const q = T[k], put = (o, f, w) => J.push(open1(o[f], w).then(r => { o[f] = r; tell && tell(++done / J.length) })); if (q.v instanceof Uint8Array) continue; put(q, 'v', 28); if (q.h) put(q, 'h', 12); if (typeof q.i === 'string') put(q, 'i', 4); else for (const f in q.i) put(q.i, f, 4) }
    await Promise.all(J);
  }
  function buf(t, d, u) { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, u || gl.STATIC_DRAW); return b }

  // ---- bones: two dozen joints from her thirteen points, with half-joints so skin folds instead of snapping ----
  const BI = {}; BONES.forEach((k, i) => BI[k] = i); const SH = .155, HP = .088, HY = .915, CY = 1.375;
  const frame = (o, x, y, z, r) => ({ o, x, y, z, r }); // maps rest axes x,y,z to these, rest point r to o
  const ortho = (a, h) => norm(sub(h, a.map(q => q * dot(a, h))));
  const half = (A, B, o, r) => { const y = norm(add(A.y, B.y)), z = ortho(y, add(A.z, B.z)); return frame(o, cross(y, z), y, z, r) };
  const ortho1 = (a, h) => { const d = dot(a, h); return h.map((q, i) => q - a[i] * d) };
  // the shortest way to swing direction a onto b, as a function that carries anything else along
  const swing = (a, b) => { const c = dot(a, b), v = cross(a, b), r = 1 / Math.max(1e-4, 1 + c); return p => { const x = cross(v, p), d = dot(v, p) * r; return [p[0] * c + x[0] + v[0] * d, p[1] * c + x[1] + v[1] * d, p[2] * c + x[2] + v[2] * d] } };
  // other people are solid. A body as a few round shapes, and how far a point has sunk into them
  const trunkOf = P => { const z = P.z || 0, a = [P.pel.x, P.pel.y, z], b = [P.ch.x, P.ch.y, z], h = [P.hd.x, P.hd.y, z]; return [{ a, b, r: .128 }, { a: h, b: h, r: .098 }] };
  const solidOf = sk => { const J = sk.J; return [{ a: J.pel, b: J.ch, r: .128 }, { a: J.hd, b: J.hd, r: .098 }, ...['N', 'F'].flatMap(k => [{ a: J['q' + k], b: J['k' + k], r: .066, leg: 1 }, { a: J['k' + k], b: J['a' + k], r: .046, leg: 1 }])] };
  const sunk = (q, c, r) => { const v = sub(c.b, c.a), u = cl(dot(sub(q, c.a), v) / Math.max(1e-6, dot(v, v)), 0, 1), w = sub(q, add(c.a, v, u)); return [c.r + r - len(w), w] };
  // her own legs are as solid to her arms as anyone else's: look first, and only if an arm is in a leg solve it again round them
  function skeleton(P, ex = {}) {
    const keep = ex.keep; if (keep) { // keep: { dt } remembered by whoever draws this person
      const dt = Math.min(.05, ex.dt || 1 / 60), q = keep.at, fresh = !keep.N || !q || Math.hypot(P.pel.x - q[0], P.pel.y - q[1]) > .6; if (!fresh && (P.dir || 1) !== q[2] && keep.mem) keep.mem = { N: keep.mem.F, F: keep.mem.N }; /* same arms, other names */ ex = { ...ex, mem: fresh ? null : keep.mem, kh: 1 - Math.exp(-dt * 14), kp: 1 - Math.exp(-dt * 11), mp: 7 * dt, dts: dt }; keep.at = [P.pel.x, P.pel.y, P.dir || 1] }
    const done = s => { if (keep) { keep.mem = s.mem; keep.N = 1 } return s };
    let s = bodyOf(P, ex); if (ex.limb || P.lie) return done(s);
    for (let go = 0; go < 2; go++) {
      const J = s.J, L = ['N', 'F'].flatMap(k => [{ a: mix(J['q' + k], J['k' + k], .28), b: J['k' + k], r: .060 }, { a: J['k' + k], b: J['a' + k], r: .042 }]); let m = 0;
      for (const k of ['N', 'F']) for (const c of L) for (const u of [.2, .45, .7, 1]) m = Math.max(m, sunk(mix(J['e' + k], J['h' + k], u), c, u < 1 ? .030 : .022)[0]);
      if (m < .003) break; s = bodyOf(P, { ...ex, limb: L }) } return done(s);
  }
  function bodyOf(P, ex = {}) {
    const mem = {}; const solid = ex.clear && ex.clear.length ? ex.clear.map(c => P.z ? { ...c, a: add(c.a, [0, 0, -1], P.z), b: add(c.b, [0, 0, -1], P.z) } : c) : null, body_ = [...(solid || []).filter(c => !c.leg), ...(ex.limb || []).map(c => P.z ? { ...c, a: add(c.a, [0, 0, -1], P.z), b: add(c.b, [0, 0, -1], P.z) } : c)], arms = body_.length > 0, inside = (q, r, L) => { let m = 0; for (const c of L) m = Math.max(m, sunk(q, c, r)[0]); return m };
    const dir = P.dir || 1, w = ex.world || 0, yw = (P.yaw || 0), open = (ex.open == null ? 1 : ex.open) * Math.cos(yw) /* open to the house, whichever way she is going round */, rear = q => { const x = (q.x - P.ch.x) * dir, y = q.y - P.ch.y; return cl((-(x * Math.cos(P.R) - y * Math.sin(P.R)) / .28 - .30) * 1.5, 0, 1) }, Yc = (w ? .30 : .46) * open + cl(rear(P.eN) * .85 - rear(P.eF) * 1.0, -1.0, .85) - (P.tw || 0) * 1.15, // an arm goes back because the chest opens to let it
      Yp = (w ? .22 : .26) * open + cl(rear(P.eN) * .30 - rear(P.eF) * .35, -.35, .30) - (P.tw || 0) * .55, Yh = (w ? .34 : .42) * open, c0 = Math.cos(yw), s0 = Math.sin(yw), px = P.pel.x;
    const spin = q => { if (!yw) return q; const x = q[0] - px, z = q[2]; return [px + x * c0 + z * s0, q[1], z * c0 - x * s0] };
    const F = (lean, y) => { const u = [Math.sin(lean) * dir, Math.cos(lean), 0], f0 = [Math.cos(lean) * dir, -Math.sin(lean), 0], n = [0, 0, 1], f = add(f0.map(q => q * Math.cos(y)), n, Math.sin(y)); return { up: u, f, side: cross(u, f) } };
    const an = (a, b) => Math.atan2((b.x - a.x) * dir, a.y - b.y), th = [an(P.pel, P.kN), an(P.pel, P.kF)].map(q => Sim.wrap(q + P.R)), back = Math.max(0, -Math.min(...th) - .3), hi = Math.max(0, Math.max(...th) - .9), sq = cl((.86 - P.pel.y) * 1.2, 0, .5) * (ex.air ? 0 : 1);
    // weight: it goes onto one leg, that hip rises, the shoulders answer. A raised leg takes its hip up with it (measured from photographs, see docs/BIBLE.md)
    const near0 = 1, hiN = ss(.75, 1.9, Math.abs(th[0])), hiF = ss(.75, 1.9, Math.abs(th[1])), onN = ex.air ? 0 : cl((P.aF.y - P.aN.y) / .22, -1, 1), cas = ex.air ? 0 : (ex.wt == null ? .35 : ex.wt) * (1 - Math.abs(onN)) * Math.cos(yw), rollP = .38 * (hiN - hiF) + .085 * (cas + onN * .35 * (1 - Math.max(hiN, hiF))), rollC = .15 * (hiN - hiF) - .085 * (cas + onN * .35 * (1 - Math.max(hiN, hiF))), sz = .048 * (cas + onN), roll = (q, a) => { const u = q.up, s = q.side, c = Math.cos(a), i = Math.sin(a) * dir; return { f: q.f, up: add(u.map(v => v * c), s, i), side: add(s.map(v => v * c), u, -i) } };
    const br = ex.breath || 0, tp = P.R + cl(back * .34 - hi * .26 + sq * .25, -.4, .5), tc = P.R - cl(back * .34, 0, .42) + hi * (w ? -.20 : -.06) + (w ? .10 : -.05) - br * .02, p = roll(F(tp, Yp), rollP), c = roll(F(tc, Yc), rollC), pel = [P.pel.x, P.pel.y, sz], ch = [P.ch.x, P.ch.y, sz * .8], hd = [P.hd.x, P.hd.y, sz * .85], O = {};
    const body = (q, o, r) => frame(spin(o), spin(add(q.side, [px, 0, 0])).map((v, i) => i ? v : v - px), rot(q.up), rot(q.f), r); function rot(v) { return yw ? [v[0] * c0 + v[2] * s0, v[1], v[2] * c0 - v[0] * s0] : v }
    O.pelvis = body(p, pel, [0, HY, 0]); O.chest = body({ ...c, f: c.f.map(v => v * (1 + .016 * br)) }, ch, [0, CY, 0]); // the ribs open and close
    const L = len(sub(ch, pel)) * 1.05, t = .42, h = (a, b, m, n) => a * (2 * t ** 3 - 3 * t * t + 1) + m * (t ** 3 - 2 * t * t + t) + b * (-2 * t ** 3 + 3 * t * t) + n * (t ** 3 - t * t), so = pel.map((a, i) => h(a, ch[i], p.up[i] * L, c.up[i] * L)), sm = half(O.pelvis, O.chest, spin(so), [0, lerp(HY, CY, t), 0]); O.spine = sm;
    let hr = P.HR - (w ? .10 : .30) * cl(back / .9, 0, 1) - (w ? 0 : .06), yh = Yh; // an arabesque looks up and out over the hand, never at the floor
    if (ex.eye) { const a = ex.eye[0] - hd[0], b = ex.eye[2] - hd[2] - (P.z || 0), x = a * c0 - b * s0, z = b * c0 + a * s0, y = ex.eye[1] - hd[1] - .05, yt = Math.atan2(z, x * dir); if (Math.abs(yt) < 1.9) yh += cl(yt - Yh, -.55, .75) * .5; hr += cl(-Math.atan2(y, Math.max(.25, Math.hypot(x, z))) - hr, -.55, .50) * .5 }
    const he = F(hr + (ex.nod || 0), yh); if (ex.turn) { const f0 = he.f, s0_ = he.side, c = Math.cos(ex.turn), i = Math.sin(ex.turn); he.f = add(f0.map(q => q * c), s0_, i); he.side = cross(he.up, he.f) } if (ex.tilt) { const u0 = he.up, a = ex.tilt * .55; for (let i = 0; i < 3; i++) hd[i] += he.side[i] * .25 * Math.sin(a) - u0[i] * .25 * (1 - Math.cos(a)); /* the neck leans with the head, it does not slide off */ he.up = add(u0.map(q => q * Math.cos(ex.tilt)), he.side, Math.sin(ex.tilt)); he.side = cross(he.up, he.f) } const nd = norm(sub(hd, ch)); O.head = body(he, add(hd, he.f, w > 1 ? .006 : .002), [0, 1.625, .0]); { const ny = rot(nd), nz = ortho(ny, add(O.chest.z, O.head.z)); O.neck = frame(spin(add(ch, nd, .075)), cross(ny, nz), ny, nz, [0, 1.45, -.008]) }
    const J = { pel: spin(pel), ch: spin(ch), hd: spin(hd) }, Rn = dir > 0 ? 'R' : 'L';
    const zo = P.z || 0; for (const [k, near] of [['N', 1], ['F', -1]]) {
      const S = near > 0 ? Rn : Rn === 'R' ? 'L' : 'R', sg = S === 'L' ? 1 : -1;
      // arm: real bone lengths, a shoulder that slides to help a long reach, and an elbow that only goes where an elbow can
      const ab = (P.ab || [0, 0, 0, 0]), s0_ = add(ch, c.side, SH * sg), e2 = P['e' + k], h2 = P['h' + k], ta = Math.tan(ab[near > 0 ? 2 : 3]), dE = Math.hypot(e2.x - ch[0], e2.y - ch[1]), dH = Math.hypot(h2.x - ch[0], h2.y - ch[1]);
      const rise = ss(.05, .5, h2.y - ch[1]) * .06, off = sub(s0_, ch), E = [e2.x + off[0] * .62, e2.y + off[1] * .6, near * (.165 + rise + ta * dE + .04 * ss(1.30, 1.12, e2.y - P.pel.y + HY))], // an arm that hangs goes round the hip, not through it: the closer it hangs to the side, the wider it is carried
        hang = (y, x) => ss(1.48, .98, y - P.pel.y + HY) * ss(.50, .78, y - P.pel.y + HY) * ss(.72, .22, Math.abs(x)), ux = (q, y) => q - (pel[0] + (ch[0] - pel[0]) * cl((y - pel[1]) / Math.max(.2, ch[1] - pel[1]), -.6, 1)), wide = w ? .232 : .238, Hh = [h2.x + off[0] * .22, h2.y + off[1] * .2, near * Math.max(.085 + ta * dH, lerp(0, wide, hang(h2.y, ux(h2.x, h2.y)))) + sz * .5];
      const sh = spin(s0_), g = ex.grab && ex.grab[k], el0 = spin(E); let ha = g ? [g[0], g[1], g[2] - zo] : spin(Hh); const raw = spin(Hh), M0 = ex.mem && ex.mem[k];
      const C = O.chest, cx = norm(C.x), cy = C.y, cz = norm(C.z), T0 = J.pel, T1 = J.ch, tv = sub(T1, T0), out = (q, r) => { const u = cl(dot(sub(q, T0), tv) / dot(tv, tv), 0, 1), w = sub(q, add(T0, tv, u)); return [r - len(w), norm(w)] };
      const socket = ha => { { const v = sub(ha, sh), l = len(v), u = norm(v), c = -dot(u, cx) * sg, far = ss(.20, .36, l); // nor straight across the chest: a long arm passes in front of her instead
          if (c > .50 && far > 0) { const nc = .50 + (c - .50) * .25, y = dot(u, cy), z = dot(u, cz), r = Math.hypot(y, z) || 1, k = Math.sqrt(1 - nc * nc) / r; ha = mix(ha, add(add(add(sh, cx, -sg * nc * l), cy, y * k * l), cz, z * k * l), far) } }
        // a shoulder will not go straight back: past about 45 degrees the arm has to swing out to the side
        const v = sub(ha, sh), l = len(v), u = norm(v), b = -dot(u, cz), m = ss(.58, .92, b); if (m > 0) { const y = dot(u, cy), nb = Math.min(b, .60 + (b - .60) * .25), n = Math.hypot(y, nb), s = n < 1 ? Math.sqrt(1 - n * n) : 0; return mix(ha, add(add(add(sh, cx, s * sg * l), cy, y * l), cz, -nb * l), m) } return ha }; if (!g) ha = socket(ha);
      if (ex.hands && ex.hw > .01) ha = mix(ha, ex.hands === 'knees' ? spin([P['k' + k].x - .02 * dir, P['k' + k].y + .085, near * .115]) : ex.hands === 'ankle' ? spin([P.aN.x - .02 * near * dir + .045 * dir, P.aN.y + .075 + .02 * near, .075 + near * .045]) : (h => place(h[1] < 1.1 ? O.pelvis : C, h))(ex.hands[S === 'R' ? 0 : 1]), ex.hw); // hands with a place to be: folded, on the heart, in a pocket
      { const [d, n] = out(ha, .125); if (d > 0 && !g && !(ex.hands && ex.pocket)) ha = add(ha, n, d) }
      if (arms && !g) for (let i = 0; i < 8; i++) { const d = inside(ha, .034, body_); if (d < .002) break; const b = sub(sh, ha), l = len(b); if (l < .2) break; ha = add(ha, b, Math.min(1, d * 1.05 / l)) } // a fist lands on a chest, not in it
      let sk_ = null, el, d1, d2, A1, Rz, Ry, tf, ff, f1, f2; for (let go = 0, end = false; go < 7; go++) {
      if (M0 && !end && go >= (arms ? 5 : 1)) end = true; if (!M0 && go >= (arms ? 5 : 1)) break;
      if (end) { ha = add(raw, mix(M0.off, sub(ha, raw), ex.kh)); if (!g) { const q = sub(socket(ha), ha), was = M0.sk || q, dq = sub(q, was), l = len(dq), m = .045 * Math.max(.5, (ex.dts || 1 / 60) * 60); sk_ = l > m ? add(was, dq, m / l) : q; ha = add(ha, sk_) } } // the way round is found gradually, never in one frame
      let v = sub(ha, sh), dl = len(v), u = norm(v); if (dl > .604) { const m = Math.min(dl - .604, .04); for (let i = 0; i < 3; i++) sh[i] += u[i] * m; dl = .604; ha = add(sh, u, dl) } if (dl < .12) { dl = .12; ha = add(sh, u, dl) }
      const al = (.28 * .28 - .33 * .33 + dl * dl) / (2 * dl), ht = Math.sqrt(Math.max(1e-6, .28 * .28 - al * al)), a0 = cx.map(q => q * sg), sw = swing(a0, u), b1 = ortho(u, add(ortho1(u, sub(el0, sh)), add(sw(cz), sw(cy)), -.045)), b2 = cross(u, b1);
      const hitA = e => { const m = mix(sh, e, .55); return Math.max(inside(e, .040, body_), inside(m, .042, body_), inside(mix(e, ha, .35), .036, body_), inside(mix(e, ha, .7), .032, body_)) }, at = f => { const e = add(add(add(sh, u, al), b1, ht * Math.cos(f)), b2, ht * Math.sin(f)), d = norm(sub(e, sh)), R = swing(a0, d), fl = ortho(d, sub(ha, e)), tw = Math.atan2(dot(fl, R(cy)), dot(fl, R(cz))), bk = -dot(d, cz), dn = Math.max(0, -dot(d, cy)); return { e, d, R, tw, bk, c: f * f * .5 + 7 * Math.max(0, tw - 1.75, -tw - 1.0 - .7 * Math.max(0, bk)) ** 2 + 500 * Math.max(0, out(e, .150)[0]) ** 2 + 5 * Math.max(0, bk - .42 - .45 * dn) ** 2 + 60 * Math.max(0, bk - .70) ** 2 + 40 * Math.max(0, -dot(d, a0) - .45) ** 2 + (arms ? 300 * hitA(e) ** 2 : 0) } };
      let bf = 0, bc = at(0).c; if (bc > .004) { for (let i = 1; i < 16; i++) { const f = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .3927, q = at(f).c; if (q < bc) { bc = q; bf = f } } for (let st = .2; st > .008; st *= .5) for (const f of [bf - st, bf + st]) { const q = at(f).c; if (q < bc) { bc = q; bf = f } } }
      if (end) { const p0 = ortho(u, add(add(cx.map(q => q * M0.p[0]), cy, M0.p[1]), cz, M0.p[2])), f0 = Math.atan2(dot(p0, b2), dot(p0, b1)); const q0_ = at(f0), hurry = (arms ? 1 + Math.min(2, hitA(q0_.e) * 30) : 1) + 6 * Math.max(0, q0_.bk - .74) + 16 * Math.max(0, -dot(q0_.d, a0) - .60), st = ex.mp * hurry; let go_ = Sim.wrap(bf - f0); if (Math.abs(go_) > .9) { // two ways round for an elbow: it takes the one a shoulder allows, not always the shorter
          const bad = w => { let m = 0; for (let i = 1; i < 6; i++) { const q = at(f0 + w * i / 6); m = Math.max(m, q.bk - .74, -dot(q.d, a0) - .60, (Math.abs(q.tw) - 1.8) * .4) } return Math.max(0, m) }, other = go_ - Math.sign(go_) * 2 * Math.PI; const b0 = bad(go_); if (b0 > .05) { if (bad(other) < Math.min(.05, b0 * .5)) go_ = other; else { let f = f0, c = at(f).c; for (let i = 0; i < 12; i++) { const a = at(f - .15).c, b = at(f + .15).c; if (Math.min(a, b) >= c) break; f += a < b ? -.15 : .15; c = Math.min(a, b) } if (c < bc + 1.5) go_ = f - f0; else if (bad(other) < b0 * .5) go_ = other } } } // and when neither way is open, the elbow stays on the side it is on
        bf = f0 + cl(go_ * Math.min(1, ex.kp * hurry), -st, st) }
      A1 = at(bf); el = A1.e; d1 = A1.d; d2 = norm(sub(ha, el)); Rz = A1.R(cz); Ry = A1.R(cy); tf = f => ortho(d1, add(Rz.map(q => q * Math.cos(f)), Ry, Math.sin(f))); ff = tf(A1.tw); f1 = tf(A1.tw * .74); f2 = ortho(d2, add(ff.map(q => q * Math.max(.02, dot(d1, d2))), d1, -dot(ff, d2))); // the turn of the arm is shared along it, so skin never wrings
      if (end) break; if (!arms || g) { if (!M0) break; end = true; go = 5; continue } const pen = hitA(el); if (pen < .006) { if (!M0) break; end = true; continue } ha = add(ha, [0, 0, near], pen * 1.5) }
      { const u = norm(sub(ha, sh)), p = ortho(u, sub(el, sh)); mem[k] = { sk: sk_, off: sub(ha, raw), p: [dot(p, cx), dot(p, cy), dot(p, cz)] } } // still through someone: the arm goes round them
      const ax = (d, f) => { const t = cross(d, f).map(q => -q * sg); return [d.map(q => q * sg), t, f] }, A = (o, d, f, r, k) => { const [x, y, z] = ax(d, f); return frame(o, x.map(q => q * k), y, z, r) };
      O['ua' + S] = A(sh, d1, f1, [SH * sg, CY, 0], 1); O['fa' + S] = A(el, d2, f2, [(SH + .28) * sg, CY, 0], 1);
      O['shH' + S] = half(O.chest, O['ua' + S], sh, [SH * sg, CY, 0]); O['elH' + S] = half(O['ua' + S], O['fa' + S], el, [(SH + .28) * sg, CY, 0]);
      const gp = ex.grip && ex.grip[k]; let dh = norm(add(d2, f2, w ? .16 : -.12)), fh = ortho(dh, f2);
      if (M0 && ex.dts) { // the wrist leads and the fingers follow, as if the air had weight. A fist is held firm
        const r = sub(ha, spin(pel)), q = M0.hp ? r.map((v, i) => cl((v - M0.hp[i]) / ex.dts, -5, 5)) : [0, 0, 0], a = 1 - Math.exp(-ex.dts * 9), vv = M0.hv ? mix(M0.hv, q, a) : q, k_ = (w ? .05 : .17) * (gp ? 1 - (gp.w == null ? 1 : gp.w) : 1), pull = ortho1(d2, vv).map(v => -v * k_), l = len(pull), m = l > .5 ? .5 / l : 1; mem[k].hp = r; mem[k].hv = vv; dh = norm(add(dh, pull, m)); fh = ortho(dh, f2) } else mem[k].hp = sub(ha, spin(pel)); if (gp) { const u = gp.w == null ? 1 : gp.w; if (gp.d) { const t = norm(gp.d), c = dot(t, d2); dh = norm(mix(dh, c > .5 ? t : norm(add(ortho(d2, t).map(q => q * .866), d2, .5)), u)) } const n = norm(gp.n), want = cross(n, dh).map(q => q * sg); fh = ortho(dh, mix(ortho(dh, f2), want, u)); const ff2 = ortho(d2, mix(f2, ortho(d2, fh), .6 * u)); O['fa' + S] = A(el, d2, ff2, [(SH + .28) * sg, CY, 0], 1); O['elH' + S] = half(O['ua' + S], O['fa' + S], el, [(SH + .28) * sg, CY, 0]) } // a palm lies flat on what it holds
      const wr = add(el, d2, .235); O['hand' + S] = A(wr, dh, fh, [(SH + .515) * sg, CY, 0], 1);
      // leg, turned out from the hip. A knee has a front, and it never forgets it
      const hp = add(pel, p.side, HP * sg), k2 = P['k' + k], a2 = P['a' + k], t2 = P['t' + k], tl = Math.tan(ab[near > 0 ? 0 : 1]), dK = Math.hypot(k2.x - px, k2.y - pel[1]), dA = Math.hypot(a2.x - px, a2.y - pel[1]), dT = Math.hypot(t2.x - px, t2.y - pel[1]), ho = sub(hp, pel);
      const fx = (1 - cl((dA - .3) / .55, 0, 1)) * (ex.tuck ? .12 : 1), K = [k2.x + ho[0] * .5, k2.y + ho[1] * .5, near * (.098 + fx * (w ? .06 : .20) + tl * dK) + sz * .5], An = [a2.x + ho[0] * .15, a2.y, near * (.075 + tl * dA)], ft = t2.x - a2.x, to_ = w ? .30 : .58, To = [An[0] + ft * Math.cos(to_), t2.y, An[2] + near * Math.abs(ft) * Math.sin(to_)]; // feet turn out
      const raw3 = [An.slice(), K.slice(), To.slice()], L0 = ex.mem && ex.mem[k] && ex.mem[k].l;
      if (solid && !yw) for (let i = 0; i < 9; i++) { // a leg goes round a body too, and a kick lands on it
        const foot = inside(An, .050, body_), H = add(pel, p.side, HP * sg); if (foot > .003 && i < 4) { const b = sub(H, An), l = len(b); if (l > .35) { const s = Math.min(.5, foot / l); for (const q of [An, To, K]) for (let j = 0; j < 3; j++) q[j] += b[j] * s * (q === K ? .3 : 1) } }
        const d = Math.max(inside(mix(H, K, .7), .060, solid), inside(K, .056, solid), inside(mix(K, An, .4), .048, solid), inside(mix(K, An, .8), .040, solid)); if (d < .004) { if (foot < .004) break; continue } let wz = 0, wd = 0; for (const [q, r] of [[mix(H, K, .7), .060], [K, .056], [mix(K, An, .4), .048], [mix(K, An, .8), .040]]) for (const c of solid) { const [e, w_] = sunk(q, c, r); if (e > wd) { wd = e; wz = w_[2] } }
        const s = (Math.abs(wz) > .03 ? Math.sign(wz) : near) * d * .9; An[2] += s; /* away from them, whichever side they stand */ To[2] += s; K[2] += s * .8 }
      if (L0) { // and it goes round gradually, like the arms do
        const lim = 2.4 * ex.dts; [An, K, To].forEach((q, i) => { const w_ = sub(sub(q, raw3[i]), L0[i]).map(v => v * ex.kh), l = len(w_), f = l > lim ? lim / l : 1; for (let j = 0; j < 3; j++) q[j] = raw3[i][j] + L0[i][j] + w_[j] * f }) }
      mem[k].l = [sub(An, raw3[0]), sub(K, raw3[1]), sub(To, raw3[2])]; let KT = null;
      let uA = 0, uT = 0, tb = -1; for (let pass = 0; pass < 9; pass++) { // the sole meets the floor: a dipping toe levels out, a pointed one lifts the whole leg
      const q0 = spin(hp), an_ = add(spin(An), [0, 1, 0], uA), to = add(spin(To), [0, 1, 0], uT), Q = O.pelvis, qx = norm(Q.x), lv = sub(an_, q0), ld = Math.max(.2, len(lv)), lu = norm(lv), ks = Math.max(1, ld / .8685), TL = .44 * ks, SL = .43 * ks, la = (TL * TL - SL * SL + ld * ld) / (2 * ld), lh = Math.sqrt(Math.max(1e-6, TL * TL - la * la));
      const LR = swing(Q.y.map(q => -q), lu), kz = LR(Q.z), kx = LR(qx).map(q => q * sg), tn = w ? .30 : .66, kp = add(ortho1(lu, sub(spin(K), q0)), add(kz.map(q => q * Math.cos(tn)), kx, Math.sin(tn)), .05); let kt = Math.atan2(dot(kp, kx), dot(kp, kz)); const lo = -.45, up = w ? 1.0 : 1.3, mid = (lo + up) / 2; kt = cl(mid + Sim.wrap(kt - mid), lo, up); if (L0) kt = ex.mem[k].kt + cl(kt - ex.mem[k].kt, -9 * ex.dts, 9 * ex.dts); KT = kt;
      const pole = add(kz.map(q => q * Math.cos(kt)), kx, Math.sin(kt)), kn = add(add(q0, lu, la), pole, lh), l1 = norm(sub(kn, q0)), l2 = norm(sub(an_, kn)), g1 = ortho(l1, pole), g2 = ortho(l2, pole);
      const G = (o, d, f, r, k) => frame(o, cross(d, f).map(q => -q), d.map(q => -q * k), f, r);
      O['th' + S] = G(q0, l1, g1, [HP * sg, HY, 0], ks); O['sh' + S] = G(kn, l2, g2, [HP * sg, .475, 0], ks);
      const fs = cross(l2, g2), f0 = norm(sub(to, an_)), fd = norm(add(add(l2.map(q => q * dot(f0, l2)), g2, Math.max(.05, dot(f0, g2))), fs, cl(dot(f0, fs), -.3, .3))), fu = ortho(fd, mix(add(l2.map(q => -q), g2, Math.max(0, dot(fd, l2))), [0, 1, 0], .85 * cl((.12 - an_[1]) / .05, 0, 1) * cl(1.4 - Math.abs(fd[1]) * 2.5, 0, 1) * (P.lie ? 0 : 1))); /* a foot on the floor lies flat however the shin leans */ const Ft = O['foot' + S] = O['toe' + S] = frame(an_, cross(fu, fd), fu, fd, [HP * sg, .045, 0]), tilt = Math.asin(cl(-fd[1], 0, 1));
      if (tb < 0 || pass === 3) { const re = tb >= 0; const ty = an_[1] + fu[1] * -.045 + fd[1] * .165; tb = cl((.06 - ty) / .04, 0, 1) * cl((tilt - .12) / .25, 0, 1) * cl(((w ? 1.22 : 1.12) - tilt) / .25, 0, 1); if (!re) uA -= .058 * Math.sin(tilt) * tb } // on the ball of the foot the toes stay down and bend
      if (tb > 0) { const b_ = tb * Math.min(tilt, 1.0), r = [HP * sg, .014, .108], o = [0, 1, 2].map(i => Ft.o[i] + fu[i] * -.031 + fd[i] * .108), c = Math.cos(b_), s = Math.sin(b_); O['toe' + S] = frame(o, Ft.x, fu.map((q, i) => q * c - fd[i] * s), fd.map((q, i) => q * c + fu[i] * s), r) }
      const vn = q => frame(q.o, q.x, norm(q.y), q.z, q.r); O['hipH' + S] = half(O.pelvis, vn(O['th' + S]), q0, [HP * sg, HY, 0]); O['knH' + S] = half(vn(O['th' + S]), vn(O['sh' + S]), kn, [HP * sg, .475, 0]);
      Object.assign(J, { ['e' + k]: el, ['h' + k]: ha, ['k' + k]: kn, ['a' + k]: an_, ['t' + k]: add(an_, fd, len(sub(to, an_))), ['s' + k]: sh, ['q' + k]: q0 });
      const at = (y, z) => -(an_[1] + fu[1] * y + fd[1] * z), heel = Math.max(0, at(-.045, -.058)), tip = Math.max(0, at(-.045, .105), tb > 0 ? Math.max(-place(O['toe' + S], [HP * sg, .006, .178])[1], -place(O['toe' + S], [HP * sg, .003, .135])[1]) : 0, tb > .5 ? 0 : w ? at(-.045, .182) : at(-.044, .160), w || tb > .5 ? 0 : at(-.034, .183)); if (P.lie) break; const fold = an_[1] < .17 && fd[1] > -.8 ? Math.acos(cl(dot(l2, fd), -1, 1)) - 2.06 : 0; if (fold > .02 && pass < 8) { uA += fold * .13; if (Math.max(heel, tip) < .0008) continue } /* an ankle folds 30 degrees, then the heel has to come up */ if (Math.max(heel, tip) < .0008) break;
      const st = cl((-fd[1] - .45) / .35, 0, 1), ex_ = Math.max(0, tip - heel); uA += heel + ex_ * st; uT += heel + ex_ * (st + (1 - st) * 1.05) }
      mem[k].kt = KT;
    }
    if (zo) { const seen = new Set(); for (const n in O) if (!seen.has(O[n])) { seen.add(O[n]); O[n].o = [O[n].o[0], O[n].o[1], O[n].o[2] + zo] } for (const n in J) J[n] = [J[n][0], J[n][1], J[n][2] + zo] }
    const m = new Float32Array(324); BONES.forEach((n, i) => { const f = O[n]; for (let r = 0; r < 3; r++) { const o = i * 12 + r * 4; m[o] = f.x[r]; m[o + 1] = f.y[r]; m[o + 2] = f.z[r]; m[o + 3] = f.o[r] - f.x[r] * f.r[0] - f.y[r] * f.r[1] - f.z[r] * f.r[2] } });
    return { m, J, O, mem, S: { N: Rn, F: Rn === 'R' ? 'L' : 'R' } };
  }
  const place = (f, r) => { const d = sub(r, f.r); return [0, 1, 2].map(i => f.o[i] + f.x[i] * d[0] + f.y[i] * d[1] + f.z[i] * d[2]) };

  // where a partner's two hands go: either side of her waist, whichever way round he stands
  function waist(sk, P) {
    const f = sk.O.pelvis, c = place(f, [0, 1.045, 0]), x = norm(f.x), y = norm(f.y), z = norm(f.z), v = sub([P.ch.x, c[1], P.z || 0], c), d0 = norm([v[0] || 1e-3, 0, v[2]]);
    const pt = s => { const a = s * 1.15, d = [d0[0] * Math.cos(a) - d0[2] * Math.sin(a), 0, d0[0] * Math.sin(a) + d0[2] * Math.cos(a)], q = ortho(y, d), u = dot(q, x), w = dot(q, z), r = 1 / Math.hypot(u / .122, w / .100); return add(c, q, r) }; // on her skin, on the sides that face him
    const a = pt(1), b = pt(-1), k = q => q[2] - .45 * (P.dir || 1) * (q[0] - c[0]); return k(a) > k(b) ? { N: a, F: b } : { N: b, F: a };
  }

  // ---- cloth and hair, in the round ----
  const NC = 26, NR = 7, SEG = .105, D = 1 / 120;
  const cloths = {}, hits = (p, d, a, b, c) => { const e = sub(b, a), f = sub(c, a), h = cross(d, f), D_ = dot(e, h); if (Math.abs(D_) < 1e-10) return false; const s = sub(p, a), u = dot(s, h) / D_; if (u < 0 || u > 1) return false; const w = cross(s, e), v = dot(d, w) / D_; if (v < 0 || u + v > 1) return false; const t = dot(f, w) / D_; return t > 0 && t < 1 };
  function cloth(key, sk, dt, robber) {
    let C = cloths[key]; const pf = sk.O.pelvis, sf = sk.O.spine; const legs = ['kN', 'aN', 'kF', 'aF'].map(k => sub(sk.J[k], sk.J.pel)); if (!C || len(sub(C.at, sk.J.pel)) > .7 || (C.legs.some((q, i) => len(sub(q, legs[i])) > .35) && C.legs.some((q, i) => len(sub(q, legs[i ^ 2])) > .35))) C = cloths[key] = { p: null, h: null }; C.at = sk.J.pel; C.legs = legs; // a cut to a new pose is a new skirt, not one dragged through her
    const nC = key === 'her' ? NC : 16, fresh = !C.p, n = !robber && fresh ? 200 : Math.max(1, Math.min(4, Math.round(dt * 120))), now = performance.now() / 1000;
    if (!robber) {
      const root = [], rest = [], tN = norm(sub(sk.J.kN, sk.J.qN)), tF = norm(sub(sk.J.kF, sk.J.qF)), sN = dot(sub(sk.J.qN, sk.J.qF), pf.x) > 0 ? 1 : -1; for (let i = 0; i < nC; i++) { const a = i / nC * TAU, s = Math.sin(a), c = Math.cos(a), r = [s * .106, 1.090, .006 + c * .086], A = place(pf, r), B = place(sf, r); root.push(mix(A, B, .5)); const dn = [s * .50, -1, c * .48], w = norm([0, 1, 2].map(q => pf.x[q] * dn[0] + pf.y[q] * dn[1] + pf.z[q] * dn[2])); const ra = norm(add(pf.x.map(q => q * s), pf.z, c)); let g = norm(add(w, [0, -1, 0], .22)); // a raised leg carries the folds that lie on it
          for (const [t, side] of [[tN, sN], [tF, -sN]]) { const lift = cl(dot(ra, t) * 1.5, 0, 1) * cl(.62 + s * side * .9, 0, 1); if (lift > 0) g = norm(mix(g, norm(add(t, ortho(t, add(pf.y, ra, .6)), .30)), lift)) } rest.push(g) }
      if (!C.p || C.n !== nC) { C.n = nC; C.p = root.map((r, i) => Array.from({ length: NR }, (_, j) => { const q = add(r, rest[i], j * SEG); return { q, o: q.slice() } })) }
      // a new skirt is put on her standing, then her legs move to where they are and carry it with them
      const J0 = sk.J, jt = u => { if (u >= 1) return J0; const J = { qN: J0.qN, qF: J0.qF }; for (const k of ['N', 'F']) { const a = len(sub(J0['k' + k], J0['q' + k])), b = len(sub(J0['a' + k], J0['k' + k])), t = norm(mix([0, -1, 0], norm(sub(J0['k' + k], J0['q' + k])), u)), s = norm(mix([0, -1, 0], norm(sub(J0['a' + k], J0['k' + k])), u)); J['k' + k] = add(J0['q' + k], t, a); J['a' + k] = add(J['k' + k], s, b) } return J };
      // which face of a thigh each fold belongs on: the front of the skirt goes over the front of her leg, the back hangs behind it
      const sideOf = (c, i, d) => { const t = i / nC * TAU, s = Math.sin(t), k = Math.cos(t), u = norm(d), dn = -dot(u, pf.y), f = norm(add(add(pf.z.map(q => q * Math.max(dn, 0)), pf.y, Math.max(0, dot(u, pf.z))), pf.z, .05)); return norm(ortho(u, add(f.map(q => q * k), pf.x, s))) };
      const solid = J => { const caps = [['qN', 'qF', .110, .110], ['qN', 'kN', .084, .054], ['qF', 'kF', .084, .054], ['kN', 'aN', .062, .04], ['kF', 'aF', .062, .04]].map(([a, b, r, s]) => [J[a], sub(J[b], J[a]), r, s]), m = mix(J.qN, J.qF, .5), A = mix(m, J.qN, .62), B = mix(m, J.qF, .62); caps[0][0] = A; caps[0][1] = sub(B, A); return caps }; let caps = solid(J0); const out = (q, i) => { for (let c = 0; c < 5; c++) { const [a, d, r, s] = caps[c], v = sub(q, a), u = cl(dot(v, d) / dot(d, d), 0, 1); let w = add(v, d, -u), l = len(w); const
          near = lerp(r, s, u) + .006; if (c && C.free && C.free[i] > 0 && l < near + .04) { const o = sideOf(c, i, d); if (dot(w, o) < .3 * l) { for (let e = 0; e < 3; e++) q[e] += o[e] * .02; continue } } if (l < near && (c === 1 || c === 2)) { const o = sideOf(c, i, d), k = dot(w, o); if (k < -.15 * l) { w = add(add(w, o, -k), o, Math.max(.02, -k)); l = len(w); const m = norm(w); for (let e = 0; e < 3; e++) q[e] = a[e] + d[e] * u + m[e] * near; continue } } const R = lerp(r, s, u) + .006; if (l < R) { const f = (R - l) / (l || 1e-4); for (let e = 0; e < 3; e++) q[e] += w[e] * f } } };
      for (let k = 0; k < n; k++) {
        if (fresh) caps = solid(jt(cl((k - 10) / 120, 0, 1)));
        for (let i = 0; i < nC; i++) for (let j = 0; j < NR; j++) {
          const g = C.p[i][j], q = g.q, o = g.o; if (!j) { for (let e = 0; e < 3; e++) { o[e] = q[e]; q[e] = lerp(q[e], root[i][e], 1 / (n - k)) } continue }
          for (let e = 0; e < 3; e++) { const v = cl((q[e] - o[e]) * .955, -.05, .05); o[e] = q[e]; q[e] += v } q[1] -= 4.8 * D * D; q[2] += Math.sin(now * 1.6 + i + j * .5) * .1 * D * D * 9;
          const t = add(C.p[i][j - 1].q, rest[i], SEG), st = .07 / (1 + j * .35); for (let e = 0; e < 3; e++) q[e] += (t[e] - q[e]) * st;
          out(q, i);
          if (q[1] < .03) q[1] = .03;
        }
        for (let it = 0; it < 2; it++) for (let i = 0; i < nC; i++) for (let j = 1; j < NR; j++) {
          const a = C.p[i][j - 1].q, b = C.p[i][j].q, d = sub(b, a), l = len(d) || 1e-6, f = SEG / l; for (let e = 0; e < 3; e++) b[e] = a[e] + d[e] * f;
          const L_ = C.p[(i + nC - 1) % nC][j].q, R_ = C.p[(i + 1) % nC][j].q; for (let e = 0; e < 3; e++) b[e] += ((L_[e] + R_[e]) / 2 - b[e]) * (j > 4 ? .17 : .11); out(b, i); // skin has the last word
        }
        for (let j = 1; j < NR; j++) for (let i = 0; i < nC; i++) for (const u of j > 3 ? [.5, .25, .75] : [.5]) { // and no leg slips between two threads
          const a = C.p[i][j].q, b = C.p[(i + 1) % nC][j].q, m = mix(a, b, u), z = m.slice(); out(m, u > .5 ? (i + 1) % nC : i); for (let e = 0; e < 3; e++) { const g = m[e] - z[e]; if (g) { a[e] += g; b[e] += g } } }
      }
      // a fold caught on the wrong side of a leg is let go and slides round it, a little each frame
      if (!C.free || C.free.length !== nC) C.free = new Array(nC).fill(0); for (let i = 0; i < nC; i++) if (C.free[i] > 0) C.free[i]--;
      for (const [s, e_] of [['qN', 'kN'], ['kN', 'aN'], ['qF', 'kF'], ['kF', 'aF']]) { const a = J0[s], d = sub(J0[e_], a); for (let i = 0; i < nC; i++) for (let j = 0; j < NR - 1; j++) { const i2 = (i + 1) % nC, A = C.p[i][j].q, B = C.p[i2][j].q, F_ = C.p[i2][j + 1].q, G_ = C.p[i][j + 1].q; if (hits(a, d, A, B, F_) || hits(a, d, A, F_, G_)) C.free[i] = C.free[i2] = 8 } }
    } else {
      const f = sk.O.head, r = place(f, [0, 1.694, -.100]), out = norm(add(f.z.map(q => -q), f.y, .15)); if (!C.h) C.h = Array.from({ length: 9 }, (_, j) => { const q = add(add(r, out, .03 * Math.min(j, 2)), [0, -1, 0], .058 * j); return { q, o: q.slice() } });
      const bc = sk.J.ch, bp = sk.J.pel;
      for (let k = 0; k < n; k++) C.h.forEach((g, j) => {
        const q = g.q, o = g.o; if (!j) { for (let e = 0; e < 3; e++) { o[e] = q[e]; q[e] = lerp(q[e], r[e], 1 / (n - k)) } return }
        for (let e = 0; e < 3; e++) { const v = cl((q[e] - o[e]) * .968, -.06, .06); o[e] = q[e]; q[e] += v } q[1] -= 7.5 * D * D; q[0] += Math.sin(now * 1.2 + j * .7) * .00012; if (j < 3) { const t = add(C.h[j - 1].q, norm(add(out, [0, -1, 0], j * .7)), .05); for (let e = 0; e < 3; e++) q[e] += (t[e] - q[e]) * .16 }
        for (const [a, b, R] of [[sk.J.hd, sk.J.hd, .125], [bp, bc, .135]]) { const d = sub(b, a), v = sub(q, a), u = dot(d, d) ? cl(dot(v, d) / dot(d, d), 0, 1) : 0, w = add(v, d, -u), l = len(w); if (l < R) { const m = (R - l) / (l || 1e-4); for (let e = 0; e < 3; e++) q[e] += w[e] * m } }
        const p = C.h[j - 1].q, d = sub(q, p), l = len(d) || 1e-6; for (let e = 0; e < 3; e++) q[e] = p[e] + d[e] / l * .062;
      });
    }
    return C;
  }
  // dynamic mesh writer: position, normal, colour
  function Mesh() { this.v = []; this.i = []; this.n = 0 } Mesh.prototype = { add(p, n, c) { this.v.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], c[3]); return this.n++ }, tri(a, b, c) { this.i.push(a, b, c) }, quad(a, b, c, d, n, col) { const q = [a, b, c, d].map((p, j) => this.add(p, Array.isArray(n[0]) ? n[j] : n, Array.isArray(col[0]) ? col[j] : col)); this.tri(q[0], q[1], q[2]); this.tri(q[0], q[2], q[3]) } };
  let dv, di;
  const SKB = {};
  function skirtMesh(C, L, fine) {
    const nC = C.n, N = nC * (fine ? 7 : 3), R = fine ? 23 : 9, key = N + ':' + R, B = SKB[key] || (SKB[key] = { q: new Float32Array(N * R * 3), v: new Float32Array(N * R * 10), i: (() => { const o = new Uint16Array(N * (R - 1) * 6); let k = 0; for (let i = 0; i < N; i++) for (let r = 0; r < R - 1; r++) { const a = i * R + r, b = ((i + 1) % N) * R + r; o.set([a, b, a + 1, b, b + 1, a + 1], k); k += 6 } return o })() }), Q = B.q, v = B.v, P = C.p, cr = [0, 0, 0, 0], cj = [0, 0, 0, 0];
    const w4 = (u, o) => { const u2 = u * u, u3 = u2 * u; o[0] = (-u + 2 * u2 - u3) / 2; o[1] = (2 - 5 * u2 + 3 * u3) / 2; o[2] = (u + 4 * u2 - 3 * u3) / 2; o[3] = (u3 - u2) / 2 };
    const cx = new Float32Array(NR * 3); for (let j = 0; j < NR; j++) for (let i = 0; i < nC; i++) for (let e = 0; e < 3; e++) cx[j * 3 + e] += P[i][j].q[e] / nC;
    for (let i = 0; i < N; i++) {
      const th = i / N * TAU, fx = i / N * nC, c0 = Math.floor(fx); w4(fx - c0, cr); let hem = 0; for (const [n, p, a] of L.hem) hem += a * Math.pow(Math.abs(Math.sin(th * n / 2 + p)), 1.5); hem = Math.min(1, L.len + hem);
      const f1 = Math.sin(th * L.n + L.ph + .9 * Math.sin(th * 3 + L.ph)), f2 = Math.sin(th * L.n * 2.3 + L.ph * 2 + Math.sin(th * 5)), f0 = Math.sin(th * 5 + .7);
      for (let r = 0; r < R; r++) {
        const k = r / (R - 1), t = k * (NR - 1) * hem, j = Math.min(NR - 2, t | 0); w4(t - j, cj); let x = 0, y = 0, z = 0;
        for (let a = 0; a < 4; a++) { const col = P[(c0 + a - 1 + nC) % nC]; for (let b = 0; b < 4; b++) { const J = j + b - 1, w = cr[a] * cj[b], q = J < 0 ? col[0].q : J > NR - 1 ? col[NR - 1].q : col[J].q; x += q[0] * w; y += q[1] * w; z += q[2] * w } }
        const u = t - j, ax = lerp(cx[j * 3], cx[j * 3 + 3], u), ay = lerp(cx[j * 3 + 1], cx[j * 3 + 4], u), az = lerp(cx[j * 3 + 2], cx[j * 3 + 5], u); let ex = x - ax, ey = y - ay, ez = z - az; const l = Math.hypot(ex, ey, ez) || 1, d = L.out * (.06 + .94 * k) + L.f * (f1 * .015 + f2 * .005) * (.10 + Math.pow(k, .8)) + f0 * .012 * k * k, m = (i * R + r) * 3; Q[m] = x + ex / l * d; Q[m + 1] = y + ey / l * d; Q[m + 2] = z + ez / l * d;
      }
    }
    for (let i = 0; i < N; i++) for (let r = 0; r < R; r++) {
      const a = (((i + 1) % N) * R + r) * 3, b = (((i + N - 1) % N) * R + r) * 3, c = (i * R + Math.min(R - 1, r + 1)) * 3, d = (i * R + Math.max(0, r - 1)) * 3, ux = Q[a] - Q[b], uy = Q[a + 1] - Q[b + 1], uz = Q[a + 2] - Q[b + 2], vx = Q[d] - Q[c], vy = Q[d + 1] - Q[c + 1], vz = Q[d + 2] - Q[c + 2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1, m = (i * R + r) * 3, o = (i * R + r) * 10, k = r / (R - 1), e = k * k * (3 - 2 * k);
      v[o] = Q[m]; v[o + 1] = Q[m + 1]; v[o + 2] = Q[m + 2]; v[o + 3] = nx / l; v[o + 4] = ny / l; v[o + 5] = nz / l; const pa = L.pan ? .85 * Math.exp(-(((i / N * TAU - .55) / .42) ** 2)) : 0; for (let q = 0; q < 3; q++) v[o + 6 + q] = lerp(lerp(L.top[q], L.low[q], e), L.pan ? L.pan[q] : 0, pa); v[o + 9] = (lerp(L.a0, L.a1, e) + pa * .16) * (r === R - 1 ? 1.5 : 1);
    }
    return { v, i: B.i };
  }
  // her ponytail: many fine wavy strands round one swinging line. S strands, K points each, four sides
  const TLB = {}, TK = 34;
  function tailMesh(C, col, S = 112) {
    const B = TLB[S] || (TLB[S] = { v: new Float32Array(S * TK * 40), i: (() => { const o = []; for (let s = 0; s < S; s++) for (let r = 0; r < TK - 1; r++) for (let i = 0; i < 4; i++) { const a = (s * TK + r) * 4 + i, b = (s * TK + r) * 4 + (i + 1) % 4; o.push(a, b, a + 4, b, b + 4, a + 4) } return new Uint16Array(o) })() });
    const v = B.v, h = C.h, L = h.length - 1, K = TK, F = new Float32Array(K * 9), few = S < 60 ? 1.7 : 1; let px = null;
    for (let r = 0; r < K; r++) { const t = r / (K - 1), x = t * L, j = Math.min(L - 1, x | 0), u = x - j, a = h[Math.max(0, j - 1)].q, b = h[j].q, c = h[j + 1].q, d = h[Math.min(L, j + 2)].q, P = [0, 0, 0], D = [0, 0, 0]; for (let e = 0; e < 3; e++) { const m = (c[e] - a[e]) / 2, n = (d[e] - b[e]) / 2, A = 2 * b[e] - 2 * c[e] + m + n, B = -3 * b[e] + 3 * c[e] - 2 * m - n; P[e] = ((A * u + B) * u + m) * u + b[e]; D[e] = (3 * A * u + 2 * B) * u + m }
      const T = norm(D), X = ortho(T, px || [.2, .1, 1]), Y = cross(T, X); px = X; F.set(P, r * 9); F.set(X, r * 9 + 3); F.set(Y, r * 9 + 6) }
    let o = 0; for (let s = 0; s < S; s++) {
      const a0 = s * 2.39996, g = s % 9, lk = s % 14, rad = Math.sqrt((s + .5) / S), fly = g === 8, Ln = 1 - .42 * hs1(s * 3.7) * (.35 + .65 * rad), wv = 2.1 + hs1(lk + 9) * .7, ph = hs1(lk * 1.3) * 6.3 + (hs1(s * 7.7) - .5) * .9, amp = (.009 + .009 * hs1(lk * 5.1)) * (fly ? 1.5 : 1), wd = (fly ? .0016 : .0062 - .0022 * rad) * few, tone = .78 + .44 * hs1(s * 2.9);
      for (let r = 0; r < K; r++) { const t = r / (K - 1), x = t * Ln * (K - 1), j = Math.min(K - 2, x | 0), u = x - j, q = j * 9, f = k => F[q + k] + (F[q + 9 + k] - F[q + k]) * u, full = .010 + .052 * Math.pow(Math.sin(Math.PI * Math.min(1, .05 + t * .74)), .8), w = t * Ln * TAU * wv + ph, A = amp * Math.min(1, t * 3) * (1 + .6 * t), ox = Math.cos(a0) * rad * full * (fly ? 1.2 : 1) + Math.cos(w) * A, oy = Math.sin(a0) * rad * full * .85 + Math.sin(w + a0 * .1) * A * .8, W = wd * Math.pow(Math.sin(Math.PI * (.14 + t * .855)), .7) + .0003, ol = Math.hypot(ox, oy) || 1, ux = ox / ol, uy = oy / ol;
        const cx = f(0) + f(3) * ox + f(6) * oy, cy = f(1) + f(4) * ox + f(7) * oy, cz = f(2) + f(5) * ox + f(8) * oy;
        for (let i = 0; i < 4; i++) { const ca = i === 0 ? 1 : i === 2 ? -1 : 0, sa = i === 1 ? 1 : i === 3 ? -1 : 0, rx = ux * ca * .38 - uy * sa, ry = uy * ca * .38 + ux * sa, nx = ux * (ca * .55 + .85) - uy * sa * .5, ny = uy * (ca * .55 + .85) + ux * sa * .5; v[o] = cx + (f(3) * rx + f(6) * ry) * W; v[o + 1] = cy + (f(4) * rx + f(7) * ry) * W; v[o + 2] = cz + (f(5) * rx + f(8) * ry) * W; const n0 = f(3) * nx + f(6) * ny, n1 = f(4) * nx + f(7) * ny, n2 = f(5) * nx + f(8) * ny, l = Math.hypot(n0, n1, n2) || 1; v[o + 3] = n0 / l; v[o + 4] = n1 / l; v[o + 5] = n2 / l; v[o + 6] = col[0] * tone; v[o + 7] = col[1] * tone; v[o + 8] = col[2] * tone; v[o + 9] = .5 + sa * .5; o += 10 } } }
    return { v, i: B.i };
  }
  // ---- two rooms ----
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  const WORLD = [
    { sky: ['#2a0f28', '#5b2140', '#8f3f55'], key: [-.52, .62, .58], keyC: [1.22, .95, .80], amb: [.50, .34, .42], gnd: [.34, .13, .20], rim: [1.25, .62, .50], fog: '#4b1a38', fogR: [8.5, 19], pool: [1.6, 1.02, .80], floor: '#8a3f4c' },
    { sky: ['#c98f6c', '#f0c69c', '#fff0d6'], key: [-.45, .70, .55], keyC: [1.02, .84, .62], amb: [.60, .50, .43], gnd: [.42, .27, .20], rim: [.85, .62, .40], fog: '#f1cda4', fogR: [9, 22], pool: [.42, .32, .20], floor: '#e6c096' },
    { sky: ['#0d1430', '#26305c', '#4a4a78'], key: [.62, .60, .50], keyC: [1.15, .80, .50], amb: [.36, .42, .68], gnd: [.30, .32, .50], rim: [.55, .66, 1.05], fog: '#2b3260', fogR: [8, 22], pool: [1.25, .78, .40], floor: '#8f9cc8' }];
  WORLD.forEach(w => { w.key = norm(w.key); w.sky = w.sky.map(hex); w.fog = hex(w.fog).map(q => q * q); w.floor = hex(w.floor) });
  function arcs(m, x, y, z, r0, r1, a0, a1, n, col, dep) { for (let i = 0; i < n; i++) { const A = lerp(a0, a1, i / n), B = lerp(a0, a1, (i + 1) / n), p = (a, r, zz) => [x + Math.cos(a) * r, y + Math.sin(a) * r, zz], nn = a => [-Math.cos(a), -Math.sin(a), 0]; m.quad(p(A, r0, z), p(A, r1, z), p(B, r1, z), p(B, r0, z), [0, 0, 1], col); if (dep) m.quad(p(A, r0, z), p(B, r0, z), p(B, r0, z - dep), p(A, r0, z - dep), [nn(A), nn(B), nn(B), nn(A)], col) } }
  function box(m, x0, y0, z0, x1, y1, z1, c) { m.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], c); m.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], c); m.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], c); m.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], c); m.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], c) }
  function lathe(m, x, z, prof, n, c, flute) { const id = []; prof.forEach(([y, r], k) => { for (let i = 0; i <= n; i++) { const a = i / n * TAU, q = flute && r < flute ? r * (1 - .035 * (i % 2)) : r, s = k && k < prof.length - 1 ? (prof[k + 1][1] - prof[k - 1][1]) / (prof[k + 1][0] - prof[k - 1][0] || 1e-3) : 0; id.push(m.add([x + Math.cos(a) * q, y, z + Math.sin(a) * q], norm([Math.cos(a), cl(-s, -2, 2), Math.sin(a)]), c)) } }); for (let k = 0; k < prof.length - 1; k++) for (let i = 0; i < n; i++) { const a = k * (n + 1) + i, o = id[0]; m.tri(o + a, o + a + 1, o + a + n + 1); m.tri(o + a + 1, o + a + n + 2, o + a + n + 1) } }
  const MOD = 5.2; const ROOM = [[], [], []];
  function buildRoom(w) {
    const C = (h, e = 0) => [...hex(h), e], m = new Mesh(), wall = C(w ? '#f6dfbf' : '#7d3450'), dark = C(w ? '#e2ad86' : '#5a2140'), trim = C(w ? '#fff3df' : '#b85e68'), z = -3.9, r = 1.45, sp = 3.15, x0 = -MOD / 2, x1 = MOD / 2, top = 7.5;
    // arcade: wall with a deep arch cut through it
    for (const [a, b] of [[x0, -r], [r, x1]]) { m.quad([a, 0, z], [b, 0, z], [b, sp, z], [a, sp, z], [0, 0, 1], wall) } const n = 22; for (let i = 0; i < n; i++) { const A = Math.PI * i / n, B = Math.PI * (i + 1) / n, p = a => [Math.cos(a) * r, sp + Math.sin(a) * r, z], q = a => { const c = Math.cos(a), s = Math.sin(a), t = Math.min(x1 / Math.max(Math.abs(c), 1e-5), (top - sp) / Math.max(s, 1e-5)); return [c * t, sp + s * t, z] }; m.quad(p(A), q(A), q(B), p(B), [0, 0, 1], wall) }
    { const f = [[x1, top], [x0, top]]; m.quad([x0, sp, z], [x1, sp, z], [x1, sp, z], [x0, sp, z], [0, 0, 1], wall) } m.quad([-r, 0, z], [-r, 0, z - .8], [-r, sp, z - .8], [-r, sp, z], [1, 0, 0], dark); m.quad([r, 0, z - .8], [r, 0, z], [r, sp, z], [r, sp, z - .8], [-1, 0, 0], dark);
    arcs(m, 0, sp, z + .06, r, r + .17, 0, Math.PI, 26, trim, .9); for (const s of [-1, 1]) { box(m, s > 0 ? r : -r - .17, 0, z - .02, s > 0 ? r + .17 : -r, sp, z + .06, trim); box(m, s > 0 ? r - .04 : -r - .3, sp - .06, z - .02, s > 0 ? r + .3 : -r + .04, sp + .07, z + .13, trim) }
    // engaged column between arches
    const cp = [[0, .36], [.14, .36], [.17, .31], [.28, .30], [.34, .235], [.6, .225], [2.4, .215], [4.5, .19], [4.62, .24], [4.7, .235], [4.9, .33], [5.05, .34]]; lathe(m, x1, z + .32, cp, 28, C(w ? '#fff0da' : '#93415a'), .23); box(m, x1 - .42, 5.05, z - .1, x1 + .42, 5.3, z + .75, trim); box(m, x0, 5.3, z - .1, x1, 5.5, z + .5, trim); box(m, x0, 5.5, z - .1, x1, 5.95, z + .3, wall); box(m, x0, 5.95, z - .1, x1, 6.1, z + .62, trim); box(m, x0, 0, z - .02, -r - .17, .22, z + .1, trim); box(m, r + .17, 0, z - .02, x1, .22, z + .1, trim);
    if (!w) for (const s of [0]) { // velvet, gathered
      const X = x1, half_ = .78, N = 44, H = 7.4, zz = -2.55, v = []; for (let j = 0; j <= 8; j++) for (let i = 0; i <= N; i++) { const u = i / N * 2 - 1, y = H * (1 - j / 8), g = Math.sin(i * .98) * .075 + Math.sin(i * .37) * .05, wd = half_ * (1 - .32 * Math.exp(-(((y - 1.5) / 1.1) ** 2))), nx = -Math.cos(i * .98) * .8, k = .62 + .38 * Math.sin(i * .98); v.push(m.add([X + u * wd, y, zz + g], norm([nx, 0, 1]), [...mix(hex('#4d1230'), hex('#b83e50'), k), 0])) }
      for (let j = 0; j < 8; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; m.tri(v[a], v[a + 1], v[a + N + 1]); m.tri(v[a + 1], v[a + N + 2], v[a + N + 1]) } lathe(m, X, zz, [[1.42, .57], [1.5, .6], [1.58, .57]], 20, C('#e0a25e'));
    } else { // brass lamp
      lathe(m, x1, z + 1.15, [[3.3, .02], [3.32, .22], [3.45, .26], [3.62, .2], [3.75, .05], [3.76, .012], [7, .012]], 16, C('#d79a55')); lathe(m, x1, z + 1.15, [[3.1, .02], [3.14, .12], [3.24, .16], [3.32, .15]], 14, C('#fff2cf', 1)) }
    // beyond the arches: moon, or the vault
    const f = new Mesh(); if (!w) { const N = 48; for (let i = 0; i < N; i++) { const a = i / N * TAU, b = (i + 1) / N * TAU, R = 3.3, c = C('#ffd6b4', 1), e = a => C(Math.sin(a) > 0 ? '#ffcfb0' : '#f4a090', 1), q = f.add([0, 3.2, 0], [0, 0, 1], c), s = f.add([Math.cos(a) * R, 3.2 + Math.sin(a) * R, 0], [0, 0, 1], e(a)), t = f.add([Math.cos(b) * R, 3.2 + Math.sin(b) * R, 0], [0, 0, 1], e(b)); f.tri(q, s, t) } }
    else { const Q = C('#f2c58f'), g = C('#e0a060'), wt = C('#fff4e0'), y = 2.75; arcs(f, 0, y, 0, 0.001, 2.5, 0, TAU, 48, Q); arcs(f, 0, y, .25, 2.05, 2.5, 0, TAU, 48, g, .3); arcs(f, 0, y, .16, 1.55, 1.7, 0, TAU, 48, wt, .1); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, x = Math.cos(a) * 2.27, h = y + Math.sin(a) * 2.27; arcs(f, x, h, .33, .001, .085, 0, TAU, 12, wt) }
      const hub = new Mesh(); arcs(hub, 0, 0, .55, .001, .26, 0, TAU, 24, C('#c98448')); arcs(hub, 0, 0, .5, .82, .93, 0, TAU, 40, wt, .08); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, c = Math.cos(a), s = Math.sin(a), t = .05; hub.quad([c * .2 - s * t, s * .2 + c * t, .5], [c * .2 + s * t, s * .2 - c * t, .5], [c * 1.12 + s * t, s * 1.12 - c * t, .5], [c * 1.12 - s * t, s * 1.12 + c * t, .5], [0, 0, 1], wt) } ROOM[1].hub = hub }
    const fl = new Mesh(), F = [...WORLD[w].floor, 0]; fl.quad([-40, 0, 9], [40, 0, 9], [40, 0, -9], [-40, 0, -9], [0, 1, 0], F);
    const bk = new Mesh(); bk.quad([-40, 0, -9], [40, 0, -9], [40, 9, -9], [-40, 9, -9], [0, 0, 1], [C(w ? '#f0c092' : '#5a2342', .6), C(w ? '#f0c092' : '#5a2342', .6), C(w ? '#fff0d6' : '#2c1030', .6), C(w ? '#fff0d6' : '#2c1030', .6)]);
    const st = q => ({ v: buf(gl.ARRAY_BUFFER, new Float32Array(q.v)), i: buf(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(q.i)), n: q.i.length }); Object.assign(ROOM[w], { mod: st(m), far: st(f), floor: st(fl), back: st(bk), hubS: ROOM[1].hub && st(ROOM[1].hub), hubM: ROOM[1].hub });
  }

  // the street behind the theater: one lamp, one door, one car. The night everything split
  function buildStreet() {
    const C = (h, e = 0) => [...hex(h), e], m = new Mesh(), z = -3.6, snow = C('#c9d4f2'), wall = C('#3a3f6b'), dk = C('#262a4e'), trim = C('#5a5f90');
    m.quad([-16, 0, z], [16, 0, z], [16, 9, z], [-16, 9, z], [0, 0, 1], [wall, wall, dk, dk]); for (let j = 0; j < 22; j++) for (let i = -14; i < 14; i++) if ((i * 7 + j * 13 + 98) % 5 < 2) { const x = i * .62 + (j % 2) * .31, y = .35 + j * .3; if (x > .95 && x < 2.75 && y < 3) continue; box(m, x, y, z, x + .56, y + .24, z + .025, C((i + j) % 2 ? '#414775' : '#353a64')) }
    for (const x of [-6.2, -3.4, 5.2, 8]) { box(m, x - .6, 2.3, z - .02, x + .6, 4.2, z + .05, C('#1d2044')); box(m, x - .7, 2.18, z, x + .7, 2.3, z + .22, trim); box(m, x - .72, 2.3, z, x + .72, 2.36, z + .24, snow); if (x === -3.4 || x === 8) box(m, x - .52, 2.38, z + .03, x + .52, 4.12, z + .06, C('#f0b060', .8)); box(m, x - .03, 2.3, z, x + .03, 4.2, z + .09, trim); box(m, x - .6, 3.2, z, x + .6, 3.26, z + .09, trim) }
    // stage door, open a hand's width, and the light that comes out of it
    box(m, 1.05, 0, z, 1.17, 2.55, z + .12, trim); box(m, 2.43, 0, z, 2.55, 2.55, z + .12, trim); box(m, 1.05, 2.45, z, 2.55, 2.6, z + .14, trim); box(m, 1.17, 0, z + .01, 2.43, 2.45, z + .03, C('#ffc878', 1)); box(m, 1.17, 0, z + .03, 1.95, 2.45, z + .1, C('#6e2740')); box(m, .9, 2.62, z, 2.7, 2.7, z + .75, trim); box(m, .88, 2.7, z, 2.72, 2.78, z + .78, snow); box(m, .8, 0, z, 2.8, .1, z + .7, snow);
    lathe(m, 1.8, z + .5, [[2.42, .09], [2.5, .12], [2.58, .06]], 14, C('#ffe6a8', 1));
    // street lamp
    lathe(m, 3.55, -1.7, [[0, .16], [.1, .15], [.16, .07], [.9, .055], [3.5, .04], [3.6, .09]], 14, C('#1c1f3c')); lathe(m, 3.55, -1.7, [[3.6, .1], [3.75, .17], [4.0, .15], [4.05, .1]], 16, C('#ffdf9a', 1)); lathe(m, 3.55, -1.7, [[4.05, .2], [4.16, .13], [4.24, .02]], 14, snow);
    // the car: one curved shell, side on, snow on its shoulders
    const X = -2.05, Z = -2.35, hw = .78, prof = [[-2.05, .42], [-2.08, .72], [-1.95, .93], [-1.35, .99], [-.92, 1.03], [-.52, 1.40], [-.2, 1.47], [.55, 1.47], [.85, 1.40], [1.32, 1.02], [1.75, .97], [2.02, .86], [2.08, .62], [2.04, .42]], body_ = C('#7a2f3c'), n = 12, rows = [];
    const sm = []; for (let i = 0; i < prof.length - 1; i++) for (let k = 0; k < 4; k++) { const g = j => prof[Math.max(0, Math.min(prof.length - 1, j))], u = k / 4, f = e => .5 * (2 * g(i)[e] + (g(i + 1)[e] - g(i - 1)[e]) * u + (2 * g(i - 1)[e] - 5 * g(i)[e] + 4 * g(i + 1)[e] - g(i + 2)[e]) * u * u + (3 * g(i)[e] - g(i - 1)[e] - 3 * g(i + 1)[e] + g(i + 2)[e]) * u ** 3); sm.push([f(0), f(1)]) } sm.push(prof.at(-1));
    sm.forEach((p, i) => { const a = sm[Math.max(0, i - 1)], b = sm[Math.min(sm.length - 1, i + 1)], N = norm([-(b[1] - a[1]), b[0] - a[0], 0]), row = []; for (let j = 0; j <= n; j++) { const v = j / n * 2 - 1, e = Math.pow(Math.abs(v), 5), w = p[1] > 1.05 ? hw * (1 - (p[1] - 1.05) * .32) : hw, ny = norm([N[0] * (1 - e), Math.max(.05, N[1]) * (1 - e * .8), Math.sign(v) * e * 1.4]), top = N[1] > .72 && p[1] > .85 && Math.abs(v) < .93; row.push(m.add([X + p[0], p[1] - e * .06 + (top ? .035 : 0), Z + v * w], ny, top ? snow : body_)) } rows.push(row) });
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < n; j++) { m.tri(rows[i][j], rows[i + 1][j], rows[i][j + 1]); m.tri(rows[i][j + 1], rows[i + 1][j], rows[i + 1][j + 1]) }
    { const zf = Z + hw - .02, cen = m.add([X, .62, zf], [0, 0, 1], body_), id = sm.map(p => m.add([X + p[0], p[1] - .05, p[1] > 1.05 ? Z + hw * (1 - (p[1] - 1.05) * .32) : zf], [0, .25, .97], body_)); for (let i = 0; i < id.length - 1; i++) m.tri(cen, id[i], id[i + 1]); m.tri(cen, id.at(-1), id[0]) }
    const wz = y => Z + hw * (1 - (y - 1.05) * .32) + .012, gl_ = C('#f2b56a', .75), gd = C('#c98a55', .5); m.quad([X - .80, 1.06, wz(1.06)], [X - .02, 1.06, wz(1.06)], [X - .02, 1.38, wz(1.38)], [X - .46, 1.38, wz(1.38)], [0, 0, 1], [gd, gl_, gl_, gd]); m.quad([X + .05, 1.06, wz(1.06)], [X + 1.12, 1.06, wz(1.06)], [X + .78, 1.38, wz(1.38)], [X + .05, 1.38, wz(1.38)], [0, 0, 1], [gl_, gd, gd, gl_]);
    box(m, X - 2.1, .5, Z + hw - .06, X + 2.1, .57, Z + hw + .015, C('#b9c0dc')); box(m, X + .12, .92, Z + hw - .02, X + .30, .95, Z + hw + .03, C('#d5daf0')); box(m, X + 1.98, .68, Z + .42, X + 2.1, .84, Z + .70, C('#ffe9b0', 1)); box(m, X - 2.11, .68, Z + .46, X - 2.02, .84, Z + .72, C('#e0344a', .9));
    for (const x of [-1.32, 1.36]) { arcs(m, X + x, .33, Z + hw + .03, .001, .33, 0, TAU, 28, C('#12142a'), .12); arcs(m, X + x, .33, Z + hw + .04, .001, .19, 0, TAU, 24, C('#a9b2d4')); arcs(m, X + x, .33, Z + hw + .045, .001, .06, 0, TAU, 16, C('#5a608c')) }
    for (const [x, zz, a, b] of [[-5, -3.2, 2.2, .35], [5.6, -3.1, 2.6, .4], [.1, -3.35, .8, .22], [-2.1, -1.5, 2.6, .05]]) { const id = [], q = m.add([x, b, zz], [0, 1, 0], snow); for (let i = 0; i <= 20; i++) { const t = i / 20 * TAU; id.push(m.add([x + Math.cos(t) * a, .005, zz + Math.sin(t) * .55], norm([Math.cos(t) * .3, 1, Math.sin(t) * .5]), snow)) } for (let i = 0; i < 20; i++) m.tri(q, id[i + 1], id[i]) }
    const fl = new Mesh(), F = [...WORLD[2].floor, 0]; fl.quad([-40, 0, 9], [40, 0, 9], [40, 0, -9], [-40, 0, -9], [0, 1, 0], F); const bk = new Mesh(); bk.quad([-40, 0, -9], [40, 0, -9], [40, 9, -9], [-40, 9, -9], [0, 0, 1], C('#26305c', .6));
    const st = q => ({ v: buf(gl.ARRAY_BUFFER, new Float32Array(q.v)), i: buf(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(q.i)), n: q.i.length }); Object.assign(ROOM[2], { set: st(m), floor: st(fl), back: st(bk) });
  }

  let lost = false, IMG = null;
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; const heal = () => { if (!lost) return; if (document.hidden) { setTimeout(heal, 1500); return } try { const k = 'style.heal', n = +sessionStorage.getItem(k) || 0; if (Date.now() - n > 6e4) { sessionStorage.setItem(k, Date.now()); location.reload() } } catch { } }; setTimeout(heal, 5000) }); cv.addEventListener('webglcontextrestored', () => { init(...IMG); lost = false });
  function init(img, img2) {
    IMG = [img, img2]; gl = cv.getContext('webgl', { antialias: true, alpha: false, stencil: true, premultipliedAlpha: true, powerPreference: 'high-performance' }); if (!gl) throw Error('no webgl');
    gl.getExtension('OES_element_index_uint'); gl.getExtension('OES_standard_derivatives'); PB = prog(VB, FB, ['p', 'n', 'c', 'b', 'w', 'u', 'hp', 'hn']); PR = prog(VR, FR, ['p', 'n', 'c']); PS = prog(VS, FS, ['p']); PBD = prog(VB, FDB, ['p', 'n', 'c', 'b', 'w', 'u', 'hp', 'hn']); PRD = prog(VR, FD, ['p', 'n', 'c']); shN = 0; shT = null; blank = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, blank); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255])); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); quad = buf(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]));
    const up = q => ({ v: buf(gl.ARRAY_BUFFER, bytes(q.v)), i: buf(gl.ELEMENT_ARRAY_BUFFER, bytes(q.i)), n: q.t, s: q.s, h: q.h && buf(gl.ARRAY_BUFFER, bytes(q.h)) }), G = {};
    for (const k in BODY) { const q = BODY[k]; if (q.i instanceof Uint8Array) G[k] = up(q); else { const v = buf(gl.ARRAY_BUFFER, bytes(q.v)); for (const f in q.i) { const b = bytes(q.i[f]); G[k + ':' + f] = { v, i: buf(gl.ELEMENT_ARRAY_BUFFER, b), n: b.length / 4, s: b.length / 4 } } } }
    for (const k in WEAR) G[k] = up(WEAR[k]); LOOKS.old = LOOKS.rob.map(n => n === 'hair_tail' ? 'hair_bun' : n); WEAR.old_ = WEAR.rob_; G.old_ = G.rob_; for (const k in LOOKS) { M[k] = LOOKS[k].map(n => G[n]); M[k + '_'] = [G[k + '_']] } // a look: a body plus what she puts on
    const tex = im => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); const x = gl.getExtension('EXT_texture_filter_anisotropic'); if (x) gl.texParameterf(gl.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, 4); return t };
    let im2 = img2; const mx = gl.getParameter(gl.MAX_TEXTURE_SIZE); if (im2.width > mx) { im2 = document.createElement('canvas'); im2.width = mx; im2.height = mx / 2; im2.getContext('2d').drawImage(img2, 0, 0, mx, mx / 2) } face = tex(img); paint = tex(im2);
    dv = gl.createBuffer(); di = gl.createBuffer(); buildRoom(1); buildRoom(0); buildStreet(); gl.enable(gl.DEPTH_TEST); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  // ---- the light's own view ----
  const SHR = 2.5, SM = new Float32Array(16); let casting = false, shOn = false, shT, shF, shD, shN = 0, blank, PBD, PRD, want = 2048;
  function shadows(n) { want = n }
  function shadowSetup() { shN = want; if (shT) { gl.deleteTexture(shT); gl.deleteFramebuffer(shF); gl.deleteRenderbuffer(shD); shT = null } if (!shN) return; shN = Math.min(shN, gl.getParameter(gl.MAX_RENDERBUFFER_SIZE), gl.getParameter(gl.MAX_TEXTURE_SIZE));
    shT = gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, shT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, shN, shN, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    shD = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, shD); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, shN, shN); shF = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, shF); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, shT, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, shD);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) shT = null; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE0) }
  function castShadows(act, solids) {
    if (shN !== want) shadowSetup(); shOn = !!shT; if (!shOn) return;
    const b = WORLD[cw].key, r = norm(cross([0, 1, 0], b)), u = cross(b, r), px = 2 * SHR / shN, c = [cam.C[0], 1.0, 0], cx = Math.round(dot(c, r) / px) * px, cy = Math.round(dot(c, u) / px) * px, cz = dot(c, b), F = 5; for (let i = 0; i < 3; i++) { SM[i * 4] = r[i] / SHR; SM[i * 4 + 1] = u[i] / SHR; SM[i * 4 + 2] = -b[i] / F; SM[i * 4 + 3] = 0 } SM[12] = -cx / SHR; SM[13] = -cy / SHR; SM[14] = cz / F; SM[15] = 1;
    casting = true; const cl0 = clipV; clipV = [0, 0, 0, 0]; gl.bindFramebuffer(gl.FRAMEBUFFER, shF); gl.viewport(0, 0, shN, shN); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND);
    for (const p of act) { if (p.far || Math.abs(p.sk.J.pel[0] - cam.C[0]) > 3.2) continue; body(p.mesh, p.sk, { ...p.opt, far: true }); if (p.skirt) dyn(skirtMesh(p.skirt, SK_IN), 0, 1); if (p.tail) dyn(tailMesh(p.tail, [0, 0, 0], 36), 0, 1) }
    if (solids && solids.length) dyn(propMesh(solids), 0, 1);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); casting = false; clipV = cl0;
  }
  function resize(w, h, r) { ratio = r; W = cv.width = Math.round(w * r); H = cv.height = Math.round(h * r) }
  let cw = 0, clipV = [0, 0, 0, 0], her = [0, 0, 0];
  function use(p) { gl.useProgram(p.P); const u = p.u, w = WORLD[cw]; gl.uniformMatrix4fv(u.uM, false, casting ? SM : cam.m); if (u.uSh) { gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, shOn && !casting ? shT : blank); gl.uniform1i(u.uSh, 2); gl.uniformMatrix4fv(u.uSM, false, SM); gl.uniform2f(u.uShK, shOn && !casting ? 1 : 0, 1 / (2 * SHR)); gl.activeTexture(gl.TEXTURE0); u.uShC && gl.uniform3fv(u.uShC, cw === 2 ? [.34, .38, .62] : cw ? [.62, .46, .42] : [.34, .22, .36]) } gl.uniform4fv(u.uClip, clipV); if (u.uKey) { gl.uniform3fv(u.uKey, w.key); gl.uniform3fv(u.uKeyC, w.keyC); gl.uniform3fv(u.uSky, w.amb); gl.uniform3fv(u.uGnd, w.gnd); gl.uniform3fv(u.uEye, cam.eye); gl.uniform3fv(u.uFog, w.fog); gl.uniform2fv(u.uFogR, w.fogR); u.uRim && gl.uniform3fv(u.uRim, w.rim) } return u }
  const attr = (n, s, l) => { for (let i = 0; i < 8; i++) i < n ? gl.enableVertexAttribArray(i) : gl.disableVertexAttribArray(i); l.forEach(([c, t, nm, o], i) => gl.vertexAttribPointer(i, c, t, nm, s, o)) };
  const NOHI = new Float32Array(27);
  function body(mesh, sk, o = {}) {
    const kind = mesh.replace('_', ''), u = use(casting ? PBD : PB), L = M[(o.solid || o.flip || o.far) ? kind + '_' : mesh], bind = q => { gl.bindBuffer(gl.ARRAY_BUFFER, q.v); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, q.i); attr(6, 28, [[3, gl.SHORT, true, 0], [4, gl.BYTE, true, 8], [4, gl.UNSIGNED_BYTE, true, 12], [4, gl.UNSIGNED_BYTE, false, 16], [4, gl.UNSIGNED_BYTE, true, 20], [2, gl.UNSIGNED_SHORT, true, 24]]); const e = q.h ? o.ease || 0 : 0; gl.uniform1f(u.uEase, e); if (e) { gl.bindBuffer(gl.ARRAY_BUFFER, q.h); for (const i of [6, 7]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.SHORT, true, 12, (i - 6) * 6) } } };
    gl.uniform4fv(u.B, sk.m); gl.uniform1fv(u.uHi, o.hi || NOHI); gl.uniform4fv(u.uHiC, o.hiC || [1, .85, .6, 1]); gl.uniform4fv(u.uFlat, o.flat || [0, 0, 0, 0]); gl.uniform1f(u.uFlip, o.flip ? -1 : 1); gl.uniform4fv(u.uSolid, o.solid || [0, 0, 0, 0]); gl.uniform4fv(u.uC80, o.c80 || [0, 0, 0, 0]); gl.uniform4fv(u.uC90, o.c90 || [0, 0, 0, 0]); gl.uniform4fv(u.uHair, o.hair || [.135, .088, .088, 1]); gl.uniform3fv(u.uSkin, o.skin || [1, 1, 1]); gl.uniform3fv(u.uCloth, o.cloth || [1, 1, 1]); gl.uniform1f(u.uGlow, 1); gl.uniform1f(u.uAl, 1); gl.uniform1f(u.uSuit, o.suit || 0); gl.uniform4fv(u.uMood, (!o.solid && !o.far && o.mood) || [0, 0, 0, 0]); gl.uniform4fv(u.uFeel, (!o.solid && !o.far && o.feel4) || [0, 0, 0, 0]); gl.uniform2fv(u.uGaze, o.gaze || [0, 0]); gl.uniform4fv(u.uShape, o.bones || [0, 0, 0, 0]); gl.uniform4fv(u.uLook, o.look || [0, 0, 0, 0]); gl.uniform3fv(u.uIris, o.iris || [.50, .29, .15]); gl.uniform1f(u.uKind, kind === 'man' ? 2 : kind === 'rob' || kind === 'old' ? 1 : 0); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, face); gl.uniform1i(u.uFace, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, paint); gl.uniform1i(u.uPaint, 1); gl.activeTexture(gl.TEXTURE0);
    for (const q of L) { bind(q); if (q.s) gl.drawElements(gl.TRIANGLES, q.s, gl.UNSIGNED_INT, 0) }
    if (!o.solid && !o.far) for (const q of L) if (q.n > q.s) { bind(q); gl.enable(gl.BLEND); gl.depthMask(false); if (kind === 'bal') { gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(0, -1400) } gl.enable(gl.CULL_FACE); for (const f of [gl.FRONT, gl.BACK]) { gl.cullFace(f); gl.drawElements(gl.TRIANGLES, q.n - q.s, gl.UNSIGNED_INT, q.s * 4) } gl.disable(gl.CULL_FACE); gl.disable(gl.POLYGON_OFFSET_FILL); gl.depthMask(true); gl.disable(gl.BLEND) }
  }
  function solid(q, kind, off = [0, 0, 0], al = 1, flip) { const u = use(casting ? PRD : PR); gl.bindBuffer(gl.ARRAY_BUFFER, q.v); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, q.i); attr(3, 40, [[3, gl.FLOAT, false, 0], [3, gl.FLOAT, false, 12], [4, gl.FLOAT, false, 24]]); gl.uniform3fv(u.uO, off); gl.uniform1f(u.uFlip, flip ? -1 : 1); gl.uniform1f(u.uKind, kind); gl.uniform1f(u.uAlpha, al); gl.uniform3fv(u.uHer, her); gl.uniform3fv(u.uPool, WORLD[cw].pool); gl.drawElements(gl.TRIANGLES, q.n, gl.UNSIGNED_SHORT, 0) }
  function up1(m) { gl.bindBuffer(gl.ARRAY_BUFFER, dv); gl.bufferData(gl.ARRAY_BUFFER, m.v instanceof Float32Array ? m.v : new Float32Array(m.v), gl.STREAM_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, di); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.i instanceof Uint16Array ? m.i : new Uint16Array(m.i), gl.STREAM_DRAW); return { v: dv, i: di, n: m.i.length } }
  function dyn(m, kind, al, flip) { solid(up1(m), kind, [0, 0, 0], al, flip) }
  const SK_IN = { top: hex('#4c1c36'), low: hex('#7c3655'), a0: .99, a1: .90, len: .70, hem: [[7, .3, .06]], n: 19, ph: .4, out: .016, f: .7 }, SK_MID = { top: hex('#652a48'), low: hex('#a75f7b'), a0: .72, a1: .50, len: .66, hem: [[8, 1.1, .20]], n: 15, ph: 2.1, out: .042, f: 1.1 }, SK_OUT = { top: hex('#8a4662'), low: hex('#f2cbbb'), a0: .46, a1: .40, len: .62, hem: [[6, .2, .26], [2, 1.57, .12]], n: 11, ph: 4.4, out: .066, f: 1.5, pan: hex('#e6b8a6') };
  function skirt(C, tint, flip, far) { for (const L of far || flip ? [SK_IN, SK_OUT] : [SK_IN, SK_MID, SK_OUT]) { const q = tint ? { ...L, top: L.top.map((v, i) => Math.min(1, v * tint[i])), low: L.low.map((v, i) => Math.min(1, v * tint[i])) } : L, m = up1(skirtMesh(C, q, !flip && !far)); gl.enable(gl.BLEND); gl.enable(gl.CULL_FACE); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(0, -2600); gl.depthMask(L === SK_IN); gl.cullFace(gl.BACK); solid(m, 2, [0, 0, 0], 1, flip); gl.cullFace(gl.FRONT); solid(m, 2, [0, 0, 0], 1, flip); gl.disable(gl.CULL_FACE); gl.disable(gl.POLYGON_OFFSET_FILL); gl.depthMask(true); gl.disable(gl.BLEND) } }

  function propMesh(list) {
    const m = new Mesh(); for (const q of list) {
      const p = q.p, d = q.d;
      if (q.k === 'gun') { const c = [.13, .10, .12, 0]; box(m, Math.min(p[0], p[0] + d * .20), p[1] + .012, p[2] - .012, Math.max(p[0], p[0] + d * .20), p[1] + .05, p[2] + .012, c); box(m, Math.min(p[0] - d * .012, p[0] + d * .03), p[1] - .075, p[2] - .011, Math.max(p[0] - d * .012, p[0] + d * .03), p[1] + .02, p[2] + .011, c) }
      else if (q.k === 'bullet') { m.quad([p[0], p[1] - .010, p[2]], [p[0], p[1] + .010, p[2]], [p[0] - d * 1.2, p[1] + .002, p[2]], [p[0] - d * 1.2, p[1] - .002, p[2]], [0, 0, 1], [[1, .72, .4, 1], [1, .72, .4, 1], [1, .5, .35, .2], [1, .5, .35, .2]]) }
      else if (q.k === 'desk') { const x = q.x, H = q.h, C = (h, e = 0) => [...hex(h), e], wood = C(q.kind ? '#8a5a3c' : '#74382f'), lit = C(q.kind ? '#a9714b' : '#8f4a3b'), brass = C('#dba05a'), z0 = -1.35, z1 = .44;
        box(m, x - .27, 0, z0 - .02, x + .27, .07, z1 + .02, C('#4a2422')); box(m, x - .24, .07, z0, x + .24, H - .11, z1, wood); box(m, x - .25, H - .11, z0 - .01, x + .25, H - .07, z1 + .01, brass); box(m, x - .29, H - .07, z0 - .05, x + .29, H, z1 + .05, C('#fff1dc'));
        box(m, x - .18, .16, z1, x + .18, H - .20, z1 + .012, lit); box(m, x - .14, .20, z1 + .012, x + .14, H - .24, z1 + .02, wood); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const a = z0 + .1 + i * .57; box(m, Math.min(x + s * .24, x + s * .252), .16, a, Math.max(x + s * .24, x + s * .252), H - .20, a + .45, lit) }
        if (!q.kind) { lathe(m, x, -.95, [[H, .07], [H + .02, .07], [H + .03, .012], [H + .27, .012]], 14, brass); lathe(m, x, -.95, [[H + .24, .125], [H + .30, .11], [H + .35, .05], [H + .355, .001]], 18, C('#2f8a68', .55)) } else { box(m, x - .12, H, -1.0, x + .12, H + .05, -.72, C('#c8574a')); box(m, x - .11, H + .05, -.98, x + .10, H + .09, -.74, C('#3e6d86')) } box(m, x - .10, H, -.58, x + .09, H + .015, -.38, C('#fffaf0')) }
      else if (q.k === 'gate') { const x = q.x, y = q.y, C = (h, e = 0) => [...hex(h), e], z0 = -3.9, z1 = .62; box(m, x - .20, 3.0, z0, x + .20, 3.42, z1 + .05, C('#fff0da')); box(m, x - .23, 3.42, z0, x + .23, 3.5, z1 + .08, C('#e6b98c'));
        box(m, x - .10, 0, z0, x + .10, 3.0, z0 + .9, C('#f3d8b4')); const n = Math.ceil((3.0 - y) / .13); for (let i = 0; i < n; i++) { const a = y + .10 + i * .13, b = Math.min(3.0, a + .115); if (a < 3) box(m, x - .025 - (i % 2) * .008, a, z0 + .9, x + .025 + (i % 2) * .008, b, z1, C(i % 2 ? '#8a97ab' : '#a3afc0')) }
        box(m, x - .05, y, z0 + .9, x + .05, y + .10, z1 + .01, C('#c93a2c')); for (let i = 0; i < 9; i++) box(m, x - .053, y + .02, z0 + 1.05 + i * .40, x + .053, y + .08, z0 + 1.25 + i * .40, C('#ffe3b0')) }
      else if (q.k === 'exit') { const x = q.x, C = (h, e = 0) => [...hex(h), e], z = -3.78; box(m, x - 1.0, 0, z - .1, x + 1.0, 2.85, z, C('#fff3df')); for (const s of [-1, 1]) { const a = x + (s > 0 ? .04 : -.86); box(m, a, .05, z, a + .82, 2.62, z + .03, C('#6d3a34')); box(m, a + .09, .75, z + .03, a + .73, 2.5, z + .04, C('#7f9be8', .9)); box(m, a + .39, .75, z + .04, a + .43, 2.5, z + .055, C('#6d3a34')); box(m, x + s * .07 - .012, 1.0, z + .04, x + s * .07 + .012, 1.35, z + .10, C('#dba05a')) } }
      else if (q.k === 'bag') { const n = m.v.length / 10, C = (h, e = 0) => [...hex(h), e]; lathe(m, 0, 0, [[-.115, .001], [-.112, .075], [-.07, .118], [-.01, .122], [.045, .085], [.078, .034]], 20, C('#cfa56b')); lathe(m, 0, 0, [[.076, .036], [.092, .038], [.094, .030]], 16, C('#8a3b34')); lathe(m, 0, 0, [[.092, .030], [.125, .056], [.138, .050], [.128, .001]], 16, C('#dcb880'));
        const a = q.a || 0, cs = Math.cos(a), sn = Math.sin(a); for (let i = n; i < m.v.length / 10; i++) { const o = i * 10; for (const r of [0, 3]) { const x = m.v[o + r], y = m.v[o + r + 1]; m.v[o + r] = x * cs + y * sn + (r ? 0 : p[0]); m.v[o + r + 1] = y * cs - x * sn + (r ? 0 : p[1]) } m.v[o + 2] += p[2] } }
      else if (q.k === 'hat') { const s = m.v.length / 10; lathe(m, 0, 0, [[.0, .001], [.0, .165], [.012, .165], [.014, .100], [.095, .094], [.110, .080], [.112, .001]], 22, [...hex('#4b4f5e'), 0]); for (let i = s; i < m.v.length / 10; i++) { const o = i * 10, L = q.f, v = [m.v[o], m.v[o + 1], m.v[o + 2]], n = [m.v[o + 3], m.v[o + 4], m.v[o + 5]]; for (let r = 0; r < 3; r++) { m.v[o + r] = p[r] + L.x[r] * v[0] + L.y[r] * v[1] + L.z[r] * v[2]; m.v[o + 3 + r] = L.x[r] * n[0] + L.y[r] * n[1] + L.z[r] * n[2] } } }
      else { const R = .036; for (let i = 0; i < 9; i++) { const a = i * 2.4, r = R * (.35 + i * .075), x = [Math.cos(a) * .5, Math.sin(a) * .5, .7]; const o = [p[0] + d * (.05 - i * .003) , p[1] + Math.cos(a) * r * .6, p[2] + Math.sin(a) * r * .6], n = norm([d * .8, Math.cos(a), Math.sin(a)]), u = ortho(n, [0, 1, .2]), v = cross(n, u), s = .026 + i * .0012, c = mix([.62, .05, .16], [.95, .32, .38], i / 9); m.quad(add(add(o, u, s), v, s), add(add(o, u, -s), v, s), add(add(o, u, -s), v, -s), add(add(o, u, s), v, -s), n, [...c, .1]) } box(m, Math.min(p[0], p[0] - d * .26), p[1] - .004, p[2] - .004, Math.max(p[0], p[0] - d * .26), p[1] + .004, p[2] + .004, [.25, .38, .2, 0]) }
    } return m;
  }
  // nobody is ever quite still: they blink, their eyes wander, and whoever is speaking speaks
  const hs1 = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s) };
  // feel: [brow (- hard, + worried), smile (-1..1), lids shut, looking down, crooked smile, eyes wide, lips pressed]
  // eye: a point in the room she is looking at. The eyes arrive first and never sit perfectly still
  function face1(p, i) {
    const o = p.opt || {}; if (o.far) return o; const t = performance.now() / 1000 + i * 1.7, P = 2.7 + hs1(i + 3) * 1.6, k = Math.floor(t / P), at = hs1(k * 3.1 + i) * (P - .5), u = t - k * P - at, bl = x => x > 0 && x < .20 ? Math.sin(Math.min(1, x < .07 ? x / .14 : .5 + (x - .07) / .26) * Math.PI) : 0;
    const blink = Math.max(bl(u), hs1(k * 7.7 + i) > .75 ? bl(u - .27) : 0), g = Math.floor(t / 1.15 + hs1(i) * 5), f = o.feel || (p.mesh === 'bal' ? [.12, .35] : p.mesh === 'rob' || p.mesh === 'old' ? [-.25, .15, 0, 0, .4] : [-.6, -.2]);
    const syl = o.say ? Math.max(0, .42 + .58 * Math.sin(t * 15.3 + Math.sin(t * 3.1) * 2) * Math.sin(t * 5.7 + 1)) * o.say : 0, em = o.say ? .5 + .5 * Math.sin(t * 1.9 + i) : 0, w = Math.sin(t * .53 + i) * .06 + Math.sin(t * 1.31 + i * 2) * .04;
    const brow = f[0] || 0, sm = (f[1] || 0) + w * .5, shut = f[2] || 0, wide = f[5] || 0, press = f[6] || 0, look = [(hs1(g + i * 9) - .5) * .13, (hs1(g * 1.7 + i) - .5) * .07];
    if (o.eye) { const H = p.sk.O.head, d = norm(sub(o.eye, H.o)), z = norm(H.z), x = norm(H.x), y = norm(H.y), fz = Math.max(.35, dot(d, z)); look[0] = look[0] * .5 + cl(dot(d, x) / fz * .55, -.40, .40); look[1] = look[1] * .5 + cl(dot(d, y) / fz * .5, -.30, .22) } look[1] -= (f[3] || 0) * .24;
    return { ...o, mood: o.mood || [Math.min(1, Math.max(blink * 1.02, shut)), (brow < 0 ? brow : brow * .25) + wide * .7 + em * .22 + w, sm, syl > .02 ? syl : -press], feel4: o.feel4 || [Math.max(0, brow) + (sm < -.3 ? .2 : 0), Math.max(0, sm - .15) * .75 + Math.max(0, -brow) * .5 + shut * .3 - wide * .5, f[4] || 0, wide], gaze: o.gaze || look };
  }
  // people: [{mesh, sk, opt, cloth, robber, z}]
  function render(w, clip, scene) {
    if (lost) return;
    cw = w; clipV = clip ? [clip[0] * ratio, H - clip[1] * ratio, clip[2] * ratio, clip[3]] : [0, 0, 0, 0]; her = [scene.x, 0, 0]; const R = ROOM[w], Wd = WORLD[w]; gl.viewport(0, 0, W, H); castShadows(scene.people, (scene.props || []).filter(q => q.k === 'desk' || q.k === 'gate'));
    if (scene.first) { gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT) } gl.clear(gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT); gl.disable(gl.BLEND);
    { const u = use(PS); gl.uniform3fv(u.uA, Wd.sky[0]); gl.uniform3fv(u.uB2, Wd.sky[1]); gl.uniform3fv(u.uC2, Wd.sky[2]); gl.depthMask(false); gl.bindBuffer(gl.ARRAY_BUFFER, quad); attr(1, 8, [[2, gl.FLOAT, false, 0]]); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true) }
    const k0 = Math.round(cam.C[0] / MOD); solid(R.back, 0, [cam.C[0], 0, 0]); if (w === 2) solid(R.set, 0); else for (let k = k0 - 3; k <= k0 + 3; k++) { solid(R.mod, 0, [k * MOD, 0, 0]); if (((k % 2) + 2) % 2 === 0) { solid(R.far, 0, [k * MOD + (w ? 0 : cam.C[0] * .25 % MOD), 0, w ? -5.6 : -8.4]); if (w) { const a = scene.t * .12 + scene.erupt * 2, c = Math.cos(a), s = Math.sin(a), h = R.hubM, m = { v: h.v.slice(), i: h.i }; for (let i = 0; i < m.v.length; i += 10) { const x = m.v[i], y = m.v[i + 1]; m.v[i] = x * c - y * s + k * MOD; m.v[i + 1] = x * s + y * c + 2.75; m.v[i + 2] -= 5.6 } dyn(m, 0, 1) } } }
    const act = scene.people; for (const p of act) if (p.mirror) { body(p.mesh, p.sk, { ...p.opt, hi: null, flip: true }); if (p.skirt) skirt(p.skirt, p.tint, true); if (p.tail) dyn(tailMesh(p.tail, [.135, .088, .088], 36), 3, 1, true) }
    gl.enable(gl.BLEND); solid(R.floor, 1, [cam.C[0], 0, 0]);
    if (!shOn) { gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); gl.depthMask(false); const K = Wd.key; for (const p of act) if (!p.far) { body(p.mesh, p.sk, { flat: [-K[0] / K[1], 0, -K[2] / K[1] * .8, 1], solid: w === 2 ? [.06, .07, .22, .42] : w ? [.45, .24, .18, .26] : [.10, .01, .07, .42] }) } gl.depthMask(true); gl.disable(gl.STENCIL_TEST) } gl.disable(gl.BLEND);
    act.forEach((p, i) => { p.opt = face1(p, i) }); for (const p of act) { body(p.mesh, p.sk, p.opt); if (p.tail) dyn(tailMesh(p.tail, [.135, .088, .088]), 3, 1) }
    if (scene.props && scene.props.length) dyn(propMesh(scene.props), 0, 1);
    for (const p of act) if (p.skirt) skirt(p.skirt, p.tint, false, p.far || p.opt.far);
    if (scene.ghost) { const g = scene.ghost; gl.enable(gl.BLEND); gl.colorMask(false, false, false, false); body(g.mesh, g.sk, { solid: [0, 0, 0, 1] }); gl.colorMask(true, true, true, true); gl.depthFunc(gl.LEQUAL); body(g.mesh, g.sk, { solid: g.col, hi: g.hi, hiC: g.hiC }); gl.depthFunc(gl.LESS); gl.disable(gl.BLEND) }
    // light you can almost touch
    { const m = new Mesh(), x = scene.x; gl.enable(gl.BLEND); gl.depthMask(false); const c = w === 2 ? [1, .74, .42] : w ? [1, .93, .76] : [1, .74, .60]; for (let i = 0; i < 5; i++) { const a = x - 2.6 + i * .55, wd = .5 + i % 2 * .3, z = -1.6 + i * .35, al = (w === 2 ? 0 : w ? .05 : .085); m.quad([a - wd, 0, z], [a + wd, 0, z], [a + wd * .4 - 2.4, 7, z], [a - wd * .4 - 2.4, 7, z], [0, 0, 1], [[...c, al * .15], [...c, al * .15], [...c, al], [...c, al]]) } dyn(m, 4, 1); gl.depthMask(true); gl.disable(gl.BLEND) }
  }
  function mask(sk, k) { const o = new Float32Array(27); if (!k) return o; const put = l => l.forEach(([n, v]) => o[BI[n]] = v), S = sk.S[k[1]]; if (k === 'pel') put([['pelvis', 1], ['spine', .5]]); else if (k === 'ch') put([['chest', 1], ['spine', .5]]); else if (k === 'hd') put([['head', 1], ['neck', .6]]); else if (k[0] === 'h') put([['hand' + S, 1], ['fa' + S, .8], ['elH' + S, .5], ['ua' + S, .25]]); else if (k[0] === 'e') put([['ua' + S, .8], ['elH' + S, 1], ['fa' + S, .5], ['shH' + S, .3]]); else if (k[0] === 't') put([['foot' + S, 1], ['toe' + S, 1], ['sh' + S, .8], ['knH' + S, .4], ['th' + S, .2]]); else if (k[0] === 'k') put([['th' + S, .8], ['knH' + S, 1], ['sh' + S, .45], ['hipH' + S, .3]]); return o }
  return { trunkOf, solidOf, place, waist, unpack, cv, init, resize, shadows, look, proj, unproj, cam, skeleton, cloth, render, mask, cloths, hex, WORLD };
})();
