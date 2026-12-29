// Generated from 玄锋 by 实时演示工程/双锋/port.py. All poses are evaluated in object space.
window.startScene(({gl,program,target,set,draw,screen,meshes,maps,pose,bind}) => {
  const glsl = {
    common: `
#define PI 3.14159265
#define TAU 6.28318531
struct Shot {
    float span,ty,tz,az,el,roll,fov,cx,cy,aperture;
    float sx,sy,zoom,blur,turn,time;
    float width,height,jx,jy,ax,ay,inv,frame;
};
const vec3 sun=vec3(1.,.38,.083);
const vec3 fire=vec3(1.,.187,.012);
const vec3 amber=vec3(1.,.645,.305);
const vec3 steel=vec3(.79,.893,1.);
struct Projection {
    vec3 z,x,y,eye;
    float distance;
    vec2 lens;
};
vec3 crown(vec3 v,float t,bool dir);
struct Quad {vec4 position ; vec2 uv;};
const vec3 iceLight=vec3(.363,.657,.96);
const vec3 boltLight=vec3(.704,.842,1.);
struct Piece{ vec4 pivot,fallen,air,angles; };
struct Forging {vec3 p,n; vec2 uv; float m,mechanism,occlusion,pad;};
struct Surface {
    vec4 proj ;
    vec3 point,orig,n;
    vec2 uv;
    float kind ;
    float occlusion ;
    float turn ;
    float depth;
};
struct Glacier{vec4 pos;vec3 world,n;float depth;};
struct Reed{
    vec4 pos ;
    vec4 light;
    vec4 grain;
    float range; float depth;
};
const vec2 pointReed[6]=vec2[6](vec2(-1,0),vec2(1,0),vec2(-1,1),vec2(-1,1),vec2(1,0),vec2(1,1));
struct Spark {vec4 pos; vec2 uv;vec3 rgb;float gain;};
const vec2 cornersL[6]=vec2[6](vec2(0,-1),vec2(1,-1),vec2(0,1),vec2(0,1),vec2(1,-1),vec2(1,1));
struct Grain{vec4 pos ; vec2 uv; vec3 rgb;};
const vec2 splat[6]=vec2[6](vec2(-1,-1),vec2(1,-1),vec2(-1,1),vec2(-1,1),vec2(1,-1),vec2(1,1));
struct Mist {vec4 screen; vec2 uv; vec4 shift;vec3 tint;float fade;};
layout(std140) uniform SceneBlock { Shot shot; };
#define saturate(x) clamp((x),0.,1.)

uniform highp sampler2D relicTable;
Piece relic(int index){
    ivec2 p=ivec2(index*4,0);
    return Piece(texelFetch(relicTable,p,0),texelFetchOffset(relicTable,p,0,ivec2(1,0)),
      texelFetchOffset(relicTable,p,0,ivec2(2,0)),texelFetchOffset(relicTable,p,0,ivec2(3,0)));
}
`,
    attributes: `
layout(location=0) in vec3 xyz;
layout(location=1) in vec3 normalIn;
layout(location=2) in vec3 aUVW;
layout(location=3) in vec3 aProps;
uniform vec3 origin, span;
`,
    sq: `
float sq(float x){return x*x;}
`,
    g: `
float g(float u){return exp(-u*u);}
`,
    hash3: `
vec3 hash3(float p){
    vec3 p3=fract(vec3(p)*vec3(.1031,.1030,.0973));
    p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.xxy+p3.yzz)*p3.zyx);
}
`,
    hash: `
float hash(vec2 a){
    vec3 p=fract(vec3(a.xyx)*.1031);
    p+=dot(p,p.yzx+33.33);
    return fract((p.x+p.y)*p.z);
}
`,
    rot: `
vec2 rot(vec2 a,float phi){return vec2(dot(a,vec2(cos(phi),-sin(phi))),dot(a,vec2(sin(phi),cos(phi))));}
`,
    aspect: `
float aspect(Shot s){return s.width/s.height;}
`,
    hit: `
float hit(float t){ return smoothstep(16.974,17.011,t)*exp(-max(t-17.011,0.)*5.);}
`,
    click: `
float click(float t){return smoothstep(16.957,16.995,t)*exp(-max(0.,t-17.004)*9.);}
`,
    awakened: `
float awakened(float t){return (.13*smoothstep(7.74,8.67,t)+.24*smoothstep(10.25,11.43,t)+.63*smoothstep(16.72,16.982,t))*(1.-.55*smoothstep(17.65,24.96,t));}
`,
    camera: `
Projection camera(Shot s){
    Projection c;
    c.z=vec3(sin(s.az)*cos(s.el),sin(s.el),cos(s.az)*cos(s.el));
    vec3 r=vec3(cos(s.az),0,-sin(s.az)), u=cross(c.z,r);
    c.x=r*cos(s.roll)-u*sin(s.roll);
    c.y=u*cos(s.roll)+r*sin(s.roll);
    c.distance=s.span*.5/tan(.5*s.fov);
    c.lens=vec2(s.ax,s.ay)*s.aperture;
    vec3 focus=vec3(s.sx,s.ty,s.tz);
    if(s.time>=20.9)focus=crown(focus,s.time,false);
    c.eye=focus+c.z*c.distance;
    return c;
}
`,
    project: `
vec4 project(vec3 pos,Projection c,Shot s){
    vec3 v=pos-c.eye;
    float d=-dot(v,c.z);
    vec2 p=(vec2(dot(v,c.x),dot(v,c.y))+c.lens*(d/c.distance-1.))*(2.*c.distance/s.span);
    p.y*=aspect(s);
    p+=vec2(2.*s.cx-1.+2.*s.jx/s.width,1.-2.*s.cy+2.*s.jy/s.height)*d;
    
    
    float nearRatio=smoothstep(16.70,17.0,s.time)*.106*(1.-smoothstep(17.20,17.41,s.time));
    if(s.time>=20.9)nearRatio=.046+.334*smoothstep(24.74,25.18,s.time);
    float zFront=.035+nearRatio*c.distance;
    return vec4(p,d-zFront,d);
}
`,
    arcEvent: `
float arcEvent(float t,float start,float decay){
    return smoothstep(start-.022,start+.004,t)*exp(-max(0.,t-start)*decay);
}
`,
    thunder: `
float thunder(float t){
    return .43*arcEvent(t,3.386,7.)+.156*arcEvent(t,3.604,12.)+.427*arcEvent(t,7.94,9.)+.24*arcEvent(t,8.143,12.)+
        1.64*arcEvent(t,9.771,7.)+.41*arcEvent(t,10.28,7.)+.58*arcEvent(t,10.84,10.)+.28*arcEvent(t,11.62,6.)+
        .38*arcEvent(t,12.742,11.)+.136*arcEvent(t,14.08,13.)+2.32*arcEvent(t,17.,6.9)+.331*arcEvent(t,17.918,9.)+
        .268*arcEvent(t,18.91,12.);
}
`,
    storm: `
float storm(float t){return .22+.78*smoothstep(.41,3.68,t);}
`,
    grip: `
float grip(float t){float h=saturate((t-16.695)/.298);return h*h*(1.57-.57*h);}
`,
    rouse: `
float rouse(float t){return smoothstep(7.84,8.23,t);}
`,
    bearing: `
float bearing(float t){
    float a=-.072+.158*smoothstep(17.29,20.85,t);
    float rise=smoothstep(19.18,21.43,t);
    float original=mix(a,1.726+.046*sin(1.22*t-.71)+.146*smoothstep(22.33,25.68,t),rise);
    float rest=PI*.5+.0061*sin((t-26.1)*1.63)+.0021*sin(t*2.53);
    return mix(original,rest,smoothstep(24.555,25.61,t));
}
`,
    crown: `
vec3 crown(vec3 v,float t,bool dir){
    float settle=smoothstep(19.34,21.44,t);
    if(!dir)v.y+=4.655;
    v.xy=rot(v.xy,bearing(t));
    float calm=smoothstep(24.555,25.61,t);
    float yaw=mix(settle*(.107*sin((t-21.44)*1.52)-.125),-.036+.034*sin((t-27.1)*.97),calm);
    v.xz=rot(v.xz,yaw);
    v.yz=rot(v.yz,mix(.065+settle*(.158*sin(t*1.38)+.171),.116+.045*sin((t-26.12)*1.32),calm));
    if(!dir){
        v.y+=31.28+.126*sin((t-17.12)*2.82)-.19*arcEvent(t,17.,10.);
        v.y+=.249*settle*sin((t-21.37)*1.28);
    }
    return v;
}
`,
    lift: `
float lift(float t,float rnd){return smoothstep(9.646+.076*rnd,11.94+.36*rnd,t);}
`,
    transform: `
vec3 transform(vec3 p,Piece item,int index,float t,bool dir){
    if(t>=17.)return crown(p,t,dir);
    float key=item.pivot.w;
    vec3 h=hash3(key),mid=item.pivot.xyz;
    float a=grip(t), u=lift(t,h.r);
    vec3 pos=item.fallen.xyz;
    float hum=smoothstep(7.89,9.55,t)*(1.-smoothstep(9.73,10.19,t));
    float tremor=hum*(.016*sin(54.*t+key)+.013*sin(76.*t+key*2.));
    pos.y+=tremor+.165*hum+.021*arcEvent(t,7.94,12.);
    vec3 ang=vec3(item.air.w+tremor,item.fallen.w,0.);
    if(t>9.62){
        float midflight=sin(PI*u);
        vec3 v=mix(pos,item.air.xyz,u);
        v.xz=rot(v.xz,midflight*(.431+.56*h.b));
        v.y+=midflight*(1.9+3.4*h.g);
        
        v.xz=rot(v.xz,sin(PI*a)*.193);
        
        vec3 slot=mid;
        slot.y-=max(0.,-mid.y-1.11)*.497;
        pos=mix(v,crown(slot,t,false),a);
        ang=mix(ang,item.angles.xyz,u)+(h-.5)*midflight*6.7;
        ang=mix(ang,vec3(.07,0.,bearing(t)),a);
    }
    if(!dir){
        p-=mid;
        if(index>=6)p*=1.-.69*smoothstep(.73,1.,a);
    }
    p.yz=rot(p.yz,ang.x);p.xz=rot(p.xz,ang.y);p.xy=rot(p.xy,ang.z);
    if(!dir)p+=pos;
    return p;
}
`,
    shore: `
float shore(vec2 p){return smoothstep(38.5,40.,length(p));}
`,
    land: `
float land(vec2 p){
    return smoothstep(39.,58.,length(p))*(.13+.11*sin(.196*p.x+.22*p.y)+.053*sin(.86*p.x+.52*p.y)+.07*sin(p.y*.48+p.x*.4));
}
`,
    shock: `
float shock(float t){return max(t-17.056,0.)*151.;}
`,
    gateCenter: `
vec2 gateCenter(Shot s){return vec2(.499+.037*sin(s.az*1.6),.226+.035*sin(1.83*s.time));}
`,
    cloudSeal: `
vec4 cloudSeal(vec2 uv,Shot s,highp sampler2D disc,highp sampler2D noise){
    float t=s.time-8.73;
    vec2 c=gateCenter(s);
    vec2 d=(uv-c)*vec2(aspect(s),1.);
    float tilt=.28+.034*cos(t*1.08);
    d.y/=tilt;
    float depth=1./max(.28,1.-.19*d.y);
    vec2 u=d*depth/(.96+s.zoom*.85);
    float angle=atan(u.y,u.x),r=length(u);
    float spin=.215*t+s.az*.18+.67*smoothstep(2.37,3.55,t);
    vec2 uA=rot(u,spin);
    vec2 uB=rot(u,-spin*1.41+.2);
    float a=textureLod(disc,.5+uA,float(.64)).r;
    float b=textureLod(disc,.5+uB,float(.64)).g;
    vec4 fog=texture(noise,u*.83+vec2(-.063*t,.32+t*.028));
    vec3 clouds=texture(noise,rot(u*1.91,.092*t)).rgb;
    float coverage=smoothstep(-.012,.172,.035+smoothstep(.18,1.94,t)*.648-r-.08*fog.b);
    float influence=saturate(.44+.74*clouds.r+.34*fog.g-.33*clouds.b)*coverage;
    float dials=(a+b)*influence*(1.-smoothstep(.489,.503,r));
    float turnHot=.42+1.16*sq(sin(angle*2.-spin*2.5+.53*r))+.62*sq(sin(angle*3.+spin*1.6));
    float th=thunder(s.time);
    float guide=exp(-abs(r-.444)*69.)*.18+g((r-.375)*48.)*.16+g((r-.25)*28.)*.13;
    float erratic=.5+.41*clouds.g+.32*fog.a;
    float radiance=turnHot*(1.+1.37*th)*erratic;
    vec3 power=mix(vec3(1.,.46,.135),vec3(1.,.735,.351),a+.18);
    vec3 col=power*pow(dials,1.14)*radiance*1.12;
    col+=sun*influence*(.66*guide*radiance+.062*g(r*2.3)*max(0.,2.6*clouds.g-.47));
    col+=vec3(1.,.62,.25)*(.16*g(r*6.5)+.59*g(r*14.))*smoothstep(.32,1.77,t)*(1.+th);
    col+=vec3(1.,.861,.597)*.72*g(d.x*10.)*g(d.y*6.)*smoothstep(.62,1.77,t);
    col+=sun*.28*g((r-.461+fog.g*.03)*137.)*smoothstep(.61,1.,t)*clouds.r;
    return vec4(col,coverage);
}
`,
    sight: `
vec3 sight(vec2 uv,Shot s){
    Projection c=camera(s);
    return normalize((c.x*(uv.x-s.cx)+c.y*((s.cy-uv.y)/aspect(s)))*s.span-c.distance*c.z);
}
`,
    beyond: `
vec2 beyond(vec2 uv,Shot s){
    vec2 a=(uv-vec2(s.cx,s.cy))*vec2(aspect(s),1.);
    a=rot(a,s.roll);
    vec2 outUv=a/vec2(aspect(s),1.);
    outUv.y+=clamp(tan(s.el)*.5*aspect(s)/tan(.5*s.fov),-.65,1.46);
    return outUv;
}
`,
    locate: `
vec2 locate(vec3 p,Shot s){
    Projection cam=camera(s);
    vec4 v=project(p,cam,s);
    return .5+vec2(.5,-.5)*v.xy/max(.01,v.w);
}
`,
    skyPixel: `
vec4 skyPixel(vec2 uv,Shot s,highp sampler2D plate,highp sampler2D smoke,highp sampler2D mountains,highp sampler2D disc,highp sampler2D field,highp sampler2D alpine){
    float t=s.time;
    vec2 plain=beyond(uv,s);
    vec2 base=plain+vec2(.48-s.az*.21,.48);
    vec4 f=texture(smoke,base*.79+vec2(-.029*t,.015*t));
    vec4 f2=texture(smoke,base*1.84+vec2(-.016*t,.005*t));
    float th=thunder(t);
    vec2 sty=(uv-.5)*vec2(aspect(s),1.);
    vec2 mountUV=plain*vec2(.764,1.735)+vec2(.445-.146*s.az,.693);
    float wide=smoothstep(17.085,17.585,t)*(1.-step(20.9,t));
    if(t>9.3){
        mountUV.x=plain.x*.813+.466-.116*(s.az-.396);
        mountUV.y=.692+plain.y*1.841;
    }
    vec2 slopeUV=mountUV;
    slopeUV.y=mountUV.y<.044?.044*exp((mountUV.y-.044)*22.72):mountUV.y;
    vec3 ridge=pow(textureLod(alpine,slopeUV,float(.22)).rgb,vec3(2.23));
    if(mountUV.y<.044){
        vec2 high=vec2(.235+.34*mountUV.x,.093-.48*mountUV.y)+.008*f.rg;
        vec3 ceiling=pow(textureLod(plate,high,float(.52)).rgb,vec3(2.56))*vec3(.126,.153,.19)*(.46+.69*f2.g);
        ridge=mix(ridge,ceiling,smoothstep(.0,.14,.044-mountUV.y));
    }
    float wheal=g((mountUV.y-.668)*17.);
    float pre=1.-smoothstep(.06,2.39,t);
    vec3 col=ridge*vec3(.73,.81,.888)*(.723+.54*f.r);
    col*=.597+.34*pre;
    col+=wheal*vec3(.087,.077,.065)*(.74+.62*f.r);
    if(t<6.2){
        vec2 st=plain*vec2(.61,1.16)+vec2(.299-.12*s.az,.657);
        vec3 sunset=pow(texture(field,st).rgb,vec3(2.12));
        float warmth=.184*pre*(.176+.824*smoothstep(.252,.489,mountUV.x));
        col=mix(col,sunset*vec3(1.124,.957,.816),warmth);
        col+=ridge*vec3(.276,.136,.005)*pre;
        col+=vec3(.112,.065,.029)*g(length((mountUV-vec2(.483,.21))*vec2(1.66,1.))*2.95)*pre;
        col*=1.-.794*smoothstep(1.52,4.31,t);
    }
    if(t>6.2){
        vec2 at=rot(sty,s.roll*.73)/vec2(3.21,1.91);
        vec2 plt=at+vec2(.516-s.az*.127-.036*sin(t*.71),.428+.018*cos(t)+s.el*.22);
        vec2 du=(f.rg-.53)*.023;
        vec3 light=pow(textureLod(plate,plt+du,float(.29)).rgb,vec3(2.37));
        vec3 clouds=(.44+.79*f2.g)*light*vec3(.237,.297,.38)+vec3(.0018,.0026,.0038);
        float upper=smoothstep(10.12,10.61,t)*(1.-smoothstep(11.38,12.47,t));
        if(t<12.4){
            col=mix(col,clouds,smoothstep(.16,.55,-plain.y));
            if(t<10.94)col=mix(col*.28,clouds,smoothstep(9.24,10.2,t));
            col*=.51+.26*smoothstep(9.78,11.78,t);
            if(t>9.52&&t<12.)col+=cloudSeal(uv,s,disc,smoke).rgb*(.372+.31*th)*upper;
        } else {
            float end=step(20.895,t);
            vec2 epicenter=mix(vec2(.493,.47),locate(vec3(-1.75,31.1,-9.18),s),.76*smoothstep(12.4,15.86,t));
            if(t>=16.1)epicenter=vec2(.495,.493);
            
            vec2 e=(uv-epicenter)*vec2(aspect(s),1.);
            float rad=length(e);
            float size=.204+.181*smoothstep(12.45,16.,t);
            if(t>16.1)size=.401+.05*grip(t)-.36*wide;
            
            float mask=(.15+.85*smoothstep(12.43,14.61,t))*(1.-wide);
            float v=rad-size;
            float coron=1.-smoothstep(-.0015,.0025,v);
            float gap=g((v+.0026*(f.r-.52))*221.);
            float gas=max(.041,.49+f.r*1.37-f2.b*.47);
            float veil=saturate(.315+1.28*f.g-.41*f2.g);
            vec3 corona=amber*(gap*1.35+.51*exp(-abs(v)*54.)+.143*g(v*8.))*gas;
            corona+=sun*.096*g((v-.047)*23.)*(f2.r+.16);
            clouds*=mix(vec3(.726,.775,.91),vec3(1.37,1.092,.906),end+.239*g((t-14.2)*.8));
            clouds*=.58+.818*g((rad-.27)*3.7);
            clouds*=1.-.579*smoothstep(13.44,16.98,t)*(1.-wide)*(1.-end);
            float grad=smoothstep(.20,.76,rad+f.r*.144);
            clouds*=1.-grad*.43;
            vec3 shadow=clouds*(1.-coron*(.923-.161*f.g))+vec3(.005,.004,.004);
            shadow+=corona*(.60+.34*end)*veil+sun*g(rad*1.88)*(.019+.43*hit(t));
            clouds=mix(clouds,shadow,mask*.994);
            col=mix(clouds,col*vec3(.604,.691,.756),wide);
            float bolt=g((t-17.94)*8.)+g((t-18.89)*9.);
            col+=steel*.111*bolt*f.g*g((uv.y-.127)*6.3);
            if(t>=20.9)col+=amber*(.049+.104*g((t-21.81)*1.82))*g((e.y+.05)*2.61)*g(e.x*2.3);
            col+=amber*hit(t)*(.799*g(rad*2.96)+.12*f.r);
            if(t>=17.19&&t<20.90){
                vec2 a=(uv-locate(vec3(0.,31.3,0.),s))*vec2(aspect(s),1.);
                float intensity=(.374+.38*exp(-(t-17.25)*1.4))*(1.-.98*smoothstep(19.17,20.41,t));
                col+=amber*intensity*(.796*g(a.x*144.)*g(a.y*14.)+.162*g(length(a)*16.47)+.084*g(a.y*197.)*g(a.x*4.84));
            }
        }
    }
    col+=boltLight*th*(.031+.156*f.r)*(.36+.66*f2.b);
    return vec4(col,1500.);
}
`,
    summit: `
vec4 summit(vec2 uv,Shot s,highp sampler2D peaks,highp sampler2D smoke){
    float t=s.time;
    float unveil=smoothstep(24.56,25.322,t);
    vec2 h=rot((uv-.5)*vec2(aspect(s),1.),s.roll)/vec2(aspect(s),1.);
    vec2 drift=vec2(-.047,.011)*(t-21.);
    
    float retreat=smoothstep(24.88,28.54,t);
    vec2 faruv=h*(.503+.265*unveil+.155*retreat)
        +vec2(.511-.163*s.az+.001*retreat+.009*smoothstep(27.,31.,t),.549+.197*s.el-.029*retreat);
    vec2 closeuv=h*(.387+.093*tan(s.fov*.5))+vec2(.53-.24*s.az,.527+.386*s.el);
    vec2 coord=mix(closeuv,faruv,unveil);
    vec4 ribbon=texture(smoke,coord*1.077+drift);
    vec4 f=texture(smoke,coord*2.2+drift*.41-.053*ribbon.ba);
    float near=1.-smoothstep(24.39,25.08,t);
    float lod=near*(5.6-.95*g((t-23.42)*2.11))+.28;
    vec3 high=textureLod(peaks,coord,float(lod)).rgb;
    vec3 col=pow(high,vec3(2.362))*mix(vec3(.32,.377,.414),vec3(.887,.898,.893),unveil);
    float veil=smoothstep(.55,.82,coord.y)*(1.-smoothstep(.89,1.07,coord.y));
    col*=.81+.329*ribbon.r+.16*f.b;
    col+=vec3(.148,.181,.194)*veil*.33*unveil*smoothstep(.44,.86,ribbon.b+.28*f.b);
    vec2 pos=coord-vec2(.814,.518);
    float shaft=g((pos.x+pos.y*.85)*5.27)+.27*g((pos.x+pos.y*1.06+.113)*27.);
    float lit=.038+.061*unveil+.039*retreat+.063*g((t-24.46)*3.7);
    col+=vec3(1.,.73,.49)*lit*(.144+.86*shaft)*g(pos.y*5.7)*(.36+f.g);
    float dark=g((t-22.39)*1.33);
    col*=1.-.49*dark;
    col+=vec3(.0045,.0061,.0084);
    return vec4(col,1500.);
}
`,
    mass: `
float mass(vec3 v, float age, bool upper,highp sampler3D strata){
    vec3 p = v*vec3(.117,.168,.097);
    float shear=age*.0095;
    vec4 bend=textureLod(strata,p*.79+vec3(-.241+shear,.22-.019*age,.17),float(0));
    p+=.109*(bend.bra-.5);
    vec4 cloud=textureLod(strata,p,float(0));
    vec4 scour=textureLod(strata,p*2.85+vec3(shear,.018*age,.07),float(0));
    float lace=textureLod(strata,p*6.231+vec3(-.043*age,.06*age,1.791),float(0)).r;
    float body=.863*cloud.r+.176*cloud.g+.209*(scour.a-.5)+.183*(scour.b-.5)+.117*(lace-.5);
    float limit=upper?2.86:2.96;
    float wall=abs(v.y-limit);
    float fades=smoothstep(.18,1.98,wall);
    return smoothstep(.431,.693,body-.469*fades);
}
`,
    cloth: `
vec3 cloth(float u,float v,float j,Shot s){
    float t=s.time, phase=8.8*u-3.85*t+float(j)*2.52;
    if(t>=19.18){
        float tau=t-19.18;
        float a=7.4*u-tau*3.82+1.41*float(j);
        float len=(1.73-.482*float(j))*u;
        float drape=u*(-.564+.16*sin(tau*2.1)+.278*float(j));
        float ripple=(.06+.077*u)*sin(a)+.037*cos(1.72*a-.5);
        float d=(v-.5)*(.098-.022*float(j))*(1.-.6*pow(saturate(u),4.));
        float bend=drape+sqrt(u)*ripple+d*(.87+.135*cos(a*1.34));
        vec2 at=rot(vec2(-len,bend),-bearing(t));
        float z=.141+(.085*sin(a*.78)+.117*float(j))*u+d*sin(a*.54);
        return vec3(vec2(-.204,2.318)+at,z);
    }
    float wrap=sin(phase*1.1+2.5*u)*.98+u*2.29+.62*float(j);
    float d=(v-.5)*(.119-float(j)*.043)*(1.-.59*pow(saturate(u),5.));
    float excess=.15*sin(phase+u+1.38)+.034*sin(phase*2.7);
    vec2 along=rot(vec2(-1.,.04+.119*sin(t*1.86)+.1*float(j)),-s.roll-bearing(t));
    float len=1.65-.39*float(j);
    vec2 link=vec2(-.168,2.282)+along*u*len+vec2(-along.y,along.x)*(excess*sqrt(u)+.34*u*u+.13*float(j)*u+d*cos(wrap));
    float slide=.174*u+.315*sin(phase*.71)*u+.24*float(j)*u;
    return vec3(link,.09+slide+d*sin(wrap));
}
`,
    perturb: `
vec3 perturb(vec3 n,vec3 p,vec2 grad){
    vec3 u=normalize(cross(abs(n.y)<.964?vec3(0,1,0):vec3(0,0,1),n));
    return normalize(n+grad.x*u+grad.y*cross(n,u));
}
`,
    glass: `
float glass(vec3 r,vec3 l,float a){
    return exp(-max(0.,(1.-dot(r,normalize(l))))/max(.00002,a));
}
`,
    environment: `
vec3 environment(vec3 r,vec3 p,float rough,float t,vec3 V){
    float wet=rough*rough;
    float energy=1./(.082+wet);
    float travel=sin(.977*t+.53);
    vec3 black=vec3(.011,.015,.019);
    vec3 env=black+steel*(.068+.047*r.y);
    env+=vec3(.155,.166,.177)*smoothstep(.10,.92,r.y+.17*sin(r.x*6.+.81));
    
    env+=amber*.39*energy*glass(r,vec3(-.65+.20*travel,.78,.44),.056+.20*wet);
    env+=steel*.79*energy*glass(r,vec3(.86,.39,-.42),.034+.126*wet);
    float horizon=r.x+.28*r.y+.17*sin(p.y*1.85+t*.61)+.28*travel+.14;
    float slit=g(horizon/(.043+wet*.52))*saturate(.21+1.26*r.z);
    env+=mix(vec3(1.,.85,.67),steel,.48)*.43*energy*slit;
    float squarebox=g((r.y+.40+r.x*.38)/(.082+wet*.6))*smoothstep(.14,.9,r.x);
    env+=.66*steel*energy*squarebox;
    env+=vec3(1.,.76,.49)*.36*energy*glass(r,vec3(-.57,-.44,.63),.014+.21*wet);
    float bounce=pow(max(0.,-r.z),4.)*(1.3+1.8*abs(r.x));
    env+=mix(steel,amber,.44)*bounce*.41;
    float edgeLine=g((r.z+.45+r.x*.39)/(.024+.35*wet));
    env+=vec3(1.,.81,.48)*edgeLine*energy*.86;
    
    float sweep=g((p.y+6.55-(t-3.21)*2.82)/1.06);
    env+=sweep*vec3(.85,.927,1.)*(.11+energy*.37*glass(r,vec3(-.61,.70,.28),.19+wet*.28));
    float side=glass(r,vec3(cos(t*2.),sin(t*2.),.46),.015+wet*.24);
    env+=vec3(1.,.55,.22)*side*energy*(.36*smoothstep(5.3,6.,t)+.62*click(t));
    return env;
}
`,
    jag: `
vec3 jag(float u,float key){
    vec3 v=vec3(0.);
    float w=.248;
    for(int k=0;k<6;k++){
        float f=u*float(1<<k);
        float h=1.-abs(fract(f)*2.-1.);
        v+=h*w*(hash3(key+floor(f)*1.894+float(k)*7.23)-.5);
        w*=.609;
    }
    return v;
}
`,
    knot: `
vec3 knot(vec3 a,vec3 b,float u,float key,float frenzy,float bend){
    vec3 v=mix(a,b,u)+jag(u,key)*distance(a,b)*frenzy;
    v.y+=4.*u*(1.-u)*bend;
    return v;
}
`,
    cine: `
vec3 cine(vec3 x){
    vec3 y=x*(2.11*x+.117)/(x*(2.19*x+.637)+.107);
    return pow(max(vec3(0),y),vec3(.467));
}
`,
    weather: `
in vec2 coord;
uniform highp sampler3D u_field;
vec4 fragmentMain(Quad v_input,Shot shotState,highp sampler3D field){
Shot s=shotState;

    vec2 uv=v_input.uv;
    float t=s.time-24.54;
    bool upper=uv.y<.5;
    float gain=upper?(1.-smoothstep(.08,.39,uv.y)):smoothstep(.614,.953,uv.y);
    if(gain<.002)return vec4(0.);
    float unfold=smoothstep(0.,3.81,t);
    vec2 q=rot((uv-vec2(.5,.49))*vec2(aspect(s),1.),s.roll)*(.93+.17*unfold);
    vec3 ray=vec3(q.x-.287*s.az,abs(q.y+.084*s.el),1.);
    vec3 origin=vec3(0.,0.,-.084*(s.span-19.));
    
    float wind=upper?.518:-.357;
    origin+=upper?vec3(21.4,0.,-11.):vec3(-3.7,0.,8.1);
    origin.x+=wind*t;
    origin.z+=.23*t;
    vec3 light=normalize(vec3(.77,-.54,.67));
    vec2 sunbeam=vec2(uv.x+.53*uv.y-.984,uv.y-.591);
    float pool=.22+.92*g(sunbeam.x*3.09)+.51*g((sunbeam.x+.12)*10.)+.22*uv.x;
    vec3 skyKey=mix(vec3(.459,.551,.617),vec3(.962,.832,.608),saturate(pool*.59));
    vec3 radiance=vec3(0.);
    float Tr=1.;
    float a=max(3.45,1.12/max(.07,ray.y));
    float b=min(14.3,4.71/max(.07,ray.y));
    if(b<=a)return vec4(0.);
    float jump=(b-a)/22.;
    float jitter=fract(52.982*fract(dot(v_input.position.xy,vec2(.06711056,.00583715))));
    for(int i=0;i<22;i++){
        float d=a+(float(i)+jitter)*jump;
        vec3 p=origin+ray*d;
        float phase=sin(p.z*1.53+t*.52+.42*p.x);
        p.x+=.14*phase + wind*(p.y-2.82)*t*.261;
        p.y+=.136*sin(p.x*.94+p.z*1.276+t*.62)+.052*t;
        float rho=mass(p,t,upper,field);
        if(rho<.011)continue;
        float shade=.445*mass(p+light*.235,t,upper,field)
                   +.747*mass(p+light*.614,t,upper,field)
                   +.84*mass(p+light*1.37,t,upper,field);
        float lightT=exp(-shade*2.64);
        float fog=smoothstep(4.5,15.,d);
        float alpha=1.-exp(-rho*jump*2.45*(1.-smoothstep(10.,14.3,d)));
        vec3 scattered;
        if(upper){
            scattered=vec3(.007,.014,.026)+vec3(.036,.054,.093)*(.97-.43*uv.x)*lightT;
            scattered+=skyKey*.081*pool*pow(lightT,1.6)*(1.-smoothstep(1.42,2.67,p.y));
        }else{
            float ambient=1.-smoothstep(1.58,4.13,p.y);
            scattered=vec3(.006,.012,.022)+vec3(.025,.038,.052)*ambient;
            scattered+=skyKey*(.131+.30*pool)*lightT*(.54+.72*ambient);
            scattered=mix(scattered,vec3(.23,.278,.31)+.094*pool,fog*.298);
        }
        radiance+=Tr*alpha*scattered;
        Tr*=1.-alpha;
        if(Tr<.019)break;
    }
    float m=smoothstep(.02,.78,t)*gain*(upper?.743:.918);
    return vec4(radiance,1.-Tr)*m;
}
out vec4 result;
void main(){result=fragmentMain(Quad(gl_FragCoord,coord),shot,u_field);}
`,
    sky: `
in vec2 coord;
uniform highp sampler2D u_plate;
uniform highp sampler2D u_smoke;
uniform highp sampler2D u_mountains;
uniform highp sampler2D u_disc;
uniform highp sampler2D u_field;
uniform highp sampler2D u_alpine;
uniform highp sampler2D u_vista;
uniform highp sampler2D u_billows;
vec4 fragmentMain(Quad q,Shot shotState,highp sampler2D plate,highp sampler2D smoke,highp sampler2D mountains,highp sampler2D disc,highp sampler2D field,highp sampler2D alpine,highp sampler2D vista,highp sampler2D billows){
Shot s=shotState;

    if(s.time>=20.9){
        vec4 c=summit(q.uv,s,vista,smoke);
        if(s.time>=24.55){
            vec4 vapor=textureLod(billows,q.uv,float(0));
            c.rgb=c.rgb*(1.-vapor.a)+vapor.rgb;
        }
        return c;
    }
    return skyPixel(q.uv,s,plate,smoke,mountains,disc,field,alpine);
}
out vec4 result;
void main(){result=fragmentMain(Quad(gl_FragCoord,coord),shot,u_plate,u_smoke,u_mountains,u_disc,u_field,u_alpine,u_vista,u_billows);}
`,
    object: `
out vec3 pass_point;
out vec3 pass_orig;
out vec3 pass_n;
out vec2 pass_uv;
flat out float pass_kind;
flat out float pass_occlusion;
flat out float pass_turn;
out float pass_depth;
Surface vertexMain(int id, Shot s){
    Forging e=Forging(origin+span*xyz,normalIn,aUVW.xy,aUVW.z,aProps.x,aProps.y,aProps.z);vec3 v=e.p,n=e.n;
    float t=s.time;float turn=0.;
    if(e.mechanism==1.)turn=s.turn*1.16;
    if(e.mechanism==2.)turn=-s.turn*.82;
    if(e.mechanism>=3.){
        v=cloth(e.uv.x,e.uv.y,e.mechanism-3.,s);n=vec3(0,0,1);
    } else if(turn!=0.){
        v.xy=rot(v.xy,turn);n.xy=rot(n.xy,turn);
        v.z+=.016*sin(s.turn*7.26)*smoothstep(10.16,10.73,t)*(1.-smoothstep(14.18,14.45,t));
        v.z+=click(t)*.013;
    }
    Piece k=relic(int(e.pad));
    v=transform(v,k,int(e.pad),t,false);
    n=transform(n,k,int(e.pad),t,true);
    Projection cam=camera(s);
    vec4 projected=project(v,cam,s);
    return Surface(projected,v,e.p,n,e.uv,e.m,e.occlusion,turn,projected.w);
}
void main(){
    Surface v=vertexMain(gl_VertexID,shot);
    vec4 clip=v.proj;
    gl_Position=vec4(clip.x,-clip.y,2.*clip.z-clip.w,clip.w);
    pass_point=v.point;
    pass_orig=v.orig;
    pass_n=v.n;
    pass_uv=v.uv;
    pass_kind=v.kind;
    pass_occlusion=v.occlusion;
    pass_turn=v.turn;
    pass_depth=v.depth;
}
`,
    metallic: `
in vec3 pass_point;
in vec3 pass_orig;
in vec3 pass_n;
in vec2 pass_uv;
flat in float pass_kind;
flat in float pass_occlusion;
flat in float pass_turn;
in float pass_depth;
uniform highp sampler2D u_noise;
uniform highp sampler2D u_ox;
uniform highp sampler2D u_panel;
vec4 fragmentMain(Surface a,Shot shotState,highp sampler2D noise,highp sampler2D ox,highp sampler2D panel){
Shot s=shotState;

    int m=int(a.kind);
    float t=s.time;vec3 p=a.point,q=a.orig,N=normalize(a.n);
    Projection cam=camera(s);
    vec3 V=normalize(cam.eye-p);
    if(m==11)N=normalize(cross(dFdx(p),dFdy(p)));
    if(dot(V,N)<0.)N=-N;
    vec3 an=abs(N);
    vec2 uv=q.xy+q.z*vec2(.17,.07);
    if(an.z<.46)uv=an.y>an.x?q.xz:q.zy;
    vec4 map=texture(ox,uv*.89+.31);
    vec4 fine=texture(ox,uv*2.077+vec2(.614,.37));
    vec4 clouds=texture(noise,uv*.47);
    vec4 patina=texture(noise,uv*2.9);
    vec2 scratch=(map.rg-.5)+.55*(fine.rg-.5);
    float pits=map.b*.75+fine.b*.25;
    float crust=.48*map.a+.28*fine.a+.24*clouds.r;
    float bad=smoothstep(.57,.87,crust+.14*(patina.g-.55));
    float wear=smoothstep(.31,.46,pits+.28*clouds.a-.13);
    float cavity=clamp(.26+pits*1.42+.5*(fine.b-.5),.12,1.62);
    float radiate=awakened(t);
    if(t>=20.9)radiate=.201+.177*g((t-22.31)*2.1)+.036*g((t-24.78)*3.);
    float light=click(t);
    float impact=hit(t);
    vec3 alloy=vec3(.060,.065,.069); float rough=.397;
    float dent=.81;
    vec3 glow=vec3(0.),diffuse=vec3(.0024,.0026,.0027);
    if(m==9||m==0||m==1){
        if(m==9){
            alloy=vec3(.027,.031,.034); rough=.37;
            float layer=(q.x+.014*(patina.r-.44)+.072*(clouds.a-.45)+.017*clouds.g);
            float lines=sin(layer*620.+10.*patina.r);
            alloy*=.91+.14*lines+.18*clouds.b;
            scratch.y*=.63;
        }
        if(m==1){alloy=vec3(.188,.194,.201);rough=.334;dent=.49;}
        if(m==0)alloy*=.84;
    }
    if(m==2){alloy=vec3(.028,.021,.017);rough=.54;}
    if(m==3||m==4||m==7||m==10){
        alloy=m==4?vec3(.324,.19,.091):vec3(.175,.093,.041);
        rough=m==4?.367:.459;
        dent=m==4?.68:.92;
        diffuse=vec3(.007,.004,.002);
        float pat=smoothstep(.51,.81,crust+.22*patina.b-.085);
        alloy=mix(alloy,vec3(.066,.092,.082),pat*.93);
        alloy*=.5+wear*.61;
    }
    if(m==5||m==12||m==13){
        vec2 tx=a.uv;
        if(m==12){
            tx=uv*vec2(1.2,2.77)+.5;
            if(abs(q.y)<.58&&q.z>.306)tx=vec2(atan(q.y,q.x)/PI*2.,(length(q.xy)-.43)*9.);
        }
        if(m==13)tx=vec2(a.uv.x*4.,1.8*a.uv.y-.45);
        vec3 relief=texture(panel,tx).rgb;
        float dl=.00165;
        float dx=texture(panel,tx+vec2(dl,0)).g-texture(panel,tx-vec2(dl,0)).g;
        float dy=texture(panel,tx+vec2(0,dl*2.5)).g-texture(panel,tx-vec2(0,dl*2.5)).g;
        float v=saturate(1.81*relief.r-.12);
        alloy=mix(vec3(.021,.022,.021),vec3(.213,.12,.057),pow(v,1.42));
        alloy*=.48+.81*smoothstep(.03,.32,relief.g);
        if(m==13) alloy*=.46;
        rough=.55-.20*v;
        scratch=scratch*.53+vec2(-dx,dy)*1.53;
        cavity*=.31+v*1.12;
        diffuse=pow(relief,vec3(2.2))*.047;
    }
    if(m==6){alloy=vec3(.038,.021,.013);rough=.59;dent=1.45;}
    if(m==7){
        float e=.007+.14*smoothstep(8.53,10.34,t);
        glow=sun*(e+(radiate*3.2+11.7*light+1.23*impact)*(.5+map.b));
    }
    float r=length(q.xy);
    if(m==8){
        alloy=vec3(.023,.020,.019);dent=.11;rough=.119;
        float l=smoothstep(.07,.16,r)*.65+.041;
        glow+=vec3(1.,.104,.012)*radiate*l*(.09+patina.r+.27*map.a);
        float veins=abs(patina.g+.24*clouds.r-.59);
        glow+=fire*(.093*g(veins*25.)+.31*g(veins*164.))*l*radiate;
        glow+=sun*.52*g((r-.136)*210.)*radiate;
    }
    if(m==10){
        float trail=smoothstep(7.64,8.11,t);
        float pulse=.63*g((t-7.971)*8.)+.34*g((t-9.778)*6.7)+g((t-17.003)*8.);
        glow+=(sun*(trail*radiate*2.33+pulse*6.46))*(.27+fine.b)*(.18+1.06*wear);
    }
    if(m==11){
        float u=a.uv.x,v=a.uv.y;
        float torn=texture(noise,vec2(v*2.3,u*.25)).b;
        if(abs(v-.5)>.483+.079*(torn-.5)||u>.894+.18*torn)discard;
        float woven=.52+.38*sin(v*546.)+.10*sin(u*1678.);
        alloy=vec3(.024,.009,.006)*woven;rough=.71;dent=.46;
        diffuse=vec3(.115,.013,.006)*(.28+.93*woven)*(.28+.86*abs(dot(N,V)));
    }
    if(m==7){
        glow*=.63+.73*crust+.44*g((length(q.xy)-.161)*264.);
        glow+=sun*2.92*smoothstep(8.85,10.23,t)*(1.-smoothstep(13.01,14.1,t))*g((sin(atan(q.y,q.x)-s.turn*3.16))*4.13);
    }
    if(m==3||m==4||m==13){
        float reach=length(q.xy)-.182-.245*smoothstep(16.937,17.262,t);
        float crack=smoothstep(.72,.87,patina.g+.14*clouds.r);
        glow+=fire*g(reach*37.)*smoothstep(16.942,17.042,t)*(1.-smoothstep(17.202,17.462,t))*crack*4.;
        if(a.turn!=0. && r>.21)glow+=.24*sun*awakened(t)*crack;
    }
    
    float rust=bad*(m==11?.15:(m==8?.035:.83));
    bool honed=t>=17. && m==1 && q.y<-.92 && a.uv.x>.78;
    if(honed){
        rust*=.08; dent*=.24; rough=.149;
        alloy=vec3(.312,.361,.424);
    }
    alloy=mix(alloy,vec3(.052,.029,.014),rust);
    rough=clamp(rough+.21*rust+.24*(map.a-.5)+.14*(clouds.g-.48),.085,.88);
    scratch+=.085*(patina.ga-.54)+.061*(clouds.ba-.53);
    N=perturb(N,p,rot(scratch*dent,a.turn));
    vec3 R=reflect(-V,N);
    float fres=pow(1.-saturate(dot(V,N)),4.8);
    vec3 F=mix(alloy,vec3(.47),fres*(1.-rough*.71));
    vec3 spec=F*environment(R,p,rough,t,V)*cavity;
    if(t>=20.9){
        float rake=glass(R,vec3(.719,.7,-.341),.04+.236*rough*rough);
        float rakingLine=g((R.x+.26*R.y-.58*sin(t*2.31-1.)+.109*(crust-.5))/(.055+.24*rough*rough));
        spec+=F*(.073+.816*rake+.49*rakingLine)*vec3(.87,.923,1.)*cavity;
        if(m==6){
            float fibre=texture(noise,uv*vec2(11.16,23.5)).g;
            spec*=.39+fibre*1.224;
            spec+=vec3(.046,.028,.016)*(.144+.92*fibre)*(.15+.931*saturate(dot(N,normalize(vec3(-.19,1.,-.341)))));
        }
    }
    vec3 skyRef=textureLod(noise,R.xy*vec2(.54,.458)+vec2(.47,.5),float(1.+rough*4.)).rgb;
    float oxidized=saturate((crust-.29)*2.1+(.5-patina.r)*.41);
    float burnish=clamp(.35+1.21*skyRef.r+.49*(clouds.g-.5),.29,1.47);
    float tarnish=1.-.80*smoothstep(.27,.95,oxidized);
    if(m==3||m==4||m==5||m==10||m==12||m==13) {
        spec=mix(spec,spec.bgr*vec3(.64,.80,.72),.58*smoothstep(.52,.74,crust));
        spec*=.69*tarnish*burnish;
    } else if(m==8)spec*=.63;
    else spec*=.61*tarnish*burnish;
    float shape=smoothstep(2.8,3.51,t)*(1.-smoothstep(5.22,5.84,t));
    spec*=1.+shape*.83;
    spec*=.23+.77*smoothstep(.25,2.92,t);
    spec*=.58+.42*smoothstep(.04,.32,q.z);
    spec*=.77+.23*smoothstep(.43,.88,abs(N.z));
    if (m==1)spec*=1.83;
    if (m==9)spec*=1.14;
    
    if(p.y<-.74 && abs(q.x)<.541 && p.z<.175){
        float steelAge=patina.g*.48+.12+.56*map.b;
        float roughLine=abs(p.x)+.04*(map.a-.56)+.02*(patina.r-.57);
        float streak=g((p.y+7.13-(t-3.28)*3.16+p.x*2.06+N.x*.58)*1.75);
        float burnishLine=streak*streak*2.6+.46;
        float flick=.089+.40*max(0.,dot(N,normalize(vec3(-.89,.1,.36))));
        float damask=.90+.12*sin(roughLine*566.0+texture(noise,vec2(p.x*1.9,p.y*.28)).x*32.);
        if(m==9||m==1||m==0){
            spec+=vec3(.71,.834,.97)*shape*burnishLine*sq(steelAge)*flick*.119*damask;
            spec+=vec3(.9,.89,.83)*shape*g((p.y+6.61-(t-3.18)*3.15+q.x*.47+N.x*.47)*4.8)*flick*.25*wear;
        }
        if(m==10||m==4||m==3)spec+=amber*shape*(.067+streak*.232)*cavity*tarnish;
    }
    
    vec3 color=diffuse*(.55+1.4*saturate(dot(N,normalize(vec3(-1.,.32,.4)))))*cavity+spec;
    float occlusion=a.occlusion;
    if(p.z<.32&&q.y<.51)occlusion*=.53+.47*smoothstep(.50,.63,r);
    if(p.z<.225&&q.y<-.23)occlusion*=.66+.34*(1.-smoothstep(-1.65,-1.,q.y));
    float halo=exp(-9.*abs(r-.175));
    color+=sun*halo*(radiate*.225+light*1.86)*(.22+cavity)*(.18+F*2.);
    if(q.y<-.6){
        float span=max(.1,.479+.019*q.y);
        float d=(t>=17. && q.y<-1.42 && (m==0||m==9||m==1||m==2))?a.uv.x:abs(q.x)/span;
        float tail=float(t>=17.)*radiate*smoothstep(8.01,11.5,t);
        float brand=g((t-17.016)*7.1);
        color+=fire*(.004+.097*g(d*5.2))*(brand*3.74+tail*.63)*(.45+map.b);
        glow+=sun*g((d-.139)*121.)*(brand*3.7+tail*.56);
    }
    color*=occlusion*(.82+.21*cavity);
    float dist=smoothstep(7.,66.,s.span);
    color=mix(color,vec3(.034,.032,.030),.156*dist);
    float rim=smoothstep(9.28,10.02,t)*(.42+.53*smoothstep(11.18,12.66,t));
    color+=rim*amber*.18*cavity*pow(saturate(1.-dot(N,V)),2.51)*(.44+1.06*crust);
    if(m==1&&p.y<-.6)color+=rim*steel*.057*cavity*patina.g;
    color+=glow+vec3(.00089,.00094,.0012);
    float outer=pow(1.-saturate(dot(V,N)),2.2);
    if(t<17.){
        if(m==1){
            color+=steel*(.127+.141*patina.r+.65*thunder(t))*(.26+.82*cavity);
            color+=steel*g((p.x-2.*(t-7.275)+.42*p.z-2.89)*2.6)*.67*(.68+map.b);
        }else if(m==9||m==0)color*=.63;
        if(m==3||m==4||m==10)color+=amber*.063*(.31+.96*patina.g);
        color+=steel*outer*.062*wear;
        if(t<9.75 && p.y<-23.05)color*=.59+.36*smoothstep(-23.99,-23.44,p.y);
    }
    color*=.67+.33*smoothstep(10.31,11.28,t);
    color+=iceLight*thunder(t)*(.017+.112*outer)*(.53+cavity);
    color+=amber*(.006+.074*outer)*g((t-5.79)*1.74)*wear;
    color+=amber*(.037+.12*outer)*g((t-17.012)*7.)*wear;
    if(t<10.32){
        color*=.34+.66*smoothstep(-24.,-23.88,p.y);
        float d=smoothstep(.95,25.,a.depth);
        color=mix(color,vec3(.014,.021,.031),d*.72);
    }
    if(t>=17. && m==1)color+=steel*(.083+.213*g((p.y-28.72-(t-21.01)*4.8)*1.26))*cavity;
    if(t>=20.90){
        float macro=1.-smoothstep(24.552,25.077,t);
        float rake=.4+.53*abs(dot(N,vec3(.171,.774,-.59)));
        float nicks=clamp(.14+.88*patina.r+.414*map.b+.32*(wear-.33),.13,1.84);
        
        float gl=g((q.y-s.ty+.212+.38*q.x+.06*crust)*5.65);
        float edge=g((q.y-s.ty+.38*q.x+.122*crust)*21.);
        if(m==1) {
            color*=.76;
            color+=vec3(1.,.847,.658)*rake*(gl*.39+edge*.867)*nicks*macro;
        }
        if(m==0||m==9||m==2){
            float polish=.51+.22*texture(noise,q.xy*vec2(2.5,.21)).g+.187*sin(q.x*2119.+26.*map.g);
            color*=.72;
            color+=steel*(.0053+.046*gl)*rake*nicks*polish;
        }
        if(m==3||m==4||m==5||m==12||m==13){
            color+=vec3(.88,.572,.234)*macro*(.015+.096*gl+.036*edge)*nicks*rake*(.43+.69*wear);
        }
        color+=steel*.122*outer*outer*sq(1.-abs(N.z))*(.14+.914*wear);
        if(m==11)color*=vec3(.59,.774,.73);
        
        float along=-q.y;
        float sweep=smoothstep(22.69,24.48,t);
        float cut=g((along-(1.11+10.910*sweep)+.27*q.x)*6.2);
        float burn=g((along-(1.11+10.910*sweep)+.27*q.x)*2.14);
        float moving=smoothstep(22.78,23.12,t)*(1.-smoothstep(24.40,24.57,t));
        float incidence=(.27+.73*smoothstep(-.03,.18,q.x));
        if(m==1 && q.y<-.72){
            color+=vec3(.673,.871,1.)*(2.73*cut+.32*burn)*moving*nicks*incidence;
            float distant=g((along-1.2-(t-25.55)*8.79)*1.83);
            color+=vec3(.72,.866,1.)*distant*(1.27+.68*nicks)*smoothstep(25.34,25.68,t);
        }
        if(m==9)color+=vec3(.481,.673,.89)*(.034*cut+.016*burn)*moving*incidence*nicks;
        if(m==4||m==13)color+=vec3(1.,.785,.368)*g((q.x+.73*q.y-.29-(t-22.27)*3.1)*21.)*nicks*g((t-22.29)*5.9);
        float tip=g((q.y+12.031)*17.32)*g((t-24.492)*11.4);
        color+=vec3(.955,.965,1.)*tip*(1.33+7.6*gl)*nicks;
        if(m==8){
            vec3 reflectSky=environment(R,p,.128,t,V);
            float heart=pow(saturate(1.-dot(V,N)),2.1);
            float vein=g((clouds.a*.34+patina.g*.72-.44)*52.);
            color=color*.099+vec3(.097,.017,.004)*(.15+.71*patina.r)*(.53+.41*fine.a);
            color+=.39*sun*heart+.097*sun*vein+.007*reflectSky;
            color+=vec3(.692,.773,.895)*glass(R,vec3(.35,.52,.78),.0052)*.43;
        }
        if(m==7)color*=.36+.18*patina.g;
        if(m==10)color*=.33+.23*wear+.53*g((q.y+11.58-(t-24.45)*7.6)*2.);
        if(m==6){
            vec2 woven=vec2(atan(q.z,q.x)*.15,q.y);
            vec3 pores=texture(noise,woven*16.1).rgb;
            color*=.51+.76*pores.g;
            color+=vec3(.051,.037,.026)*pow(pores.r,2.5)*(.13+.73*abs(N.y));
        }
        if(m==3||m==4||m==5||m==13||m==12){
            vec4 speck=texture(ox,uv*3.86+.42);
            float stain=smoothstep(.66,.865,speck.a+.117*crust);
            color*=.685+.45*speck.b;
            color=mix(color,color*vec3(.382,.661,.646),stain*.84);
            color+=amber*.092*sq(speck.r)*wear*sq(patina.a+.29);
        }
        float rollBy=g((q.y+.16-(t-25.91)*-11.6+q.x*.54)*.912);
        if(m==1||m==4)color+=vec3(.676,.754,.869)*(.05+.27*rollBy)*wear;
        
        
        if(honed){
            float razor=smoothstep(.948,.977,a.uv.x);
            float highlight=.50+.44*g((along-8.15-.83*sin(t*1.12))*.36)+.14*patina.g;
            float brightSide=q.x>0.?1.:.42;
            color+=vec3(.57,.804,1.)*(.055+1.28*razor)*highlight*brightSide*(.7+.35*nicks);
            color+=vec3(.76,.89,1.)*g((along-11.92)*4.35)*(.432+1.13*razor);
        }
        if(m==9&&along>1.2)color*=vec3(.66,.776,.899);
        
        
        float farKey=smoothstep(24.66,25.34,t);
        float brassKey=(.82+.34*patina.r)*(.26+.74*wear)*(.58+.46*cavity);
        if(m==3||m==4||m==5||m==12||m==13){
            float catchlight=.62+.38*sq(dot(N,normalize(vec3(-.66,.53,.46))));
            color+=vec3(1.,.565,.202)*brassKey*catchlight*farKey*(m==4?.307:(m==5?.056:.117));
        }
        if(m==8||m==7)color+=farKey*vec3(.282,.041,.004)*(.27+.56*patina.g);
        if(m==10)color+=farKey*vec3(.67,.243,.035)*(.264+.38*wear);
        if(m==11)color+=farKey*vec3(.108,.011,.008)*(.343+.57*wear);
        if(m==6)color+=farKey*vec3(.027,.019,.016)*(.35+.92*wear);
        if(m==1&&!honed)color+=farKey*vec3(.16,.22,.27)*(.38+.32*nicks);
        if(m==9&&along>1.2){
            float plane=step(0.,q.x)*smoothstep(.307,.71,a.uv.x);
            color+=vec3(.039,.075,.123)*plane*farKey*(.47+.37*nicks);
        }
        color*=.742+.047*macro;
        color+=vec3(.0028,.0041,.006)*macro;
    }
    return vec4(min(color,vec3(20.)),a.depth);
}
out vec4 result;
void main(){result=fragmentMain(Surface(gl_FragCoord,pass_point,pass_orig,pass_n,pass_uv,pass_kind,pass_occlusion,pass_turn,pass_depth),shot,u_noise,u_ox,u_panel);}
`,
    shard: `
out vec3 pass_world;
out vec3 pass_n;
out float pass_depth;
Glacier vertexMain(int id, Shot s){
    Forging e=Forging(origin+span*xyz,normalIn,aUVW.xy,aUVW.z,aProps.x,aProps.y,aProps.z);vec3 p=e.p,n=e.n;Projection c=camera(s);
    vec4 v=project(p,c,s);
    return Glacier(v,p,n,v.w);
}
void main(){
    Glacier v=vertexMain(gl_VertexID,shot);
    vec4 clip=v.pos;
    gl_Position=vec4(clip.x,-clip.y,2.*clip.z-clip.w,clip.w);
    pass_world=v.world;
    pass_n=v.n;
    pass_depth=v.depth;
}
`,
    lakeSurface: `
in vec3 pass_world;
in vec3 pass_n;
in float pass_depth;
uniform highp sampler2D u_noise;
uniform highp sampler2D u_frost;
uniform highp sampler2D u_field;
uniform highp sampler2D u_cast;
uniform highp sampler2D u_cliff;
uniform highp sampler2D u_alpine;
uniform sampler2D backdrop;
vec4 fragmentMain(Glacier w,Shot shotState,highp sampler2D noise,highp sampler2D frost,highp sampler2D field,highp sampler2D v_cast,highp sampler2D cliff,highp sampler2D alpine){
Shot s=shotState;
vec4 under=texture(backdrop,gl_FragCoord.xy/vec2(s.width,s.height));

    float t=s.time;vec3 p=w.world,N=normalize(w.n);
    vec2 v=p.xz;
    float r=length(v),d=w.depth;
    vec4 fog=texture(noise,vec2(.035,.028)*v+vec2(.011*t,p.y*.034));
    vec4 b=texture(noise,v*.174+vec2(.023*t,.018*p.y));
    vec4 broad=texture(noise,v*.006+vec2(-.007*t,.009*t));
    vec3 col=vec3(0);
    float th=thunder(t);
    float heat=g((t-7.96)*6.3)+g((t-9.78)*4.7);
    float plain=smoothstep(33.,39.1,r+.74*p.y+2.73*(fog.r-.5))*(1.-smoothstep(.29,.79,p.y));
    if(plain<.999){
        vec2 tw=vec2(atan(p.z,p.x)*4.4563384,(-p.y+.53*fog.g+.16*b.r)*.136);
        vec3 rock=texture(cliff,tw).rgb;
        vec3 str=texture(cliff,vec2(v.x*.364-v.y*.139,-p.y*.43+v.y*.036)).rgb;
        vec3 earth=texture(cliff,v*.137+b.gr*.024).rgb;
        vec3 minerals=texture(frost,v*.327).rgb;
        vec3 detail=texture(cliff,v*.78).rgb;
        float floor=1.-smoothstep(-23.95,-21.,p.y);
        float bright=clamp(.58+.82*dot(N,normalize(vec3(-.3,.76,.63))),.1,1.56);
        vec3 walls=pow(rock*(.658+1.43*str.g),vec3(2.4))*vec3(.33,.412,.494)*bright;
        walls*=.21+.67*smoothstep(-23.,1.,p.y);
        walls+=boltLight*(.004+.028*sq(fog.r))*smoothstep(-22.,1.,p.y);
        walls+=amber*.146*g((p.y-.39)*.69)*(.07+.58*fog.g);
        float contact=0.;
        if(r<13.){
            vec4 oc=texture(v_cast,v/26.+.5);
            contact=dot(oc,vec4(.62,.193,.125,.171))*(1.-smoothstep(7.95,9.87,t));
        }
        vec3 bed=pow(earth*(.31+1.18*detail.g+.65*minerals.r),vec3(2.28))*vec3(.35,.429,.52);
        bed*=.59+.26*fog.b+.46*b.g;
        bed+=steel*(.012+.029*sq(minerals.g+.6*b.g))*g((earth.g+.16*detail.g-.57)*26.);
        float lens=length((v-vec2(0,6.8))*vec2(.61,1.));
        float falloff=.046+.97*exp(-lens*.62)+.38*g(length(v)*.23);
        bed*=falloff;
        float crack=abs(.74*fog.g+.28*b.g+.121*detail.g-.57);
        float line=g(crack*174.)+.132*g(crack*42.);
        float elec=rouse(t)*(1.-smoothstep(9.8,10.68,t));
        bed+=amber*(.011+.35*line)*elec*(.11+1.35*heat)*exp(-.31*lens);
        bed+=sun*.089*elec*g(lens*1.73)*(.5+.71*minerals.g);
        bed*=1.-.91*saturate(contact);
        col=mix(walls,bed,floor);
        col+=iceLight*th*(.038+.78*col)*(.09+.63*sq(fog.r)+.31*b.b);
        float mist=(1.-exp(-.028*d))*smoothstep(.8,16.7,d);
        vec3 air=vec3(.013,.021,.034)*(.24+.82*fog.b+.39*b.r);
        float shafts=smoothstep(.26,.88,fog.b+.23*b.a)*smoothstep(1.6,6.,d);
        air+=iceLight*.054*shafts*(.19+fog.b)*(.22+.76*smoothstep(-24.,0.,p.y));
        col=col*(1.-mist*.748)+air*mist;
        col+=steel*pow(earth,vec3(2.39))*.24*smoothstep(-3.5,-.25,p.y);
        if(t>17.){
            col*=.314;
            col+=amber*(.029+hit(t)*.42)*g(r*.033)*(.44+b.g);
            col+=sun*(.167+.73*broad.g)*g(r*.076)*(.25+.95*hit(t));
        }
    }
    if(plain>.0){
        vec2 u=rot(v,.59);
        float breeze=sin(.273*v.x+.173*v.y-2.66*t+.55*sin(.45*v.y-.186*v.x+1.31*t));
        vec2 q=u/38.+.027*fog.rb+.005*b.rg;
        vec3 stubble=texture(alpine,vec2(q.x,.842+.129*cos(5.1*q.y))).rgb;
        vec3 grains=texture(field,vec2(q.x*2.3,.874+.115*sin(8.41*q.y-.018*t))).rgb;
        vec4 blades=texture(noise,vec2(.91*u.x,.153*u.y)+.083*fog.rg);
        float lumin=.387+1.61*stubble.r+.49*grains.r+.23*blades.g;
        float clump=(.55+.79*fog.r+.199*breeze+.21*b.g)*(.29+.79*broad.g);
        vec3 harvest=mix(vec3(.147,.086,.039),vec3(.083,.084,.079),storm(t)*.86);
        vec3 upright=harvest*lumin*clump*(.34+.81*blades.r);
        upright+=amber*.112*sq(grains.r)*(.19+.94*fog.b);
        upright*=1.-.51*smoothstep(1.83,4.26,t);
        upright+=boltLight*th*.1*sq(lumin);
        if(t>17.){
            float angle=atan(v.y,v.x)/PI;
            vec4 lodged=texture(noise,rot(v,.481)*vec2(.164,.061));
            vec4 strand=texture(noise,vec2(angle*18.,r*.026)+.177*fog.rb+.053*lodged.rg);
            vec4 streak=texture(noise,vec2(angle*4.,r*.008)+.116*broad.rb+.056*fog.rg);
            float travel=shock(t)-r+(broad.b-.5)*16.99+(fog.b-.5)*6.524+.83*lodged.g;
            float v_flat=smoothstep(-2.1,4.5,travel);
            float fan=.108+.42*streak.b+.31*strand.r+.32*blades.r+.38*fog.b+.256*lodged.g;
            vec3 pressed=vec3(.081,.068,.045)*sq(fan)*lumin*(.19+.86*broad.g)*(.59+1.326*lodged.b);
            pressed+=amber*.022*sq(streak.r*1.54)*(.51+strand.b);
            float wreath=g(travel/(2.3+.011*r));
            float dust=g((travel-3.61)/(4.3+.022*r))*(.47+.72*b.b);
            float wake=g((travel-11.5)*.116);
            upright*=.63+.44*broad.a;
            upright=mix(upright,pressed,v_flat);
            upright*=1.-.521*wake;
            upright+=vec3(1.,.763,.475)*(.47*wreath+.36*dust)*(.33+1.17*fog.g)*(.43+.81*strand.g);
            upright+=steel*.147*g((travel+6.)*.37)*(.18+1.41*b.g);
            upright+=amber*.188*g((travel-24.)*.237)*(.23+.87*fog.b);
            upright+=amber*hit(t)*(.31+.72*broad.g);
            upright*=.26+.74*smoothstep(31.,57.,r+fog.r*6.);
            upright+=vec3(.073,.057,.033)*(.26+fog.g)*g((r-37.)*.126);
        }
        col=mix(col,upright,plain);
    }
    float far=t<16.?smoothstep(23.,188.,d):smoothstep(223.,789.,d);
    if(t>=16.)far=max(far,1.-smoothstep(17.093,17.38,t));
    col=mix(col,under.rgb,far);
    return vec4(col,w.depth);
}
out vec4 result;
void main(){result=fragmentMain(Glacier(gl_FragCoord,pass_world,pass_n,pass_depth),shot,u_noise,u_frost,u_field,u_cast,u_cliff,u_alpine);}
`,
    prairie: `
out vec4 pass_light;
out vec4 pass_grain;
out float pass_range;
out float pass_depth;
Reed vertexMain(int id, Shot s){
    float t=s.time;Projection cam=camera(s);
    int idx=id/66;int tile=idx/(100*80);int cell=idx%(100*80);
    int which=(id%66)/12;
    bool plume=which==5;
    vec2 u=pointReed[id%6];
    float y=plume?u.y:(u.y+float((id/6-idx*11)%2))*.5;
    float h=plume?.74+y*.33:y;
    vec2 mark=vec2(cell%100,cell/100)-vec2(50.,40.);
    float scale=tile==0?.069:(tile==1?.179:(tile==2?.487:1.31));
    vec2 anchor=cam.eye.xz-cam.z.xz*scale*26.;
    if(t>17.){
        scale=tile==0?.39:(tile==1?.93:(tile==2?2.18:5.0));
        anchor=cam.eye.xz-cam.z.xz*scale*22.;
    }
    vec2 grid=floor(anchor/scale)+mark;
    float batch=grid.x+grid.y*263.+float(tile)*400.;
    vec3 a=hash3(batch*.31),b=hash3(batch*.17+53.);
    vec2 center=(grid+a.rg)*scale;
    vec2 to=center-cam.eye.xz;
    float d=length(to);
    float near=tile==0?.04:scale*15.7;
    float far=scale*50.;
    float existence=smoothstep(near,near+scale*3.7,d)*(1.-smoothstep(far-scale*9.,far,d));
    existence*=1.-smoothstep(32.,40.,abs(mark.y));
    existence*=1.-smoothstep(43.,50.,abs(mark.x));
    Reed v_out=Reed(vec4(3,3,1,1),vec4(0.),vec4(0.),float(0.),float(0.));
    if(existence<.002||d<.105)return v_out;
    vec3 test=vec3(center.x,0,center.y)-cam.eye;
    float z=-dot(cam.z,test);
    if(z<-.6||abs(dot(cam.x,test))>z*s.span*.5/cam.distance+1.17+scale)return v_out;
    vec2 site=center;
    vec3 c=hash3(batch*.61+float(plume?0:which)*15.51);
    vec3 e=hash3(batch*.273+float(plume?0:which)*1.592);
    site+=(c.rg-.5)*scale*.95;
    float cover=shore(site);
    if(cover<.05)return v_out;
    vec2 v=site;
    float transit=sin(.47*v.x+.335*v.y-2.78*t+.78*sin(.57*v.x-.392*v.y+1.3*t));
    float breeze=sin(1.513*v.x+.7*v.y-4.0*t+.92*transit)+.69*sin(2.883*v.x-.832*v.y-2.79*t);
    float r=length(site);
    float travel=shock(t)-r+2.47*sin(.13*v.x+.15*v.y)+1.29*transit;
    float wave=smoothstep(-1.9,3.72,travel);
    float crest=g(travel*.22);
    float blow=storm(t)*.86;
    float hair=.83+.095*sin(v.x*.66+v.y*.44)+.081*sin(1.39*v.y-1.4*v.x)+.094*transit;
    float tip=.92*hair*(.645+.46*a.b+.13*c.r)*(.59+.50*e.r+.18*float(which==0||plume));
    if(t>17.)tip*=1.579;
    vec2 wind=vec2(.39+.155*transit+.113*breeze,-.077+.111*transit);
    wind=mix(wind,-normalize(v+.0001)*(.584+.235*transit+.148*breeze),blow);
    wind=mix(wind,normalize(v+.0001)*1.24,wave);
    vec2 bend=wind*(.81+.34*b.g)+.61*(c.bg-.5);
    vec2 loc=site+tip*cover*(bend*h*mix(.24+h*.76,.84+.16*h,wave)+.11*(e.gb-.5)*h);
    float height=h*tip*cover*(1.-.302*min(1.55,length(bend))*h-.47*wave);
    vec3 pt=vec3(loc.x,land(site)+height,loc.y);
    float width=scale*(.045+.058*b.r)*(1.09-.93*h*h);
    if(plume)width=min(scale*.132,t<17.?.021:.097);
    width*=existence;
    vec3 along=normalize(vec3(bend.x*h*1.35,.83-.40*h,bend.y*h*1.35));
    vec3 across=normalize(cross(along,cam.z));
    pt+=u.x*width*across;
    vec4 np=project(pt,cam,s);

    float warmth=.29+.38*c.b+.32*a.b;
    float band=.51+.24*transit+.155*breeze+.22*sin(.41*v.x+.39*v.y-t*1.44);
    float spec=saturate(.15+.86*sq(dot(normalize(vec3(.55,.34,-.64)),across))+.14*b.z);
    vec3 base=mix(vec3(.051,.028,.009),vec3(.313,.185,.054),warmth);
    vec3 gloss=vec3(1.,.756,.426);
    vec3 col=base*(.34+.46*band+.29*c.r)*(.087+1.17*h*h);
    col+=gloss*(plume?.58:.17)*spec*h*h*(.49+.83*a.g)*(.66+.38*band);
    float rim=g((np.x/np.w+.68+.73*s.az)*2.08);
    col*=.39+rim*.73;
    if(plume)col+=gloss*(.07+.24*b.g)*(.52+rim*.66);
    col*=.52+.26*transit+.31*sq(sin(.256*v.x+.191*v.y-t*.73));
    vec3 night=mix(vec3(.013,.016,.022),vec3(.148,.142,.124),saturate(.14+band*.26+h*.38));
    col=mix(col,col*.111+night*(.32+.84*h)*(.52+.54*band),blow);
    col+=boltLight*thunder(t)*(.013+.054*h);
    col*=1.-.47*smoothstep(1.11,3.56,t);
    if(t>=17.){col+=amber*(crest*.72+.137*wave)*(.11+.78*a.b);col*=.89+.38*h;}
    return Reed(np,vec4(col,b.r),vec4(u.x,y,float(plume),c.g),d,np.w);
}
void main(){
    Reed v=vertexMain(gl_VertexID,shot);
    vec4 clip=v.pos;
    gl_Position=vec4(clip.x,-clip.y,2.*clip.z-clip.w,clip.w);
    pass_light=v.light;
    pass_grain=v.grain;
    pass_range=v.range;
    pass_depth=v.depth;
}
`,
    seedHead: `
in vec4 pass_light;
in vec4 pass_grain;
in float pass_range;
in float pass_depth;

uniform sampler2D backdrop;
vec4 fragmentMain(Reed w,Shot shotState){
Shot s=shotState;
vec4 under=texture(backdrop,gl_FragCoord.xy/vec2(s.width,s.height));

    vec3 rgb=w.light.rgb;
    vec2 p=w.grain.xy;
    if(w.grain.z>.5){
        float width=.06+.94*pow(saturate(1.-sq(p.y*2.04-1.)),.58);
        float fur=.5+.5*sin(113.*(p.y-abs(p.x)*.31)+1.52*sin(p.y*47.+w.grain.w*12.));
        float edge=abs(p.x)/max(.0001,width);
        float mask=1.-smoothstep(.23+.414*fur,1.,edge);
        if(mask<.03)discard;
        rgb*=.69+.65*fur;
        rgb=mix(under.rgb,rgb,mask*(.61+.33*fur));
    }else{
        rgb*=.87+.25*(1.-abs(p.x));
    }
    float fade=s.time>17.?smoothstep(67.,228.,w.range):smoothstep(8.1,32.,w.range);
    rgb=mix(rgb,under.rgb,fade);
    return vec4(rgb,w.depth);
}
out vec4 result;
void main(){result=fragmentMain(Reed(gl_FragCoord,pass_light,pass_grain,pass_range,pass_depth),shot);}
`,
    billow: `
out vec2 pass_uv;
out vec4 pass_shift;
out vec3 pass_tint;
out float pass_fade;
Mist vertexMain(int id, Shot s){
    int j=id/6;
    vec2 uv=splat[id%6];
    float t=s.time;
    vec3 a=hash3(float(j)+871.758),b=hash3(float(j)+24.326),c=hash3(float(j)+17.81);
    float az=2.4*float(j)+.49*a.r,r=14.+a.g*16.,h=-1.6+4.02*c.g;
    vec2 extent=vec2(6.+4.31*c.b,1.2+2.6*a.b);
    float alpha=0.;
    vec3 tint=vec3(.117,.137,.151);
    float wrinkle=.9;
    float roll=t*.185;
    Mist off=Mist(vec4(3,3,1,1),vec2(0.),vec4(0.),vec3(0.),float(0.));
    if(t<16.9){
        if(j>148)return off;
        if(j<97){
            r=18.+12.84*a.r;
            h+=.75*sin(t*1.3+b.b*TAU)-1.;
            alpha=.246*smoothstep(1.8,2.72,t)*(1.-smoothstep(5.,5.68,t))+.138*smoothstep(9.8,10.44,t);
            if(t>9.8)h+=2.93*(t-9.8);
            tint*=.53+.62*c.g;
            az+=.031*t;
        }else{
            h=-23.7+a.b*2.3;
            r=5.+c.b*14.;
            extent*=.422;
            alpha=.165*smoothstep(3.6,4.31,t);
            h+=max(0.,t-9.7)*(2.31+4.7*c.g);
            tint=vec3(.044,.054,.062)*(.51+.68*a.r);
            az+=.068*t;
        }
        tint+=boltLight*thunder(t)*.271;
    }else{
        float age=t-17.047;
        if(j<176){
            float t0=age-.164*a.r;
            if(t0<.0)return off;
            float life=smoothstep(0.,.435,t0);
            az+=.031*t0;
            r=(2.+c.r*29.)*life+3.6*t0;
            h=(-1.3+t0*(6.16+7.5*c.g)-2.88*t0*t0)*(.35+.67*b.g)+.53;
            extent=vec2(5.34+7.2*c.r,3.08+4.23*a.b)*life;
            tint=mix(vec3(.048,.049,.057),vec3(.224,.167,.096),.76*b.r+.15*life);
            tint+=amber*.32*g((age-.38)*1.91);
            alpha=.38*life*(1.-smoothstep(1.63,4.8,t0));
            wrinkle=1.44;roll=age*.57;
        }else{
            float behind=18.*pow(c.g,1.71);
            r=shock(t)-behind+(b.b-.5)*6.1;
            float offset=sin(az*11.+a.r*2.91)+sin(1.8*az)+.53*sin(az*34.-t*3.77);
            r+=2.17*offset;
            h=(1.+2.39*offset+5.5*b.g+4.31*sq(sin(az*3.))) * (.82+.38*b.b);
            float sc=1.+.0027*r;
            extent=vec2(8.34+6.7*c.r,3.51+4.51*a.b)*sc;
            tint=mix(vec3(.152,.139,.116),vec3(.698,.555,.361),c.b);
            tint+=steel*.087*sq(b.b)*offset;
            tint+=amber*g((r-shock(t))*.23)*.33;
            alpha=(.129+.297*c.g)*smoothstep(31.,52.,r)*(1.-smoothstep(248.,562.,r));
            roll=age*.331;
        }
    }
    if(alpha<.003)return off;
    vec3 center=vec3(r*cos(az),h,r*sin(az));
    Projection cam=camera(s);
    float range=dot(cam.z,cam.eye-center);
    if(range<.865)return off;
    vec3 p=center+cam.x*(uv.x*extent.x)+cam.y*(uv.y*extent.y);
    vec4 cp=project(p,cam,s);
    vec2 tr=a.rg*3.7+vec2(-.038,.014)*roll;
    float power=alpha*smoothstep(1.,6.,range);
    return Mist(cp,uv,vec4(tr,wrinkle,roll+c.r*12.),tint,power);
}
void main(){
    Mist v=vertexMain(gl_VertexID,shot);
    vec4 clip=v.screen;
    gl_Position=vec4(clip.x,-clip.y,2.*clip.z-clip.w,clip.w);
    pass_uv=v.uv;
    pass_shift=v.shift;
    pass_tint=v.tint;
    pass_fade=v.fade;
}
`,
    spray: `
in vec2 pass_uv;
in vec4 pass_shift;
in vec3 pass_tint;
in float pass_fade;
uniform highp sampler2D u_noise;
vec4 fragmentMain(Mist i,Shot shotState,highp sampler2D noise){

    vec2 uv=rot(i.uv,i.shift.w)*i.shift.z;
    vec4 a=texture(noise,uv*.263+i.shift.xy);
    vec4 b=texture(noise,uv*1.343-i.shift.xy);
    float radial=dot(i.uv,i.uv);
    float fray=.45*a.r+.36*a.g+.183*b.r+.121*b.b;
    float fade=saturate(i.fade*smoothstep(.302,.78,fray)*(1.-smoothstep(.041,.947,radial-.245*(a.a-.49))));
    return vec4(i.tint*(.56+.83*a.b+.1*b.g),fade);
}
out vec4 result;
void main(){result=fragmentMain(Mist(gl_FragCoord,pass_uv,pass_shift,pass_tint,pass_fade),shot,u_noise);}
`,
    leader: `
out vec2 pass_uv;
out vec3 pass_rgb;
out float pass_gain;
Spark vertexMain(int id, Shot s){
    int n=id/6, seg=n%64, fork=(n/64)%8, j=n/(8*64);
    vec2 uv=cornersL[id%6];
    float t=s.time;
    vec3 A=vec3(0.),B=vec3(0.);
    vec3 hue=vec3(.365,.686,1.);
    float radius=1.,strength=0.,rate=12.,frenzy=1.,bend=0.;
    vec3 rnd=hash3(20.4+float(j)*7.7);
    vec3 other=hash3(float(j)+.311);
    float side=j%2==0?-1.:1.;
    Projection cam=camera(s);
    if(t<9.3){
        if(j<6){
            Piece blade=relic(2);
            A=transform(blade.pivot.xyz+vec3(-.066,-.28,.101),blade,2,t,false);
            B=transform(blade.pivot.xyz+vec3(.057,.245,.108),blade,2,t,false);
            A+=vec3(.178*(rnd.r-.5),.042*other.g,.1*rnd.b);
            B+=vec3(.24*(rnd.b-.5),.036*rnd.r,-.06*rnd.g);
            strength=(.35*arcEvent(t,7.949+.091*rnd.g,6.1)+.23*arcEvent(t,8.36+.193*rnd.b,6.))*1.3;
            bend=.012;frenzy=.84;radius=.72;
        }
    }else if(t<12.4){
        if(j<5){
            float when=j==0?9.74:(j==1?10.842:9.763+.041*rnd.b);
            vec3 v=cam.eye-cam.z*cam.distance*1.73;
            A=v+(cam.x*(side*(.22+.32*rnd.b))+cam.y*.42)*s.span;
            B=(j<2?v+(cam.x*side*(.45+.34*rnd.g)+cam.y*-.08)*s.span:vec3(0,-23.4,0));
            strength=arcEvent(t,when,j<=1?7.:4.6)*(j<2?1.5:3.1);
            if(j==3){A=vec3(0,33.,.12);strength+=1.44*arcEvent(t,9.85,4.)+.51*arcEvent(t,10.28,6.7);}
            radius=j<2?1.:1.56;frenzy=.82;
        }else if(j<22){
            Piece sh=relic((j*7)%94);
            A=transform(relic(0).pivot.xyz,relic(0),0,t,false);
            B=transform(sh.pivot.xyz,sh,j*7%94,t,false);
            strength=(.29*arcEvent(t,9.33+.38*other.b,6.)+.94*arcEvent(t,9.76+.541*rnd.b,4.2)+.14*arcEvent(t,10.82+.77*rnd.g,7.));
            radius=.99;frenzy=.59;bend=.21;rate=11.;
        }
    }else if(t<17.0){
        int index=int(j*7)%94;
        Piece frag=relic(index),otherF=relic((index+8)%94);
        A=transform(frag.pivot.xyz,frag,index,t,false);
        B=transform(otherF.pivot.xyz,otherF,(index+8)%94,t,false);
        if(j%3==1)B=transform(relic(0).pivot.xyz,relic(0),0,t,false);
        float flick=.62*arcEvent(t,12.416+2.16*other.g,9.);
        strength=flick*(1.-smoothstep(14.66,15.26,t))+.43*arcEvent(t,16.742+.18*rnd.b,8.);
        if(j<4)strength+=.092*arcEvent(t,14.53+.49*rnd.r,11.);
        radius=.93;frenzy=.47;rate=14.;
        if(j%3!=0)hue=mix(sun,amber,rnd.g);
    }else if(t<20.9){
        if(j<4){
            A=vec3(side*13.*rnd.g,91.,rnd.b*22.);B=crown(vec3(0.,0.,.25),t,false);
            strength=arcEvent(t,17.003+.061*other.g,5.82)*1.7;
            radius=1.46;frenzy=.81;
        }else if(j<7){
            A=crown(vec3(0.,-12.08,0.),t,false);B=vec3(9.*(rnd.r-.5),-23.,9.*(rnd.b-.5));
            strength=arcEvent(t,17.034+.046*rnd.g,3.3)*1.65;
            radius=1.729;frenzy=.51;hue=amber;
        }else if(j<11){
            A=cam.eye-cam.z*cam.distance*2.07+(cam.x*(side*(.421+.19*rnd.b))+cam.y*.467)*s.span;
            B=cam.eye-cam.z*cam.distance*2.07+(cam.x*(side*(.578+.23*rnd.b))+cam.y*.061)*s.span;
            strength=arcEvent(t,17.91+.93*float(j%2)+.093*rnd.g,7.63)*1.3;
            radius=1.34;frenzy=.82;
        }else{
            float a=(float(j)+.31*rnd.b)*TAU/25.;
            A=crown(vec3(0.,-12.08,0.),t,false);
            B=vec3(cos(a),0,sin(a))*(43.+68.*rnd.g)*smoothstep(17.03,17.83,t);
            radius=.91;frenzy=.42;
            strength=arcEvent(t,17.114+.29*rnd.g,5.1)*.71;
            hue=mix(amber,steel,rnd.b);
        }
    }else if(j<8){
        float v=1.475*float(j);
        A=crown(vec3(.123*side,-.56-v,.192),t,false);
        B=crown(vec3(.174*side,-1.698-v,.097),t,false);
        strength=arcEvent(t,20.966+.054*float(j),6.)*.56;
        radius=1.11;frenzy=.91;
    }
    if(fork>2&&t>12.)strength*=.31;
    Spark off=Spark(vec4(2,2,2,1),vec2(0.),vec3(0.),float(0.));
    if(strength<.03)return off;
    float frame=floor((t+other.g)*rate);
    float k=51.*rnd.b+.82*frame;
    float pulse=mix(.7,1.28,hash3(float(k)+.4).g);
    if(fork!=0){
        vec3 b=hash3(k+float(fork)*3.56);
        float u=floor(64.*(.079+.73*b.x))/64.;
        vec3 hinge=knot(A,B,u,k,frenzy,bend);
        vec3 end=hinge+(B-A)*.157+(b.yzx-.5)*length(B-A)*.438;
        A=hinge;B=end;
        k+=11.*float(fork);radius*=.37+.34*b.z;strength*=.23+.21*b.x;bend=0.;
    }
    float u0=float(seg)/64.,u1=float(seg+1)/64.;
    if(j<4)strength*=smoothstep(.0,.102,u0)*(1.-smoothstep(.84,1.,u1));
    if(j>=5 && j<9)strength*=smoothstep(.0,.095,u0);
    if(j>=5&&t>=17.01)strength*=1.-smoothstep(.7,1.,u1);
    vec3 p0=knot(A,B,u0,k,frenzy,bend),p1=knot(A,B,u1,k,frenzy,bend);
    vec4 v0=project(p0,cam,s),v1=project(p1,cam,s);
    if(min(v0.w,v1.w)<.28)return off;
    vec2 screenDim=vec2(s.width,s.height);
    vec2 slope=(v1.xy/v1.w-v0.xy/v0.w)*screenDim*.5;
    float len=length(slope);
    if(len<.015)return off;
    vec2 axis=slope/len;vec2 normal=vec2(-axis.y,axis.x);
    float unit=s.height/700.;
    float thick=radius*unit*(fork!=0?1.-.91*u0:1.-.33*u0);
    float width=max(.63,thick);
    float extent=min(.62*len,.61*width);
    vec4 pos=mix(v0,v1,uv.x);
    pos.xy+=2.*pos.w/screenDim*(normal*uv.y*width*4.3+axis*(uv.x*2.-1.)*extent);
    return Spark(pos,uv,hue,min(1.,thick/width)*strength*pulse);
}
void main(){
    Spark v=vertexMain(gl_VertexID,shot);
    vec4 clip=v.pos;
    gl_Position=vec4(clip.x,-clip.y,2.*clip.z-clip.w,clip.w);
    pass_uv=v.uv;
    pass_rgb=v.rgb;
    pass_gain=v.gain;
}
`,
    discharge: `
in vec2 pass_uv;
in vec3 pass_rgb;
in float pass_gain;

vec4 fragmentMain(Spark i,Shot shotState){

    float x=abs(i.uv.y);
    float core=g(x*6.5);
    return vec4(i.gain*(mix(i.rgb,vec3(1.),.72)*core*4.4+i.rgb*(.88*g(x*2.67)+.117*g(x*1.45))),0.);
}
out vec4 result;
void main(){result=fragmentMain(Spark(gl_FragCoord,pass_uv,pass_rgb,pass_gain),shot);}
`,
    seedDust: `
out vec2 pass_uv;
out vec3 pass_rgb;
Grain vertexMain(int id, Shot s){
    int idx=id/6;vec2 uv=splat[id%6];
    vec3 a=hash3(float(idx)+17.322),b=hash3(float(idx)+1.5),c=hash3(float(idx)+19.3);
    float t=s.time;
    Projection cam=camera(s);
    vec3 p;
    vec3 col=vec3(0.);
    float size=0.;
    if(t>=20.90){
        float near=1.-smoothstep(24.56,25.352,t);
        float tau=t-20.9;
        vec3 dd=hash3(float(idx)+52.78);
        p=(a-.5)*vec3(19.,6.6,9.);
        p+=vec3(-tau*.53+.31*sin(t*1.72+c.r*TAU),31.28-.226*tau+.092*sin(c.g*6.9+t*2.2),.174*sin(b.g*6.+t*.74));
        size=.00095+.0094*pow(b.g,7.);
        float pulse=.22+.72*sq(sin(1.611*t+6.44*c.r));
        col=mix(steel,amber,smoothstep(.67,.81,dd.g))*(.024+1.694*pow(dd.r,6.))*pulse*(.125+.875*near);
        if(idx>5837)col=vec3(0);
    }else if(idx<5700){
        float radius=idx<4200?6.4:20.;
        p=(a-.5)*radius*vec3(2.,2.24,1.61);
        p.y+=29.37;
        p+=vec3(-.22*t+.14*sin(2.*t+7.*c.x),t*(.031+.125*b.y)+.18*sin(c.z*22.+t),.31*cos(t*.5+c.y*22.));
        float back=smoothstep(10.51,14.91,t);
        size=.001+.007*pow(b.x,5.);
        if(idx>=4200)size*=3.;
        col=mix(vec3(.536,.514,.46),sun,smoothstep(.69,.72,c.y))*(.06+.51*b.z)*(.23+.77*sq(sin(t*1.7+b.x*42.)));
        col*=.38+min(1.,s.span*.15)+back*1.94;
        if(t<3.81){
            p=vec3((a.x-.5)*31.+.62*t,.09+2.51*a.g+.17*sin(3.*t+c.g*33.),cam.eye.z-fract((cam.eye.z-(a.z-.49)*52.)/52.)*52.);
            size*=.50;col=amber*(.13+.79*sq(c.r))*smoothstep(.53,.96,b.g);
        } else if(t<11.84){
            p.y+=mix(-53.77,0.,lift(t,b.z));
            col=steel*col*(.18+.53*thunder(t));
        }
    } else {
        float when=idx<6770?9.736+a.z*.61:(idx<8020?16.985+a.z*.068:16.979+a.z*.118);
        float tt=t-when;
        float th=a.x*TAU;
        vec2 r=vec2(cos(th),sin(th));
        float speed=1.4+17.*b.z;
        float start=idx<6770?8.*c.x:.16;
        float height=idx<6770?-23.82:23.85+14.78*a.z;
        p=vec3(r.x*(start+speed*tt),height+tt*((b.y-.5)*9.+(idx<6770?8.:2.))-3.7*tt*tt,r.y*(start+speed*tt));
        size=.003+.019*b.y;
        float life=idx<6770?1.46:(.47+2.56*b.x);
        float firefly=smoothstep(0.,.025,tt)*(1.-smoothstep(.14*life,life,tt));
        col=mix(fire,amber,b.y*.64)*firefly*(.96+7.8*c.x)*(.78+.22*sin(34.*tt+c.x*122.));
        if(idx<6770)col*=.61;
    }
    if(t>=16.992&&t<20.9&&idx<5700){
        float phi=TAU*b.y;
        float dt=t-17.06-3.56*a.z;
        float radius=537.56*a.z+dt*(23.15+46.3*b.r);
        float w=max(.0,dt);
        p=vec3(radius*cos(phi),.24+w*(1.2+11.3*c.r)-5.117*w*w,radius*sin(phi));
        float drift=smoothstep(0.,.12,dt)*(1.-smoothstep(.91,2.4,dt));
        size=.067+.221*pow(c.b,3.);
        col=mix(steel,amber,a.b)*drift*(.11+.86*b.b)*(.42+1.14*sq(sin(t*8.41+c.r*13.)));
        if(p.y<.02||radius<36.)col=vec3(0);
    }
    vec4 pt=project(p,cam,s);
    float delta=abs(1.-pt.w/cam.distance)*s.aperture*.17;
    float blur=sqrt(sq(size)+sq(delta)+sq(pt.w*s.span/(cam.distance*s.width)));
    float amp=sq(size/blur);
    float rad=2.*blur*cam.distance/s.span;
    vec2 corners=uv;
    if(idx>=5700){
        vec2 v=vec2(cos(TAU*a.x),sin(TAU*a.x));
        vec2 speed=vec2(dot(cam.x.xy,v),dot(cam.y.xy,v));
        float streak=length(speed)*(.33+1.61*b.z);
        corners=rot(uv*vec2(1.+streak,.80),atan(speed.y,speed.x));
        amp/=1.+streak*.41;
    }
    pt.xy+=corners*vec2(1.,aspect(s))*rad;
    if(pt.w<.31||col.r<.006)pt=vec4(3,3,1,1);
    return Grain(pt,uv,col*amp);
}
void main(){
    Grain v=vertexMain(gl_VertexID,shot);
    vec4 clip=v.pos;
    gl_Position=vec4(clip.x,-clip.y,2.*clip.z-clip.w,clip.w);
    pass_uv=v.uv;
    pass_rgb=v.rgb;
}
`,
    dust: `
in vec2 pass_uv;
in vec3 pass_rgb;

vec4 fragmentMain(Grain i,Shot shotState){

    float d=dot(i.uv,i.uv);
    return vec4(i.rgb*(1.-smoothstep(.24,1.,d)),0.);
}
out vec4 result;
void main(){result=fragmentMain(Grain(gl_FragCoord,pass_uv,pass_rgb),shot);}
`,
    combine: `
in vec2 coord;
uniform highp sampler2D u_tex;
vec4 fragmentMain(Quad i,Shot shotState,highp sampler2D tex){
Shot s=shotState;

    vec2 uv=i.uv;
    vec4 scene=textureLod(tex,uv,float(0));
    vec3 color=scene.rgb;
    if(scene.a<105.){
        
        vec2 unit=vec2(1./s.width,1./s.height);
        float ao=0.;
        float sc=clamp(1.81/s.span,.19,1.34)*s.width/1690.;
        for(int k=0;k<14;k++){
            float a=float(k)*2.40+hash(floor(i.position.xy))*.98;
            vec2 u=uv+vec2(cos(a),sin(a))*unit*(1.+float(k)*1.6*sc);
            float dz=scene.a-textureLod(tex,u,float(0)).a;
            float rad=(1.+float(k)*1.6*sc)*s.span/s.width;
            ao+=smoothstep(.35*rad,rad*.85,dz)*(1.-smoothstep(.012+rad,.18+rad,dz));
        }
        color*=1.-.86*ao/14.;
    }
    return vec4(color*s.inv,1.);
}
out vec4 result;
void main(){result=fragmentMain(Quad(gl_FragCoord,coord),shot,u_tex);}
`,
    grade: `
in vec2 coord;
uniform highp sampler2D u_tex;
vec4 fragmentMain(Quad i,Shot shotState,highp sampler2D tex){
Shot s=shotState;

    vec2 uv=i.uv;
    float t=s.time;
    float front=0.,wake=0.;
    float age=t-16.987;
    if(age>0. && age<.865){
        float ar=aspect(s);
        vec2 q=(uv-vec2(.50,.546))*vec2(ar,1.);
        float d=length(q)-age*2.00;
        d+=sin(q.x*65.+q.y*21.)*.003+sin(q.y*42.-q.x*63.)*.002;
        float env=smoothstep(.01,.11,age)*(1.-smoothstep(.52,.81,age));
        front=g(d*28.)*env;
        wake=g((d+.088)*16.)*env;
        uv+=normalize(q+.00001)*vec2(1./ar,1.)*(.033*front-.018*wake);
    }
    vec2 c=(uv-.5)*vec2(1.53,1.);
    
    vec3 col=textureLod(tex,uv,0.).rgb;
    vec2 pixel=vec2(.51)/vec2(s.width,s.height);
    vec3 box=(textureLod(tex,uv+pixel,0.).rgb+textureLod(tex,uv-pixel,0.).rgb+
        textureLod(tex,uv+pixel*vec2(1,-1),0.).rgb+textureLod(tex,uv+pixel*vec2(-1,1),0.).rgb)*.25;
    float contrast=length(col-box)/(.13+length(box));
    col=mix(col,box,.53*smoothstep(.09,.56,contrast));
    vec3 bloom=vec3(0.);
    float l=log2(s.width/1920.);
    for(int i=0;i<6;i++){
        float lev=float(i)+2.+l;
        vec2 du=exp2(lev)*vec2(.46/s.width,.46/s.height);
        vec3 sum=textureLod(tex,uv+du,float(lev)).rgb+textureLod(tex,uv-du,float(lev)).rgb+textureLod(tex,uv+vec2(-du.x,du.y),float(lev)).rgb+textureLod(tex,uv+vec2(du.x,-du.y),float(lev)).rgb;
        bloom+=max(vec3(0),sum*.25-.008)*(.048-.004*float(i));
    }
    
    float show=smoothstep(20.85,20.90,t);
    float horizon=smoothstep(24.55,25.31,t);
    col=col*.957+bloom*(.645-.287*show-.211*horizon+click(t)*.38);
    col*=1.-wake*.34;
    if(t>=16.995&&t<17.51){
        vec2 f=(uv-.5)*vec2(aspect(s),1.);
        col+=amber*(.91*g(f.y*103.)+.39*g(f.y*24.)+.26*g(length(f)*3.1))*g(f.x*.86)*click(t);
    }
    if(t>24.19&&t<24.81){
        vec2 ref=locate(crown(vec3(.0003,-12.069,.0004),t,false),s);
        vec2 dif=(uv-ref)*vec2(aspect(s),1.);
        float flash=g((t-24.494)*14.22);
        float white=g((t-24.49)*21.);
        vec3 cold=vec3(.69,.878,1.);
        float radial=length(dif);
        vec2 star=rot(dif,.514);
        col+=cold*white*(1.94*g(radial*142.)+.373*g(radial*32.)
           +.253*g(star.y*382.)*g(star.x*9.7)+.081*g(star.x*340.)*g(star.y*23.));
        col+=vec3(.82,.932,1.)*flash*(.205*g(dif.x*3.36)*g(dif.y*274.)+.049*g(dif.x*1.81)*g(dif.y*93.));
        col+=vec3(1.,.817,.569)*flash*(.019*g(dif.x*2.4)*g(dif.y*121.)+.057*g(length(dif)*13.));
    }
    col+=amber*front*.161;
    col*=1.-smoothstep(.08,1.16,dot(c,c))*.74;
    col*=1.25;
    float darkness=smoothstep(1.25,5.07,t)*(1.-smoothstep(6.1,8.92,t));
    col*=1.-.352*darkness;
    
    
    float descent=smoothstep(3.42,4.68,t)*(1.-smoothstep(8.4,9.85,t));
    float sizzle=saturate(thunder(t)*.56+.31*click(t));
    float level=mix(.575,1.03,descent)+.197*sizzle;
    float pass=g((uv.y-.474+.067*(uv.x-.5))*6.43);
    float pool=pass*(.55+.45*g((uv.x-.763)*2.91));
    level*=mix(1.,.412+.484*pool,horizon);
    float lightness=dot(col,vec3(.25,.65,.10));
    float lumKey=smoothstep(.095,.878,lightness);
    float colourKey=smoothstep(.007,.125,col.r-col.b);
    float strength=(1.-.67*lumKey)*(1.-.85*colourKey);
    col*=mix(vec3(1.),vec3(.785,.91,1.073),strength);
    col*=mix(level,1.,.48*lumKey+.16*colourKey);
    vec3 image=cine(col);
    float lum=dot(image,vec3(.28,.58,.14));
    image=mix(vec3(lum),image,.89+.162*colourKey);
    image*=.848+.152*smoothstep(.035,.55,lum);
    image+=vec3(.007,.011,.015)*(1.-lum);
    float grain=(hash(i.position.xy+13.*s.frame)+hash(i.position.yx-87.*s.frame)-1.);
    image+=grain*(.008+.011*lum);
    return vec4(image,1.);
}
out vec4 result;
void main(){result=fragmentMain(Quad(gl_FragCoord,vec2(coord.x,1.-coord.y)),shot,u_tex);}
`,
  }
  const shader = (...names) => names.map(name => glsl[name]).join('\n')
  const weather = program(null,
    shader("common","g","rot","aspect","mass","weather"), {"u_field": 0})
  const sky = program(null,
    shader("common","sq","g","rot","aspect","hit","camera","project","arcEvent","thunder","grip","bearing","crown","gateCenter","cloudSeal","beyond","locate","skyPixel","summit","sky"), {"u_plate": 0, "u_smoke": 1, "u_mountains": 4, "u_disc": 6, "u_field": 7, "u_alpine": 10, "u_vista": 11, "u_billows": 12})
  const metallic = program(shader("common","attributes","hash3","rot","aspect","click","camera","project","arcEvent","grip","bearing","crown","lift","transform","cloth","object"),
    shader("common","sq","g","rot","hit","click","awakened","camera","arcEvent","thunder","bearing","crown","perturb","glass","environment","metallic"), {"u_noise": 1, "u_ox": 2, "u_panel": 3, "relicTable": 14})
  const lakeSurface = program(shader("common","attributes","rot","aspect","camera","project","arcEvent","bearing","crown","shard"),
    shader("common","sq","g","rot","hit","arcEvent","thunder","storm","rouse","shock","lakeSurface"), {"u_noise": 1, "u_frost": 5, "u_field": 7, "u_cast": 8, "u_cliff": 9, "u_alpine": 10, "backdrop": 13, "relicTable": 14})
  const seedHead = program(shader("common","sq","g","hash3","rot","aspect","camera","project","arcEvent","thunder","storm","bearing","crown","shore","land","shock","prairie"),
    shader("common","sq","seedHead"), {"backdrop": 13, "relicTable": 14})
  const spray = program(shader("common","sq","g","hash3","rot","aspect","camera","project","arcEvent","thunder","bearing","crown","shock","billow"),
    shader("common","rot","spray"), {"u_noise": 1, "relicTable": 14})
  const discharge = program(shader("common","hash3","rot","aspect","camera","project","arcEvent","grip","bearing","crown","lift","transform","jag","knot","leader"),
    shader("common","g","discharge"), {"relicTable": 14})
  const dust = program(shader("common","sq","hash3","rot","aspect","camera","project","arcEvent","thunder","bearing","crown","lift","seedDust"),
    shader("common","dust"), {"relicTable": 14})
  const combine = program(null,
    shader("common","hash","combine"), {"u_tex": 0})
  const grade = program(null,
    shader("common","g","hash","rot","aspect","click","camera","project","arcEvent","thunder","bearing","crown","locate","cine","grade"), {"u_tex": 0})
  // Render graph for 玄锋. Do not interpolate the camera across a cut.
  const shot = new Float32Array(24)
  const skyLayer = target(), cloudLayer = target(), scene = target(true), lit = target(false,true)
  const cuts=[6.2,9.3,12.4,16.1,17,20.9]
  const cut=(keys,i,j)=>cuts.some(t=>i/16<t*120 && j/16>=t*120)
  const materials=['sky','mist','hammer','relief','winter','ice','seal','steppe','footprint','basalt','crags','vista']
  const copy=program(null,`
    in vec2 coord; uniform sampler2D source; out vec4 outputColor;
    void main(){ outputColor=texture(source,coord); }
  `,{source:13})
  return (t,w,h) => {
    pose(t,shot,16,cut,120)
    shot[15]=t; shot[16]=w; shot[17]=h; shot[22]=1; shot[23]=t*30
    set(shot)
    materials.forEach((m,i)=>bind(i,maps[m]))
    bind(14,maps.relics)
    if (t>=24.54) {
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_3D,maps.turbulence)
      cloudLayer.begin(Math.min(w>>1,512),Math.min(h>>1,288))
      draw(weather)
      cloudLayer.finish(12)
    } else bind(12,maps.mist)
    // The first pass provides the backdrop for distant terrain and grass tips.
    skyLayer.begin(w,h)
    draw(sky)
    skyLayer.finish(13)
    scene.begin(w,h)
    draw(copy)
    gl.enable(gl.DEPTH_TEST)
    if (t>2.1) meshes[t<17?'fracture':'iron'](metallic)
    if (t<12.4 || (t>=17 && t<20.90)) meshes.lake(lakeSurface)
    if (t<4.4 || (t>=11.4 && t<12.4) || (t>=17.16 && t<20.9)) {
      // GLES has no framebuffer fetch. Use the actual ground behind the seed heads.
      bind(13,skyLayer.tex)
      gl.copyTexSubImage2D(gl.TEXTURE_2D,0,0,0,0,0,w,h)
      draw(seedHead,66*100*80*4)
    }
    gl.depthMask(false)
    gl.enable(gl.BLEND)
    if ((t>1.81 && t<12.4) || (t>=17.095 && t<20.90)) {
      gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE)
      draw(spray,6*497)
    }
    gl.blendFuncSeparate(gl.ONE,gl.ONE,gl.ZERO,gl.ONE)
    if (t>=7.7 && t<=20.8) draw(discharge,6*64*8*36)
    draw(dust,6*9400)
    gl.disable(gl.BLEND)
    gl.depthMask(true)
    gl.disable(gl.DEPTH_TEST)
    scene.finish(0)
    lit.begin(w,h)
    draw(combine)
    lit.finish(0)
    screen(grade)
  }
})
