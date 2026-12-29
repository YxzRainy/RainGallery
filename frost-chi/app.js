// Generated from 悬锋 by 实时演示工程/双锋/port.py. All poses are evaluated in object space.
window.startScene(({gl,program,target,set,draw,screen,meshes,maps,pose,bind}) => {
  const glsl = {
    common: `
#define STRIKE_FRAME 54.
#define CLEAR_FRAME 301.
#define LIGHT_FRAME 324.
#define RISE_FRAME 336.
#define FORGE_FRAME 477.
#define SEAL_FRAME 1062.
#define ALIGN_FRAME 1200.
#define LOCK_FRAME 1383.
#define END_FRAME 1500.
#define PIT_DEPTH 4.76
#define IMPACT_SPEED 255.0
#define STOP_TIME 0.056
const float EYE=-3.55,QUAKE=13.25;
const float BASIN=5.8,SCARP=3.76;
const float PI=3.14159265, TAU=6.28318531;
const vec3 frost=vec3(.121,.475,1.),white=vec3(.68,.89,1.);
const vec3 heat=vec3(1.,.173,.019);
struct Shot {
    float span,fx,fy,fz,yaw,pitch,roll,fov,aperture;
    float angle,lift,shift,mirror,nParts,turn,time;
    float width,height,jx,jy,ax,ay,inv,frame;
};
const float IMPACT=STRIKE_FRAME/60., CLEAR_TIME=CLEAR_FRAME/60.;
struct Lens {vec3 z,x,y,eye;float distance;vec2 pupil;};
struct Quad{vec4 position ;vec2 uv;};
struct Vertex{vec3 p,n;vec2 uv;float mat,group,ao,extra;};
struct Surface{
    vec4 position ;
    vec3 v,p,n;
    vec2 uv;
    float mat ;
    float ao ;
    float depth; vec4 info ; float group ;
};
struct Piece {vec4 X,Y,Z,info;};
const vec3 pathUp=vec3(.817,1.,-.143);
const vec3 zeroPoint=vec3(.32,-1.278,0.);
const float FALLSCALE=.698;
const vec3 ion=vec3(.121,.568,1.);
struct FloeVertex {vec3 p,n;float rim,face,index;};
struct Chunk {vec4 centre;float seed,size,type,depth;};
struct Shard {
    vec4 clip;
    vec3 world,n,source;
    float edge,depth;
    vec4 state ;
};
struct Rock {vec3 p,n; float seed,height,dy,base;};
struct Shale {vec4 clip;vec3 p,n;vec3 data;float depth;};
struct Cavity {vec3 p,n;float base,wall,ridge,seed;};
struct Bowl {vec4 coord;vec3 p,n;vec4 state;float depth;};
struct GlacierVertex{vec3 p,n,anchor;float seed,mat,size;};
struct Glacier{
    vec4 position ; vec3 orig,n,w; vec3 data ;
    vec2 params ;float depth;
};
struct Spark{
    vec4 position;
    vec2 uv;
    vec3 rgb;
    float mode ;
};
const vec3 lowerBank=vec3(-14.4,-1.72,-8.82);
const vec3 bankSize=vec3(28.8,7.92,17.64);
struct Grain {vec4 position ; vec2 uv; vec4 color;};
layout(std140) uniform SceneBlock { Shot shot; };
#define saturate(x) clamp((x),0.,1.)

uniform highp sampler2D motionTable, pivotTable, debrisTable;
Piece rig(int address) {
    int key=clamp(address/1096-192,0,1632);
    int part=address%1096;
    ivec2 p=ivec2((part%548)*4, (key/4)*2 + part/548);
    ivec2 q=ivec2(p.x,min(p.y+2,816+part/548));
    float u=float(key%4)*.25;
    return Piece(mix(texelFetch(motionTable,p,0),texelFetch(motionTable,q,0),u),
      mix(texelFetchOffset(motionTable,p,0,ivec2(1,0)),texelFetchOffset(motionTable,q,0,ivec2(1,0)),u),
      mix(texelFetchOffset(motionTable,p,0,ivec2(2,0)),texelFetchOffset(motionTable,q,0,ivec2(2,0)),u),
      mix(texelFetchOffset(motionTable,p,0,ivec2(3,0)),texelFetchOffset(motionTable,q,0,ivec2(3,0)),u));
}
Chunk debrisAt(int index) {
    vec4 info=texelFetch(debrisTable,ivec2(index*2+1,0),0);
    return Chunk(texelFetch(debrisTable,ivec2(index*2,0),0),info.x,info.y,info.z,info.w);
}
`,
    attributes: `
layout(location=0) in vec3 xyz;
layout(location=1) in vec3 normalIn;
layout(location=2) in vec3 aUVW;
layout(location=3) in vec3 aProps;
uniform vec3 origin, span;
`,
    toWorld: `
vec3 toWorld(vec3 p) {
    return vec3(3.287,-1.72,0.) + (p-vec3(3.287,-1.72,0.))*vec3(BASIN,SCARP,BASIN);
}
`,
    fromWorld: `
vec3 fromWorld(vec3 p) {
    return vec3(3.287,-1.72,0.) + (p-vec3(3.287,-1.72,0.))/vec3(BASIN,SCARP,BASIN);
}
`,
    arrival: `
float arrival(float radius){return QUAKE+.027+.071*radius+.00115*radius*radius;}
`,
    g: `
float g(float u){return exp(-u*u);}
`,
    S: `
float S(float a,float b,float t){return smoothstep(a,b,t);}
`,
    square: `
float square(float x){return x*x;}
`,
    depthAt: `
float depthAt(float sec){
    float a=saturate((sec-IMPACT)/STOP_TIME);
    return PIT_DEPTH*(1.-(1.-a)*(1.-a)*(1.-a));
}
`,
    openPit: `
float openPit(float sec){
    return 1.-S(SEAL_FRAME/60.-.016,SEAL_FRAME/60.+.077,sec);
}
`,
    obscured: `
bool obscured(vec3 eye,vec3 p){
    if(p.y>=-1.72||eye.y<=-1.72)return false;
    vec2 hit=mix(eye.xz,p.xz,(eye.y+1.72)/(eye.y-p.y));
    return length(hit*vec2(1.,1.196))>14.61;
}
`,
    rimStart: `
float rimStart(float sec){return S(IMPACT+.02,IMPACT+.27,sec)*(1.-.94*S(5.68,7.14,sec));}
`,
    fall: `
float fall(float t){
    float dt=max(0.,IMPACT-t);
    return IMPACT_SPEED*dt*(1.-.196*dt);
}
`,
    hash3: `
vec3 hash3(float p){
    vec3 u=fract(p*vec3(.1031,.103,.0973));
    u+=dot(u,u.yzx+33.33);
    return fract((u.xxy+u.yzz)*u.zyx);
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
vec2 rot(vec2 a,float w){return vec2(a.x*cos(w)-a.y*sin(w),a.x*sin(w)+a.y*cos(w));}
`,
    camera: `
Lens camera(Shot s){
    Lens c;
    c.z=vec3(sin(s.yaw)*cos(s.pitch),sin(s.pitch),cos(s.yaw)*cos(s.pitch));
    vec3 r=vec3(cos(s.yaw),0,-sin(s.yaw)),u=cross(c.z,r);
    c.x=r*cos(s.roll)-u*sin(s.roll);
    c.y=u*cos(s.roll)+r*sin(s.roll);
    c.distance=s.span*.5/tan(.5*s.fov);
    c.pupil=vec2(s.ax,s.ay)*s.aperture;
    c.eye=vec3(s.fx,s.fy,s.fz)+c.z*c.distance;
    return c;
}
`,
    project: `
vec4 project(vec3 v,Lens c,Shot s){
    v-=c.eye;
    float d=-dot(v,c.z);
    vec2 p=(vec2(dot(v,c.x),dot(v,c.y))+c.pupil*(d/c.distance-1.))*(2.*c.distance/s.span);
    p.y*=s.width/s.height;
    p+=2.*vec2(s.jx/s.width,s.jy/s.height)*d;
    return vec4(p,d-c.distance*.135,d);
}
`,
    located: `
vec2 located(vec3 v,Shot s){
    Lens c=camera(s);vec4 r=project(v,c,s);
    return .5+vec2(.5,-.5)*r.xy/r.w;
}
`,
    furnace: `
vec3 furnace(float l){
    float f=max(0.,l);
    return vec3(f,.114*pow(f,1.41),.009*pow(f,2.08));
}
`,
    environment: `
vec3 environment(vec3 r,vec3 p,float rough,float t){
    float x=r.x+.052*p.x-.39*sin(.88*t)+.078*p.z;
    float y=r.y+.07*p.y+.087*sin(p.x*.92-t*2.)+.197*r.x;
    float w=rough;
    float roof=g((y-.661)/(.152+w))*(.81+.6*g((x-.34)*3.9));
    float trace=g((y-.156)/(.011+w*.42))*(.634+1.24*g((x+.26)*2.7));
    float side=g((x-.652-.31*r.y)/(.042+w))*(.62+.84*g(r.z*1.6));
    float rim=g((y+.719)/(.022+w))+.41*g((y+.233)/(.068+w));
    float low=g((x+.76)/(.163+w))*g((r.z-.061)*1.03);
    vec3 L=vec3(.04,.064,.096)*(.55+.42*r.y);
    L+=vec3(.915,.921,.959)*(roof*1.24+trace*1.39);
    L+=vec3(.39,.658,1.)*(1.3*side+rim*1.88+.291*g((y+.49)*2.93));
    L+=vec3(.97,.814,.646)*.995*low;
    L+=vec3(.64,.834,1.)*(.372*g((x+y*.56-.1)/(.04+w))+.21*g((x-.247)/(.091+w)));
    
    float notch=.117+.883*S(.19,.535,abs(y+.253*x-.293*r.z));
    L*=notch;
    L+=vec3(1.,.882,.712)*2.45*g((y-.033-.488*x)/(.012+w*.417))*g((x-.42)*1.6);
    L+=vec3(.546,.779,1.)*2.55*g((x+.059+.146*y)/(.007+w*.342))*g((y+.29)*1.243);
    return L*(.229+.523*S(.334,1.391,L.y));
}
`,
    show: `
vec3 show(vec3 v,Shot s,bool dir){
    v.yz=rot(v.yz,s.turn);
    v.xy=rot(v.xy,s.angle);
    if(!dir)v+=vec3(s.shift,s.lift,-.143*fall(s.frame/60.));
    return v;
}
vec3 show(vec3 v,Shot s){return show(v,s,false);}
`,
    unshow: `
vec3 unshow(vec3 v,Shot s){
    v-=vec3(s.shift,s.lift,-.143*fall(s.frame/60.));
    v.xy=rot(v.xy,-s.angle);
    v.yz=rot(v.yz,-s.turn);
    return v;
}
`,
    scar: `
float scar(float f){return 3.595-.718*f+.163*sin(14.2*f+.35)+.079*sin(29.7*f+1.29)+.033*sin(73.8*f);}
`,
    spine: `
float spine(float x){return .426+.00708*square(max(0.,x-2.676))+.033*square(max(0.,x-6.931));}
`,
    band: `
float band(float x){return .681-.166*square(max(x-8.734,0.));}
`,
    advance: `
float advance(float x){return saturate((x-3.206)/7.492);}
`,
    lockTime: `
float lockTime(float x){return 5.651+2.552*pow(advance(x),.917);}
`,
    forgeTime: `
float forgeTime(float x){return 8.339+1.799*advance(x);}
`,
    frostTime: `
float frostTime(float x){return 11.54+1.685*saturate(x/10.7);}
`,
    flare: `
float flare(float t,float at,float decay){return S(at-.019,at+.006,t)*exp(-max(0.,t-at)*decay);}
`,
    stratosphere: `
vec3 stratosphere(vec3 ray,vec4 veil,float seconds,highp sampler2D env){
    float u=atan(ray.x,-ray.z);
    float e=asin(abs(ray.y));
    vec2 p=vec2(.496+.463*u,.829-.946*e);
    p+=vec2(.009*(veil.r-.5)-seconds*.004,.012*(veil.g-.48))*S(.067,.249,e);
    
    float deck=.704-.746*atan(abs(ray.y),-ray.z)+.031*(veil.b-.5);
    p.y=mix(p.y,deck,S(.35,.97,abs(u)));
    vec3 src=texture(env,p).rgb;
    float altitude=S(.03,.263,e);
    float lum=dot(src,vec3(.231,.621,.148));
    vec3 base=vec3(.337,.566,.875)*(.001+pow(lum,2.657)*.549);
    base*=.694+.452*veil.b+.124*veil.r;
    base*=1.-.574*g(e*8.);
    base+=vec3(.048,.094,.165)*g((e-.03)*12.)*(.331+.751*veil.g);
    base+=vec3(.057,.115,.178)*g((u+.314+.29*e)*4.76)*.527*altitude*veil.b;
    return base;
}
`,
    fireball: `
vec3 fireball(vec3 ray,vec3 eye,float seconds,highp sampler2D fog,float rough){
    float age=seconds-IMPACT;
    vec3 toGround=(zeroPoint-eye)/FALLSCALE;
    vec3 axis=normalize(pathUp);
    vec3 lateral=cross(ray,axis);
    float norm=max(.001,length(lateral));
    lateral/=norm;
    float a=-dot(toGround,cross(lateral,ray))/norm;
    float n=dot(toGround,lateral);
    float h=a/length(pathUp);
    float z=fall(seconds)/FALLSCALE;
    vec3 point=toGround+z*pathUp;
    float range=length(point);
    float core=length(cross(ray,point));
    float behind=h-z;
    float f=clamp(range/166.,.68,1.71);
    float travel=max(0.,behind);
    float life=travel/333.+max(0.,age);
    float body=S(-.33,1.2,behind)*(1.-S(.039,.406,life))*(1.-S(316.,421.,h));
    float burn=(.837+.163*S(.0,.22,seconds))*(1.-S(-.007,.033,age));
    vec3 col=vec3(0);
    float g1=max(0.,age);
    float flame=.72+.116*sin(103.8*seconds)+.095*cos(seconds*55.1)+.081*sin(seconds*39.);
    float rad=(.91+.527*flame)*f+rough;
    col+=vec3(1.,.827,.588)*burn*flame*(
       31.*g(core/rad)+2.971*g(core/(rad*2.89))+.289*g(core/(rad*8.4)));
    col+=vec3(.124,.456,1.)*burn*(.295*g(core/(rad*9.14))+.062*g(core/(rad*24.81)));
    float span=1.394+.029*travel+4.713*g1;
    if(body>.00001&&abs(n)<span*8.1+8.){
        vec2 uv=vec2(float(n)*.08,h*.027);
        vec4 broad=texture(fog,uv*.516+vec2(-.18,.29)*seconds);
        vec4 small=texture(fog,uv*2.03+.177*broad.rg+vec2(.024,.795)*seconds);
        vec4 dust=texture(fog,uv*5.+.093*small.xz+vec2(.739,1.95)*seconds);
        float cloud=.43*broad.b+.334*small.r+.236*dust.g;
        float left=n+(broad.x-.5)*span*1.48+1.31*life;
        float d=left/(span+rough);
        float k=body*(.423+1.178*cloud);
        float coast=exp(-life*13.84)*burn;
        float line=g(d*(.913+.924*small.g))*exp(-life*6.213);
        float spire=g((float(n)+.126*(small.r-.5))/(.56+rough+.19*small.g));
        float vapor=g((d+.893*(small.w-.5))*.656);
        float plumes=pow(S(.212,.814,cloud),1.41);
        float edge=g((abs(d)+2.164*(cloud-.5)-.86)*3.17);
        col+=k*ion*(.245*vapor+.147*g(d*.272))*(1.-S(.031,.305,life));
        col+=k*vec3(.956,.911,.821)*(line*(1.378+3.92*cloud)+coast*spire*12.);
        col+=k*vec3(.419,.642,.872)*(.613*edge+.463*vapor)*plumes;
        col+=k*white*plumes*coast*1.632*g(d*.74);
        float skirt=(.678+1.25*small.r)*g((abs(n)-.396-.059*travel)/(.276+.026*travel+rough));
        col+=vec3(.385,.711,.992)*skirt*float(k)*1.641*coast;
    }
    return col;
}
`,
    bedrock: `
vec3 bedrock(vec2 p,vec3 ray,vec3 skyColor,vec4 stone,vec4 micro,vec4 cloud,
               float hit,float t,float height,float seconds){
    vec3 N=normalize(vec3((stone.r-.5)*1.92+(micro.r-.5)*.776,
                  .981,(stone.g-.5)*1.92+(micro.g-.5)*.741));
    vec3 ref=reflect(ray,N);
    float bright=saturate(dot(N,normalize(vec3(-.448,.473,-.829))));
    float glaze=pow(saturate(dot(ref,normalize(vec3(-.314,.288,-.894)))),13.);
    float wet=pow(saturate(dot(ref,normalize(vec3(.485,.217,-.83)))),24.);
    float ash=(.256+1.137*stone.z)*(.547+.603*micro.z)*(.74+.45*cloud.g);
    float ao=stone.w*(.563+.617*micro.w);
    vec3 base=mix(vec3(.008,.013,.021),vec3(.029,.038,.052),saturate(ash*1.042));
    vec3 col=base*(.184+.817*bright)*ao*(.317+1.18*ash);
    col+=vec3(.119,.181,.245)*(glaze*.248+wet*.189)*ao*ash;
    col+=vec3(.036,.067,.101)*pow(saturate(micro.z),3.2)*stone.z;
    col+=skyColor*.045*ao;
    float radial=length((p-vec2(.45,-.04))*vec2(.68,1.41));
    float falloff=exp(-.139*radial);
    float lift=exp(-height*1.491);
    float shade=g((p.y-.09)/(.286+height*.371))*g((p.x+.528)*.248)*lift;
    float contact=g(length((p-vec2(.326,.08))*vec2(.79,1.74))*2.33)+g(length(p-vec2(-3.62,.027))*3.36);
    col*=1.-saturate(.927*shade+.69*contact*lift);
    float cold=flare(t,EYE,5.23)+.543*flare(t,1.745,4.513);
    vec3 bounce=frost*(cold*.282+.036*S(EYE,EYE+.27,t)+.044*flare(t,QUAKE,3.2));
    col+=bounce*(.236+glaze+ash)*ao*g(radial*.44);
    col+=vec3(.159,.361,.628)*pow(saturate(stone.a),2.)*ash*falloff*.062;
    float x=2.17+8.53*S(7.99,10.523,t);
    float flame=exp(-.454*abs(p.y))*(g((x-p.x)*.681)+.23*g((x-p.x)*.17))*S(8.,8.347,t)*(1.-S(10.34,11.364,t));
    col+=heat*flame*(.028+.3*glaze+.11*stone.z)*ao;
    col=mix(col,vec3(.012,.024,.045)*(.63+.439*cloud.y),.84*S(11.,132.,hit));
    return col;
}
`,
    turbulence: `
vec4 turbulence(vec2 uv,float t,highp sampler2D smoke){
    vec4 d=texture(smoke,uv*.511+vec2(-.009,.033)*t);
    vec4 m=texture(smoke,uv*.849+vec2(.026,.012)*t+.265*d.xy);
    return texture(smoke,uv+vec2(-.033,.061)*t+.207*d.wz+.102*m.xz);
}
`,
    tempest: `
vec3 tempest(vec3 ray,float t,vec4 veil,highp sampler2D sky){
    float longitude=atan(ray.x,max(.28,abs(ray.z)));
    float alt=ray.y>.185?.185+.082*tanh((ray.y-.185)/.082):ray.y;
    vec2 uv=vec2(.5+.497*sin(3.037*longitude),.816-2.964*alt);
    uv.y+=.0073*(veil.x-.5)*S(.071,.124,ray.y);
    vec4 c=texture(sky,uv);
    vec4 w=texture(sky,vec2(.44+.594*longitude,.831-alt*2.569));
    c=mix(c,w,S(.284,.483,abs(longitude)));
    vec2 highUV=vec2(.755-.503*longitude+.033*(veil.w-.5),.073+.562*(ray.y-.19)+.028*(veil.y-.5));
    vec4 upper=texture(sky,highUV);
    c=mix(c,upper,S(.143,.291,ray.y));
    float lum=dot(c.rgb,vec3(.271,.581,.148));
    vec3 light=vec3(.317,.581,.849);
    float wind=.62+.58*veil.y+.17*veil.x;
    vec3 b=light*pow(lum,2.83)*.274*wind;
    float shaft=g((longitude+.224+ray.y*.482)*6.74);
    b+=vec3(.038,.088,.126)*shaft*S(.11,.617,veil.y)*S(.013,.178,ray.y)*(.097+lum);
    b+=vec3(.05,.111,.203)*g((longitude-.11-ray.y*.35)*14.28)*pow(lum,3.2)*.219;
    float shock=.601*flare(t,EYE,3.84)+.81*flare(t,QUAKE,2.68)+flare(t,1.742,3.741)+flare(t,8.283,4.621)+.698*flare(t,11.52,5.4);
    b+=light*pow(lum,3.761)*(.279*shock+.026);
    b*=.411+.588*S(.008,.117,abs(ray.y));
    b+=vec3(.0021,.00461,.0089)*(.287+.616*veil.x);
    float curtain=g((longitude-.299)*2.638)*g((ray.y-.205)*6.661);
    b+=vec3(.102,.188,.284)*curtain*(.185+.438*veil.w+.131*veil.x)*(.66+.34*lum);
    float overhead=S(-3.348,-2.476,t)*(1.-S(.452,1.847,t));
    b*=1.-.342*overhead;
    return b;
}
`,
    cap: `
vec3 cap(vec3 sky,vec3 ray,vec4 veil,float seconds,float span,highp sampler2D alps){
    float bearing=atan(ray.x,max(.28,abs(ray.z)));
    float elevation=atan(abs(ray.y),max(.31,abs(ray.z)));
    float u=clamp(bearing,-1.04,1.04);
    float x=.537+.588*u-.112*u*u*u;
    float y=.8-1.759*elevation;
    float far=S(32.,321.,span);
    float lod=mix(1.34,.076,far);
    vec4 c=textureLod(alps,vec2(x,max(vec3(0),y)),float(lod));
    float lum=dot(c.rgb,vec3(.22,.62,.16));
    vec3 frostLight=vec3(.306,.571,.899);
    vec3 tone=pow(c.rgb,vec3(2.39))*.119+frostLight*pow(lum,2.64)*.381;
    float high=g((x-.57)*4.61);
    float mist=.113+.482*veil.z+.311*veil.g;
    tone*=.747+.43*mist;
    tone+=vec3(.029,.063,.105)*g(elevation*16.)*(.234+.531*veil.b);
    tone+=frostLight*g((x-.591)*14.)*g((elevation-.084)*21.)*.061;
    float pulse= .864*exp(-abs(seconds-(SEAL_FRAME/60.+.02))*4.337);
    pulse+=.917*flare(seconds,IMPACT,4.476);
    tone+=frostLight*lum*pulse*(.141+.505*g(elevation*8.61));
    float line=-.087+.077*(veil.g-.5)+.33*high;
    float horizon=S(line,line+.127+.234*high,y);
    float weight=mix(.381,.986,S(17.,109.,span));
    return mix(sky,tone,horizon*weight);
}
`,
    kicked: `
float kicked(float d,float f,float attenuation){
    float t=max(.0,d);
    return exp(-attenuation*t)*(sin(f*t)+.421*sin(f*1.831*t));
}
`,
    currentCenter: `
vec3 currentCenter(float t,int i,Shot s,int poses,int pivots){
    float h=clamp(t*120.,0.,1919.99);
    int stride=int(s.nParts);
    int k=int(h)*stride+i;
    Piece a=rig(k), b=rig(k+stride);
    vec4 pivot=texelFetch(pivotTable,ivec2(i,0),0);
    return show(vec3(dot(mix(a.X,b.X,fract(h)),pivot),dot(mix(a.Y,b.Y,fract(h)),pivot),dot(mix(a.Z,b.Z,fract(h)),pivot)),s);
}
`,
    tone: `
vec3 tone(vec3 x){
    vec3 y=x*(2.09*x+.083)/(x*(2.2*x+.692)+.139);
    return pow(saturate(y),vec3(.462));
}
`,
    sky: `
in vec2 coord;
uniform highp sampler2D u_smoke;
uniform highp sampler2D u_surface;
uniform highp sampler2D u_winter;
uniform highp sampler2D u_ice;
uniform highp sampler2D u_real;
uniform highp sampler2D u_fault;
uniform highp sampler2D u_alps;
uniform highp sampler2D u_shards;
uniform highp sampler2D u_basalt;
vec4 fragmentMain(Quad q,Shot shotState,highp sampler2D smoke,highp sampler2D surface,highp sampler2D winter,highp sampler2D ice,highp sampler2D real,highp sampler2D fault,highp sampler2D alps,highp sampler2D shards,highp sampler2D basalt){
Shot s=shotState;

    float t=s.time;
    vec2 f=(q.uv-.5)*vec2(s.width/s.height,1.);
    Lens c=camera(s);
    vec3 ray=normalize(-c.z+(c.x*f.x-c.y*f.y)*(s.span/c.distance)*(s.height/s.width));
    float seconds=s.frame/60.;
    float wide=S(21.,112.,s.span);
    
    
    float az=atan(ray.x,-ray.z);
    float corner=PI*.5;
    float sector=floor(az/corner+.5);
    float u=az-sector*corner;
    if(seconds<22.){sector=0.;u=az;}
    float blend=seconds<22.?0.:S(.497,.768,abs(u))*.5;
    vec3 skyColor=vec3(0);
    vec4 veil=vec4(0);
    for(int face=0;face<2;face++){
        if(face==1&&blend<=0.)break;
        float shift=face==1?sign(u):0.;
        float a=u-shift*corner;
        float sid=sector+shift;
        float weather=sin(sid*1.570796)+.532*(1.-cos(sid*1.570796));
        vec3 localRay=ray;
        if(abs(sid)>.1){
            float longitude=a+.067*weather;
            localRay.xz=vec2(sin(longitude),-cos(longitude))*length(ray.xz);
            localRay.y*=1.+.081*weather;
        }
        float b=face==1?blend:1.-blend;
        vec4 curtain=turbulence(localRay.xy*1.14+vec2(.008*t+.131*weather,.007*t),t*.23,smoke);
        vec3 skyMap=tempest(vec3(localRay.x,abs(localRay.y),localRay.z),t,curtain,winter);
        if(wide>.0)skyMap=mix(skyMap,stratosphere(localRay,curtain,seconds,winter),wide);
        veil+=b*curtain;
        skyColor+=b*cap(skyMap,localRay,curtain,seconds,s.span,alps);
    }
    vec3 col=skyColor;
    if(ray.y<-.001){
        float hit=-(c.eye.y+1.72)/ray.y;
        vec3 pos=c.eye+ray*hit;
        vec2 p=pos.xz;
        vec4 lake=texture(ice,rot(p,.397)*.055+vec2(.421,.464));
        vec4 flake=texture(ice,rot(p,-.45)*.132+vec2(.41,.815));
        vec4 grain=texture(surface,p*.287);
        vec4 cloud=texture(smoke,p*.0769);
        float matte=pow(saturate(lake.g*1.24),2.2)+.41*pow(flake.r,2.);
        float height=max(.0,s.lift+1.278);
        vec4 stone=texture(basalt,rot(p,.372)*vec2(.063,.089)+vec2(.612,.369));
        vec4 micro=texture(basalt,rot(p,-.575)*.326);
        vec3 rock=bedrock(p,ray,skyColor,stone,micro,cloud,hit,t,height,seconds);
        vec2 localUV=p/24.+.5;
        float pockets=texture(shards,localUV).b;
        rock*=1.-.884*pockets;
        vec2 impactZone=p-vec2(.45,-.04);
        vec4 hairline=texture(fault,.5+(impactZone*vec2(1.,1.28)+.05*(cloud.gb-.38))/18.);
        float wear=(1.-S(1.35,7.81,length(impactZone)))*S(IMPACT,IMPACT+.115,seconds);
        rock*=1.-saturate(.946*hairline.r+.368*hairline.g)*wear;
        rock+=vec3(.091,.16,.261)*saturate(hairline.g-hairline.r)*wear*(.015+.137*micro.z);
        rock+=vec3(.031,.094,.17)*.139*wear*hairline.b*flare(t,EYE,3.83);
        rock+=vec3(.017,.043,.081)*(.433+.472*cloud.b)*S(1.,7.,-p.y)*(1.-S(11.,39.,-p.y));
        if(seconds<5.82){
            float penumbra=textureLod(real,q.uv,float(1.26)).r;
            float scatter=textureLod(real,q.uv,float(3.54)).r;
            rock*=1.-(.683*penumbra+.326*scatter)*(1.-S(4.42,5.816,seconds));
        }
        if(seconds>=IMPACT&&seconds<SEAL_FRAME/60.+.08){
            float rad=length(p*vec2(1.,1.196));
            vec3 shore=bedrock(p,ray,vec3(.04,.058,.094),stone,micro,cloud,hit*-dot(ray,c.z),t,max(.0,s.lift+1.278+depthAt(seconds)),seconds);
            rock=mix(rock,shore,(1.-S(14.07,21.+4.31*cloud.w,rad))*openPit(seconds));
        }
        vec3 slab=rock;
        if(t>=QUAKE-.04){
            vec2 about=(p-vec2(3.287,.0))/BASIN;
            float dist=length(about);
            vec3 before=slab;
            vec2 bend=.004*(grain.rg-.5)+.018*(flake.xy-.27);
            float lod=clamp(log2(1390./s.width*hit*.026/BASIN),0.,1.79);
            vec4 fracture=textureLod(fault,.5+(about+bend)/54.,float(lod));
            float age=t-arrival(dist)-.12*(cloud.g-.451);
            float on=S(-.093,.093,age);
            float current=flare(age,-.012,.783);
            float trail=S(.116,.512,age)*(1.-S(1.291,4.722,age));
            float tip=g((age-.047)*7.717);
            float bubble=.228+.425*cloud.a+1.28*flake.g;
            float taper=1.-S(15.5,26.7,dist);
            float inner=fracture.r;
            float rim=saturate(fracture.g-inner);
            slab*=1.-on*saturate(fracture.a-.76*inner)*.758*taper;
            vec3 shadow=vec3(.003,.019,.036);
            slab=mix(slab,shadow,saturate(on*.979*fracture.r*taper));
            slab+=vec3(.151,.671,1.)*inner*taper*(.049*on+.771*current+.497*tip+.256*trail)*bubble;
            slab+=white*rim*(.091*on+.467*current+.248*trail)*bubble*taper;
            slab+=frost*fracture.b*taper*(.034*on+.406*current+.185*tip+.071*trail);
            slab+=vec3(.164,.472,.914)*g((age+.033)*8.141)*(.12+matte)*taper;
            slab+=white*tip*.372*matte;
            float sink=pow(inner,3.1)*S(.412,1.873,age);
            slab=mix(slab,vec3(.001,.005,.013),.884*sink*taper);
            float atLens=1.-S(9.,67.,hit);
            float fadeLocal=saturate(.38+.776*S(1.,3.9,dist)+.423*tip);
            float field=S(.022,.363,dist);
            slab=mix(before,slab,(1.-.883*atLens*on)*fadeLocal*(.32+.68*field));
            vec2 minor=about*.401*BASIN;
            vec4 detail=textureLod(fault,.5+(minor+.036*(cloud.rg-.5))/54.,float(lod));
            float d0=length(minor);
            float local=.41*(1.-S(13.,24.2,d0))*S(.08,.714,age);
            slab*=1.-.432*detail.r*local;
            slab+=vec3(.076,.26,.419)*detail.b*local*(.139+.76*trail);
            slab+=white*(detail.g-detail.r*.803)*local*(.026+.103*trail);
            slab+=vec3(.279,.635,1.)*flare(t,QUAKE,4.636)*g(dist*.135)*(.45+lake.b*.734);
        }
        col=mix(slab,skyColor,1.-S(.005,.054,abs(ray.y)));
        col=mix(col,vec3(.034,.063,.104)*(.503+.581*veil.b),.49*wide*(1.-S(.018,.156,abs(ray.y))));
    }

    float veilStrength=g((ray.y-.002)*37.);
    col+=vec3(.069,.16,.267)*veilStrength*(.36+.543*veil.r)*wide;
    float mist=g((ray.y-.008-.03*(veil.b-.5))*20.);
    col+=vec3(.035,.084,.137)*mist*(.038+.26*veil.b);
    return vec4(col,1888.);
}
out vec4 result;
void main(){result=fragmentMain(Quad(gl_FragCoord,coord),shot,u_smoke,u_surface,u_winter,u_ice,u_real,u_fault,u_alps,u_shards,u_basalt);}
`,
    scatter: `
out vec3 pass_world;
out vec3 pass_n;
out vec3 pass_source;
out float pass_edge;
out float pass_depth;
flat out vec4 pass_state;
Shard vertexMain(int i, Shot s){
    FloeVertex h=FloeVertex(origin+span*xyz,normalIn,aUVW.x,aUVW.y,aUVW.z);
    Chunk a=debrisAt(int(h.index+.1));
    float sec=s.frame/60.;
    float u=sec-IMPACT-a.centre.w;
    Shard off=Shard(vec4(2,2,2,1),vec3(0),vec3(0),vec3(0),float(0),float(0),vec4(0));
    if(u<0.)return off;
    vec3 c=a.centre.xyz,rel=h.p*3.26,n=h.n;
    bool chip=a.type>1.5;
    vec3 j=hash3(a.seed*387.31),k=hash3(a.seed*107.17);
    vec2 dir=normalize(vec2((j.x-.5)*2.62+.37*c.x,c.z*.926+k.y-.5));
    float speed=13.53+52.48*square(k.z);
    float lift=(chip?8.32:7.21)+(chip?62.87:41.36)*square(j.y);
    float drag=1.079;
    float gravity=46.26;
    float flying=lift/gravity;
    float down=max(0.,u-flying);
    float second=lift*.249;
    float bounced=max(0.,down-second/gravity);
    float height=max(0.,u*(lift-gravity*u))+max(0.,down*(second-gravity*down));
    c.xz+=dir*speed*(1.-exp(-drag*u))/drag;
    c.y+=height-a.depth*S(.5,1.,saturate(bounced*3.24));
    if(bounced>.34)return off;
    vec3 angles=(vec3(j.x-.47,j.y-.5,k.y-.47))*39.6*(min(u,flying)+min(down,.4)*.384);
    rel.yz=rot(rel.yz,angles.x);n.yz=rot(n.yz,angles.x);
    rel.xz=rot(rel.xz,angles.y);n.xz=rot(n.xz,angles.y);
    rel.xy=rot(rel.xy,angles.z);n.xy=rot(n.xy,angles.z);
    vec3 p=c+rel;
    Lens lens=camera(s);
    vec3 pos=p;
    if(s.mirror>.5){
        pos.xz+=vec2(.464,.28)*(p.y+1.72);
        pos.y=-1.715;
    }
    vec4 proj=project(pos,lens,s);
    return Shard(proj,p,n,a.centre.xyz+vec3(h.p),h.rim,proj.w,vec4(a.seed,h.face,u,chip?1.:0.));
}
void main(){
    Shard v=vertexMain(gl_VertexID,shot);
    vec4 clip=v.clip;
    gl_Position=vec4(clip.x,-clip.y,2.*clip.z-clip.w,clip.w);
    pass_world=v.world;
    pass_n=v.n;
    pass_source=v.source;
    pass_edge=v.edge;
    pass_depth=v.depth;
    pass_state=v.state;
}
`,
    gravel: `
in vec3 pass_world;
in vec3 pass_n;
in vec3 pass_source;
in float pass_edge;
in float pass_depth;
flat in vec4 pass_state;

vec4 fragmentMain(Shard h,Shot shotState){
Shot s=shotState;

    if(h.world.y< -1.718)discard;
    float high=h.world.y+1.72;
    if(s.mirror>.5)return vec4(vec3(.82*exp(-high*.752)),1.);
    vec3 n=normalize(h.n+vec3(.0001,.0001,.00001));
    vec3 view=normalize(camera(s).eye-h.world);
    if(dot(view,n)<0.)n=-n;
    float sun=saturate(dot(n,normalize(vec3(-.681,.682,-.45))));
    vec3 col=vec3(.009,.013,.018)*(.284+.55*h.state.x)+vec3(.093,.099,.11)*square(sun);
    return vec4(col,h.depth);
}
out vec4 result;
void main(){result=fragmentMain(Shard(gl_FragCoord,pass_world,pass_n,pass_source,pass_edge,pass_depth,pass_state),shot);}
`,
    excavate: `
out vec3 pass_p;
out vec3 pass_n;
out vec4 pass_state;
out float pass_depth;
Bowl vertexMain(int i, Shot s){
    Cavity h=Cavity(origin+span*xyz,normalIn,aUVW.x,aUVW.y,aUVW.z,aProps.x);
    float sec=s.frame/60.;
    vec3 p=h.p;
    p.y=-1.72+openPit(sec)*(-h.base*depthAt(sec)+(h.p.y+h.base*PIT_DEPTH)*rimStart(sec));
    Lens c=camera(s);
    vec4 proj=project(p,c,s);
    return Bowl(proj,p,h.n,vec4(h.base,h.wall,h.ridge,h.seed),proj.w);
}
void main(){
    Bowl v=vertexMain(gl_VertexID,shot);
    vec4 clip=v.coord;
    gl_Position=vec4(clip.x,-clip.y,2.*clip.z-clip.w,clip.w);
    pass_p=v.p;
    pass_n=v.n;
    pass_state=v.state;
    pass_depth=v.depth;
}
`,
    escarpment: `
in vec3 pass_p;
in vec3 pass_n;
in vec4 pass_state;
in float pass_depth;
uniform highp sampler2D u_fog;
uniform highp sampler2D u_grain;
uniform highp sampler2D u_real;
uniform highp sampler2D u_fault;
uniform highp sampler2D u_basalt;
vec4 fragmentMain(Bowl h,Shot shotState,highp sampler2D fog,highp sampler2D grain,highp sampler2D real,highp sampler2D fault,highp sampler2D basalt){
Shot s=shotState;

    vec3 p=h.p;
    float sec=s.frame/60.;
    float t=s.time;
    vec2 xz=p.xz;
    vec3 eye=camera(s).eye;
    if(obscured(eye,p))discard;
    vec3 ray=normalize(p-eye);
    vec2 pos=xz+vec2(.37,-.851)*p.y;
    vec4 large=texture(fog,xz*.0769);
    vec4 stone=texture(basalt,rot(xz,.372)*vec2(.063,.089)+vec2(.612,.369));
    vec4 micro=texture(basalt,rot(xz,-.575)*.326);
    vec4 seam=texture(fault,.5+(xz*vec2(1.,1.19)+.071*(large.gb-.45))/24.);
    float r=length(xz*vec2(1.,1.196));
    if(r>14.11)discard;
    float height=max(.0,s.lift+1.278+depthAt(sec));
    vec3 col=bedrock(xz,ray,vec3(.04,.058,.094),stone,micro,large,h.depth,t,height,sec);
    vec3 N=normalize(h.n+vec3(.0001));
    if(dot(N,ray)>0.)N=-N;
    vec4 d=texture(basalt,pos*.341);
    vec4 grain0=texture(grain,pos*.751);
    N=normalize(N+vec3(d.r-.5,grain0.g-.5,d.g-.5)*.683);
    float sun=saturate(dot(N,normalize(vec3(-.715,.716,-.385))));
    float glint=pow(saturate(dot(reflect(ray,N),normalize(vec3(-.36,.564,-.73)))),13.);
    float strata=.31+.69*S(-.211,.55,sin(9.63*p.y+2.91*large.r+2.07*h.state.w));
    float ambient=.081+.914*S(-6.324,-.621,p.y);
    vec3 rock=vec3(.014,.022,.036)*(.178+sun*1.414)*(.44+1.64*d.z);
    rock+=vec3(.073,.119,.17)*(.24+strata*.76)*(.241+.726*large.r)*(.079+sun*sun+glint*.74);
    rock+=vec3(.056,.117,.19)*pow(1.-saturate(dot(-ray,N)),2.71)*(.32+.743*d.a);
    rock*=(.29+.73*ambient)*(.47+.997*d.a)*(.712+.478*grain0.g);
    float pulse=flare(t,EYE,4.61);
    float awaken=S(EYE,EYE+.18,t)*(1.-S(1.12,2.62,t));
    rock+=frost*(.137*pulse+.031*awaken)*(.184+glint+square(sun))*(1.16-.825*ambient);
    col=mix(col,rock,saturate(1.31*h.state.y));
    col*=(1.-.529*h.state.x*S(2.65,4.811,r))*(1.-.897*seam.r);
    col+=vec3(.051,.127,.219)*max(.0,seam.g-seam.r)*(.055+.351*micro.z);
    col+=frost*seam.b*(pulse*.181+.061*awaken);
    if(sec<7.92){
        vec2 uv=h.coord.xy/vec2(s.width,s.height);
        float umbra=textureLod(real,uv,float(1.23)).r;
        float diffuse=textureLod(real,uv,float(3.246)).r;
        col*=1.-saturate(.74*umbra+.35*diffuse)*h.state.x*(1.-S(5.617,7.342,sec));
    }

    vec3 shore=bedrock(xz,ray,vec3(.04,.058,.094),stone,micro,large,h.depth,t,height,sec);
    col=mix(col,shore,S(11.48,14.,r));
    col+=vec3(.201,.548,.915)*flare(t,QUAKE,4.23)*(.38+1.05*large.b);
    return vec4(col,h.depth);
}
out vec4 result;
void main(){result=fragmentMain(Bowl(gl_FragCoord,pass_p,pass_n,pass_state,pass_depth),shot,u_fog,u_grain,u_real,u_fault,u_basalt);}
`,
    ledges: `
out vec3 pass_p;
out vec3 pass_n;
out vec3 pass_data;
out float pass_depth;
Shale vertexMain(int i, Shot s){
    Rock h=Rock(origin+span*xyz,normalIn,aUVW.x,aUVW.y,aUVW.z,aProps.x);
    vec3 p=h.p;
    float dist=length(p.xz-vec2(3.287,0.))/BASIN;
    float shock=flare(s.time,arrival(dist),3.361);
    float z=length(p.xz);
    float scale=mix(.76,.39,S(4.41,13.,z));
    float sec=s.frame/60.;
    float displacement=(h.dy+h.base*PIT_DEPTH)*rimStart(sec)-h.base*depthAt(sec);
    float high=scale*p.y+shock*h.height*.48;
    p.y=-1.72+displacement*openPit(sec)+high;
    Lens c=camera(s);
    vec4 clip=project(p,c,s);
    return Shale(clip,p,h.n,vec3(h.seed,h.height,high),clip.w);
}
void main(){
    Shale v=vertexMain(gl_VertexID,shot);
    vec4 clip=v.clip;
    gl_Position=vec4(clip.x,-clip.y,2.*clip.z-clip.w,clip.w);
    pass_p=v.p;
    pass_n=v.n;
    pass_data=v.data;
    pass_depth=v.depth;
}
`,
    shale: `
in vec3 pass_p;
in vec3 pass_n;
in vec3 pass_data;
in float pass_depth;
uniform highp sampler2D u_fog;
uniform highp sampler2D u_grain;
uniform highp sampler2D u_basalt;
vec4 fragmentMain(Shale h,Shot shotState,highp sampler2D fog,highp sampler2D grain,highp sampler2D basalt){
Shot s=shotState;

    if(h.data.z<.0003)discard;
    vec3 eye=camera(s).eye;
    if(obscured(eye,h.p))discard;
    vec3 v=normalize(eye-h.p);
    vec3 n=normalize(h.n+vec3(.0001));
    if(dot(v,n)<0.)n=-n;
    vec2 uv=h.p.xz+vec2(.391,.781)*h.p.y;
    vec4 a=texture(basalt,uv*.18+.36);
    vec4 b=texture(grain,uv*.63);
    vec3 N=normalize(n+vec3(a.xy-.5,b.x-.5)*.71);
    float sun=saturate(dot(N,normalize(vec3(-.474,.582,-.679))));
    float shade=saturate(h.data.z/max(h.data.y,.001));
    vec3 R=reflect(-v,N);
    float gleam=pow(saturate(dot(R,normalize(vec3(-.38,.384,-.81)))),10.71);
    vec3 col=vec3(.014,.021,.033)*(.68+.735*h.data.x)*(.32+a.z+.31*b.a)*(.22+sun);
    col+=vec3(.128,.233,.324)*(.26+.618*a.w)*gleam;
    float radius=length(h.p.xz-vec2(3.287,0.))/BASIN;
    float impulse=flare(s.time,arrival(radius),3.13);
    float kick=flare(s.time,EYE,3.64);
    col+=frost*(impulse*.391+.073*kick)*(.196+sun+.96*gleam);
    col*=.47+.46*shade;
    float r=length(h.p.xz);
    float haze=S(3.716,14.2,r);
    float behind=S(.67,3.41,-h.p.z);
    col+=vec3(.017,.036,.059)*haze*(.231+.427*a.a);
    col+=vec3(.012,.031,.053)*behind*(.454+.533*a.g)*(1.-S(11.,39.,-h.p.z));
    col*=.764+.194*a.b;
    vec4 large=texture(fog,uv*.12);
    col=mix(col,vec3(.016,.033,.059)*(.741+.423*large.g),.82*S(11.,106.,length(eye-h.p)));
    return vec4(col,h.depth);
}
out vec4 result;
void main(){result=fragmentMain(Shale(gl_FragCoord,pass_p,pass_n,pass_data,pass_depth),shot,u_fog,u_grain,u_basalt);}
`,
    calve: `
out vec3 pass_orig;
out vec3 pass_n;
out vec3 pass_w;
flat out vec3 pass_data;
flat out vec2 pass_params;
out float pass_depth;
Glacier vertexMain(int i, Shot s){
    GlacierVertex a=GlacierVertex(origin+span*xyz,normalIn,aUVW,aProps.x,aProps.y,aProps.z);
    vec3 center=a.anchor;
    vec3 p=a.p;
    vec3 n=a.n;
    vec3 rel=p-center;
    vec3 rand=hash3(a.seed*773.12);
    vec3 b=hash3(a.seed*4717.67);
    float k=a.seed;
    float t=s.time;
    int m=int(a.mat+.01);
    if((m==7||m==3)&&length(center.xz-vec2(3.287,0.))<6.)return Glacier(vec4(2,2,2,1),vec3(0),vec3(0),vec3(0),vec3(0),vec2(0),float(0));
    float sec=s.frame/60.;
    if(m>=11&&sec<22.)return Glacier(vec4(2,2,2,1),vec3(0),vec3(0),vec3(0),vec3(0),vec2(0),float(0));
    if(m>=8){
        vec3 v=toWorld(p);
        float d=length(p.xz-vec2(3.287,0.));
        float jerk=kicked(sec-IMPACT-.247-.008*d,17.79,2.13)+1.18*kicked(t-arrival(d)+.133,16.31,1.97);
        v.xy+=vec2(sign(v.x)*1.415,1.917)*jerk;
        if(s.mirror>.5)v.y=-3.44-v.y;
        Lens lens=camera(s);
        vec4 q=project(v,lens,s);
        return Glacier(q,p,n,toWorld(p),vec3(k,a.mat,a.size),vec2(-30.,0.),q.w);
    }
    bool back=m==2||m==6;
    vec2 delta=center.xz-vec2(3.287,0.);
    float r=length(delta);
    vec2 dir=delta/max(.01,r);
    float age=t-arrival(r)-.247*(float(k)-.431);
    float first=sec-IMPACT-.142-.0112*r-.112*float(k);
    if(m==5&&sec<5.)age=first;
    float d=max(.0,age);
    float signX=sign(center.x-3.287);
    vec3 angles=vec3(0.);
    if(m==7){
        if(age<0.)return Glacier(vec4(2,2,2,1),vec3(0),vec3(0),vec3(0),vec3(0),vec2(0),float(0));
        float progress=S(.0,.411,d)*(.29+.71*exp(-.734*d));
        center.y+=(progress*(.96+.479*b.x)-.625)*a.size;
        angles=vec3(.34*progress,.048*progress,.67*progress)*signX;
    }else if(m==3||m==5){
        if(m==3)age=t-arrival(r)-.098*float(k);
        if(age<0.||age>(m==3?1.97:3.18))return Glacier(vec4(2,2,2,1),vec3(0),vec3(0),vec3(0),vec3(0),vec2(0),float(0));
        d=max(age,0.);
        bool floor=m==3;
        float gravity=floor?5.619:4.276;
        float speed=(floor?1.76:2.74)+(floor?4.914:3.716)*rand.x;
        float up=floor?.62+3.31*rand.z:2.48+4.133*rand.z;
        float drag=(1.-exp(-1.09*d))*.918;
        center.xz+=(floor?dir:vec2(-signX*.29,.965))*speed*drag;
        center.y+=up*d-gravity*d*d;
        if(floor)center.y-=a.size*.519;
        if(center.y< -1.72-a.size*2.2)return Glacier(vec4(2,2,2,1),vec3(0),vec3(0),vec3(0),vec3(0),vec2(0),float(0));
        angles=(rand-.501)*d*(floor?10.928:6.84);
    }else{
        float topple=S(.038,1.917+.809*b.x,d);
        float stress=S(.00,.387,d)*(1.-S(.387,2.127,d));
        float mass=(back?.26:m==4?.316:1.)*clamp((center.y+2.793)*.211,.24,1.441);
        float shift=mass*(.153+.85*b.z)*topple;
        float drop=mass*(.319+1.3*float(k)+1.871*pow(rand.x,4.))*topple;
        float thrust=(1.917+2.526*pow(b.x,2.))*shift;
        center.x+=(-.24*signX+.83*(b.y-.5))*shift;
        center.y+=.16*mass*stress-drop;
        center.z+=thrust;
        angles=vec3(.272+.071*b.x,.19*(b.y-.47),.271*(rand.z-.43))*shift;
        rel*=1.-.053*mass*stress-.018*topple;
        float tremor=kicked(first,17.42+6.23*float(k),2.423)+1.367*kicked(age,15.97+3.224*b.x,2.21);
        float shock=max(first,0.);
        float pressure=(1.-exp(-8.06*shock))*exp(-2.63*shock);
        center.xz+=dir*(.306*tremor+.921*pressure);
        center.y+=(.487+.507*mass)*tremor+.826*pressure;
        angles.z+=signX*(.063+rand.y*.056)*tremor;
        angles.x+=.097*tremor;
    }
    rel.yz=rot(rel.yz,angles.x);n.yz=rot(n.yz,angles.x);
    rel.xz=rot(rel.xz,angles.y);n.xz=rot(n.xz,angles.y);
    rel.xy=rot(rel.xy,angles.z);n.xy=rot(n.xy,angles.z);
    vec3 w=toWorld(center+rel);
    if(m==7||m==3){
        float ocean=.262+.738*S(1.5,14.,r);
        w=toWorld(center)+rel*vec3(BASIN,SCARP,BASIN)*ocean;
        if(m==7)w.y=-1.72+(w.y+1.72)*ocean;
    }
    vec3 screenPoint=w;
    if(s.mirror>.5)screenPoint.y=-3.44-w.y;
    Lens c=camera(s);
    vec4 q=project(screenPoint,c,s);
    return Glacier(q,p,n,w,vec3(k,a.mat,a.size),vec2(age,r),q.w);
}
void main(){
    Glacier v=vertexMain(gl_VertexID,shot);
    vec4 clip=v.position;
    gl_Position=vec4(clip.x,-clip.y,2.*clip.z-clip.w,clip.w);
    pass_orig=v.orig;
    pass_n=v.n;
    pass_w=v.w;
    pass_data=v.data;
    pass_params=v.params;
    pass_depth=v.depth;
}
`,
    glacial: `
in vec3 pass_orig;
in vec3 pass_n;
in vec3 pass_w;
flat in vec3 pass_data;
flat in vec2 pass_params;
in float pass_depth;
uniform highp sampler2D u_fog;
uniform highp sampler2D u_rock;
uniform highp sampler2D u_alpine;
uniform highp sampler2D u_iceTex;
uniform highp sampler2D u_alps;
vec4 fragmentMain(Glacier h,Shot shotState,highp sampler2D fog,highp sampler2D rock,highp sampler2D alpine,highp sampler2D iceTex,highp sampler2D alps){
Shot s=shotState;

    if(h.w.y< -1.721)discard;
    vec3 p=h.orig;
    float age=h.params.x;
    int m=int(h.data.y+.1);
    bool back=m==2||m==6;
    bool side=m==1||m==6;
    bool junk=m==5||m==3;
    float seed=h.data.x;
    float t=s.time;
    vec3 n=normalize(h.n+vec3(.00004,.000014,.000023));
    vec3 V=normalize(camera(s).eye-h.w);
    if(dot(n,V)<0.)n=-n;
    vec2 st=vec2(p.x+.117*p.z,p.y+.15*p.z);
    if(m>=8)st=vec2(p.x*.74+.407*p.y,p.y+.767*p.z);
    vec4 pat=texture(fog,st*vec2(.216,.144));
    vec4 stone=texture(rock,st*.131+.067*pat.wx);
    vec4 grit=texture(iceTex,st*.081+vec2(.133,.891)+.036*pat.rg);
    vec4 frostGrain=texture(iceTex,st*vec2(.308,.233)+.14*grit.gr);
    vec4 stria=texture(fog,vec2(st.x*.764+.029*st.y,st.y*.075)+.053*pat.rb);
    float u=abs(p.x-3.287);
    vec2 rimeUV=vec2(.228-.01011*u,.686-.0366*p.y-.0049*u);
    rimeUV+=vec2(.006*p.z+.012*(pat.x-.5),.0029*p.z+.015*(pat.b-.5));
    vec3 geode=texture(alps,p.x<0.?rimeUV:vec2(1.-rimeUV.x*.62,rimeUV.y)).rgb;
    float marble=dot(geode,vec3(.216,.586,.198));
    float grain=.418+1.784*pow(marble,1.471);
    if(m>=8){
        vec3 sun=normalize(vec3(.687,.453,.441));
        float frost=pow(grit.g,1.46)*.464+.224*pat.x+.143*stria.b;
        float altitude=p.y+1.72;
        vec3 normal=normalize(float(n)+.297*(stone.rgb-.531)+.149*(pat.bag-.5));
        float top=S(.282,1.158,normal.y+.291*frost+.316*pat.x);
        float snow=S(.333,.737,.348*pat.r+.472*frost+.343*stone.g+altitude*.004);
        float light=.264+.726*saturate(dot(sun,normal))+.014*snow;
        vec4 alpineGrain=texture(alpine,vec2(.136+.587*sin(p.x*.039),.573-.031*p.y)+.052*(stone.gb-.5)+.028*pat.zw);
        vec4 knurl=texture(iceTex,st*.174+.137*pat.ra);
        float draw=pow(alpineGrain.g,1.76)*1.193+.251*knurl.g+.226*pow(frostGrain.g,2.);
        vec3 mountain=mix(vec3(.0031,.0063,.0094),vec3(.041,.081,.134),pow(frost,1.222));
        mountain+=vec3(.112,.212,.376)*(.426*.707*top+.781*snow*top+.047*pat.x);
        mountain*=light*(.32+.597*pat.z)*(.637+draw);
        mountain+=vec3(.061,.133,.221)*light*draw*(.329+.678*stone.r);
        float mist=exp(-.081*max(0.,altitude))*(.804+.297*pat.z);
        float opacity=(m==9?.322:m==10?.013:.138);
        vec3 haze=vec3(.028,.065,.111)*(.61+.624*pat.x);
        float wide=S(139.,708.,s.span);
        vec3 skyFog=mix(vec3(.021,.039,.067),haze,wide);
        float airDepth=saturate(opacity+(.572+.12*wide)*mist+(m==10?-.31:0.));
        vec3 v_out=mix(mountain*grain,skyFog,airDepth*.83)+geode*geode*.056*top;
        if(m>=11){
            
            
            float theta=atan(p.x-3.287,p.z);
            float dist=length(p.xz-vec2(3.287,0.));
            float slope=m==12?.025:m==11?.074:.146;
            vec2 sheet=vec2(theta*dist+.18*altitude,altitude+.108*dist);
            vec4 rime=texture(fog,sheet*vec2(.108,.256)+pat.xy*.018);
            vec4 ridge=texture(iceTex,sheet*.073+rime.rg*.052);
            vec2 hill=vec2(.126+.109*sin(theta*(m==12?8.92:6.34)+.74*float(m))+.0015*dist,
                                .757-slope*altitude);
            hill+=.017*(rime.gr-.5)+.017*(ridge.bg-.43);
            hill.y=clamp(hill.y,.29,.766);
            hill.x=m==11?1.-hill.x:hill.x;
            vec3 profile=textureLod(alps,hill,float(0.64)).rgb;
            float edge=S(.19,.74,profile.g);
            float relief=.517+.539*light+.374*ridge.r+.391*rime.r;
            vec3 cap=pow(profile,vec3(2.16))*(m==12?.174:m==11?.179:.13);
            cap+=vec3(.009,.022,.043)+vec3(.031,.065,.095)*edge*top;
            float air=m==12?.51:m==11?.223:.151;
            v_out=mix(v_out,cap*relief,m==13?.659:.729);
            vec3 vapour=vec3(.023,.052,.094)*(.745+.416*pat.y+.167*rime.x);
            v_out=mix(v_out,vapour,air);
            v_out+=vec3(.012,.031,.058)*(.15+.49*mist);
        }
        v_out+=haze*wide*(.056+.143*mist);
        v_out+=vec3(.04,.115,.219)*flare(t,QUAKE,5.6);
        if(s.mirror>.5)v_out*=.774;
        return vec4(v_out,h.depth);
    }
    float blue=pat.x*.483+stria.z*.27+stone.b*.341;
    vec3 N=normalize(n+vec3((stone.g-.5)*.617+(stria.b-.5)*.432,(stone.r-.5)*.576-.047,.053));
    float cap=S(.228,.561,N.y+.461*pat.x+.227*grit.g-.062);
    float snow=S(.28,.718,.472*grit.g+.251*stone.b+.572*pat.z+.333*pow(frostGrain.g,2.));
    float lit=.163+.735*saturate(dot(N,normalize(vec3(-.601,.571,.464))))+.101*stria.x;
    float rim=pow(1.-saturate(dot(N,V)),3.);
    vec3 body=mix(vec3(.0013,.0061,.0124),vec3(.048,.154,.224),pow(saturate(blue-.01),2.14));
    vec3 snowcap=vec3(.183,.288,.414)*(.26+.42*pat.g+.57*stone.g);
    float drift=cap*(.46+.46*snow)+.27*pow(grit.g,3.54);
    body=mix(body,snowcap,saturate(drift));
    body+=vec3(.064,.144,.194)*(.39*rim+.461*pow(grit.b,3.)+.16*frostGrain.b);
    
    vec2 ribbon=st+vec2(.173*stria.x+.135*pat.y,.357*pat.b+.15*grit.r);
    float af=abs(p.x-3.287);
    vec2 snowUV=vec2((af-8.)*.0164,.763-.0264*(p.y+1.72))+.035*vec2(pat.y-.5,stria.y-.45);
    float bed=texture(alpine,snowUV).g;
    vec2 veinUv=ribbon*vec2(.191,.071);
    float fissures=texture(iceTex,veinUv+.316).b;
    vec2 foldUV=vec2(.102*ribbon.x,.175*ribbon.y+.017*stria.z);
    vec4 lichen=texture(iceTex,foldUV).rgba;
    vec4 sm=texture(fog,vec2(st.x+.17*st.y,st.y*.61)*.718+.236*pat.br);
    float hollows=.38*sm.x+.26*sm.b+.36*pat.z;
    float sheet=S(.242,.721,.451*stria.x+.134*grit.r+.571*hollows);
    float scarp=(1.-S(.296,.706,bed))*.631+.369*sheet;
    float sediment=pow(saturate(1.-abs(.463-(.3*stria.r+.38*sm.b+.32*pat.r))*13.),2.6);
    float amount=.174+1.22*pow(bed,2.08)+.272*pow(grit.b,1.671)+.23*sm.r;
    vec3 undertone=mix(vec3(.002,.006,.015),vec3(.026,.099,.181),pow(saturate(blue-.034),1.921));
    vec3 col=undertone*(.357+.647*scarp+.364*hollows);
    col+=vec3(.081,.123,.171)*(.413+.851*cap)*pow(lichen.r,1.47)*(.549+.771*pat.y);
    col+=vec3(.098,.205,.299)*(.137*sediment*sheet+.272*fissures*fissures+.024*rim);
    col+=vec3(.077,.122,.191)*pow(bed,2.933)*(.386+.736*sm.b);
    col*=(.533+.488*lit+.31*cap)*amount*(.729+.422*seed);
    col+=.087*body*lit;
    col=col*grain+geode*geode*(.033+.146*lit)*(.17+.85*cap);
    col+=vec3(.013,.063,.091)*g((pat.z+.615*marble-.54)*14.6)*pow(marble,1.142);
    if(back)col*=.818;
    if(side)col*=vec3(.413,.625,.756);
    float hit=flare(age,.0,2.363)*(back?.225:1.);
    float through=flare(age,-.147,3.895);
    vec3 edgeLab=vec3(.164,.698,1.);
    float micro=pow(grit.b,2.68)+.31*pow(frostGrain.b,2.92);
    col+=edgeLab*(micro*.719+.039+.224*rim+float(side)*.176)*hit;
    col+=vec3(.065,.193,.327)*cap*through;
    if(m<3||m==6){
        
        float d=abs(p.x-3.287);
        float y=p.y+1.72;
        float track=1.275*d+.529*sin(.716*y+.712*d)+.229*sin(3.73*y+.86*d)+.083*sin(y*9.84+d)+.035*pat.x;
        float vein=abs(sin(track))*(1.04+.237*sm.g);
        float major=g(vein/(.022+.043*stria.b));
        float split=g(sin(track-.782*sin(.949*y+d+.041)-.491)*43.)*.416;
        float u=age-.062*y+.034*sm.b;
        float front=flare(u,-.043,1.686);
        float litCrack=(major+split)*(.631+.81*lichen.g);
        col+=edgeLab*litCrack*front*(back?.222:.878);
        col+=white*(.279*major+.12*split)*g(u*6.86)*(back?.313:1.);
        col*=1.-.676*major*S(.186,1.231,u);
    }
    float fogWeight=back?.435:.159;
    vec3 haze=vec3(.017,.038,.064)*(.594+.59*pat.y);
    col=mix(col,haze,fogWeight);
    col+=haze*(.326+.358*stria.b)*exp(-.61*max(.0,p.y+1.72));
    if(m==7)col=col*.781+frost*(.041*lit+.141*hit+.118*rim)*(.274+.776*pat.b);
    if(junk){
        float glint=pow(saturate(dot(reflect(-V,n),normalize(vec3(.53,.73,.391)))),13.);
        col=body*(.202+.707*lit)+white*glint*.417+frost*(.029+.247*rim+.091*hit);
        col*=.64+.742*seed;
    }
    float lightPulse=flare(t,QUAKE,4.68);
    float floorFog=exp(-.57*max(0.,h.w.y+1.733));
    col+=haze*(.227+.66*pat.r)*floorFog;
    col+=frost*(.029+.239*lit)*lightPulse;
    float fall=S(.312,.868,age)*(1.-S(1.38,3.415,age));
    col+=.127*fall*vec3(.167,.38,.57)*(.232+.821*sm.y)*(.312+floorFog);
    col+=heat*flare(t,8.293,3.842)*.029;
    float wide=S(81.,682.,s.span);
    if(wide>0.)col=mix(col,vec3(.024,.063,.106),wide*(.209+.176*pat.r));
    float shoulder=exp(-.22*max(.0,h.w.y+1.721));
    vec4 smoke=texture(fog,p.xz*.04+vec2(.032,.014)*s.time);
    col+=vec3(.042,.107,.173)*shoulder*smoke.r*(.61+.319*smoke.g);
    float sec=s.frame/60.;
    float compression=flare(sec,IMPACT+.142+.0112*h.params.y+.112*seed,3.148);
    col+=vec3(.254,.447,.683)*compression*(.046+.312*lit+.227*rim);
    
    
    float bank=S(22.,23.2,sec)*S(.18,.86,abs(V.x))*S(6.4,11.4,h.params.y);
    col=mix(col,vec3(.022,.048,.085)*(.83+.35*sm.r),.519*bank);
    if(s.mirror>.5)col*=.475;
    return vec4(col,h.depth);
}
out vec4 result;
void main(){result=fragmentMain(Glacier(gl_FragCoord,pass_orig,pass_n,pass_w,pass_data,pass_params,pass_depth),shot,u_fog,u_rock,u_alpine,u_iceTex,u_alps);}
`,
    object: `
out vec3 pass_v;
out vec3 pass_p;
out vec3 pass_n;
out vec2 pass_uv;
flat out float pass_mat;
flat out float pass_ao;
out float pass_depth;
flat out vec4 pass_info;
flat out float pass_group;
Surface vertexMain(int id, Shot s){
    Vertex a=Vertex(origin+span*xyz,normalIn,aUVW.xy,aUVW.z,aProps.x,aProps.y,aProps.z);
    vec3 v=a.p,n=a.n;
    float t=s.time;
    int m=int(a.mat+.05);
    vec4 info=vec4(0);
    if(m>=20&&m<=31){
        int count=int(s.nParts);
        float at=clamp(t*120.,0.,1919.99987);
        int k=int(at)*count+int(a.group);
        float u=fract(at);
        Piece b=rig(k),c=rig(k+count);
        info=mix(b.info,c.info,u);
        if(t<1.711||info.w<.001||(m<26&&info.x>1.32))
            return Surface(vec4(2,2,2,1),vec3(0),vec3(0),vec3(0,0,1),vec2(0),float(0),float(0),float(0),vec4(0),float(0));
        vec4 X=mix(b.X,c.X,u),Y=mix(b.Y,c.Y,u),Z=mix(b.Z,c.Z,u);
        vec4 p=vec4(v,1.);
        v=vec3(dot(X,p),dot(Y,p),dot(Z,p));
        n=vec3(dot(X.xyz,n),dot(Y.xyz,n),dot(Z.xyz,n));
        if(m<26){
            
            float k=S(.19,.628,info.x);
            v.z*=1.-.621*float(k);
        }
    }
    v=show(v,s);n=show(n,s,true);
    Lens c=camera(s);
    vec3 world=v;
    if(s.mirror>.5){
        world.xz+=vec2(.276,.433)*(v.y+1.72+depthAt(s.frame/60.));
        world.y=-1.712-depthAt(s.frame/60.);
    }
    vec4 h=project(world,c,s);
    return Surface(h,v,a.p,n,a.uv,a.mat,a.ao,h.w,info,a.group);
}
void main(){
    Surface v=vertexMain(gl_VertexID,shot);
    vec4 clip=v.position;
    gl_Position=vec4(clip.x,-clip.y,2.*clip.z-clip.w,clip.w);
    pass_v=v.v;
    pass_p=v.p;
    pass_n=v.n;
    pass_uv=v.uv;
    pass_mat=v.mat;
    pass_ao=v.ao;
    pass_depth=v.depth;
    pass_info=v.info;
    pass_group=v.group;
}
`,
    metallic: `
in vec3 pass_v;
in vec3 pass_p;
in vec3 pass_n;
in vec2 pass_uv;
flat in float pass_mat;
flat in float pass_ao;
in float pass_depth;
flat in vec4 pass_info;
flat in float pass_group;
uniform highp sampler2D u_cloud;
uniform highp sampler2D u_tex;
uniform highp sampler2D u_iceTex;
vec4 fragmentMain(Surface a,Shot shotState,highp sampler2D cloud,highp sampler2D tex,highp sampler2D iceTex){
Shot s=shotState;

    vec3 p=a.p,v=a.v;
    float t=s.time;
    if(v.y< -1.722-depthAt(s.frame/60.)*(1.-S(7.46,8.,s.frame/60.)))discard;
    int m=int(a.mat+.1);
    vec2 uv=a.uv;
    vec3 V=normalize(camera(s).eye-v);
    vec3 N=normalize(a.n);
    if(dot(N,V)<0.)N=-N;
    vec2 st=p.xy+vec2(.42,.743)*p.z;
    if(m>=20)st+=.732*p.zx;
    vec4 pat=texture(tex,st.yx*(m>=12?.415:.815));
    vec4 n=texture(cloud,st*vec2(.413,.76));
    vec4 b=texture(cloud,st.yx*vec2(.773,.159)+.136*n.gr);
    vec3 U=normalize(cross(abs(N.y)>.992?vec3(0,0,1):vec3(0,1,0),N));
    vec2 h=(pat.rg-.5);
    float dent=(m>=12?.233:m==3?.054:m==2?.043:.134);
    N=normalize(N+dent*(U*h.y+cross(N,U)*h.x));
    vec3 R=reflect(-V,N);
    float glancing=pow(1.-saturate(dot(N,V)),3.);
    vec3 color=vec3(0);
    vec3 spec=environment(R,v,m==2?.023:m==0?.093:.055,t);
    vec3 diffuse=vec3(.156,.178,.216)*(.087+.411*saturate(dot(N,normalize(vec3(-.32,.94,.43)))));
    float beam=g((p.x-(-.39+10.99*S(11.53,13.31,t)))*2.15);
    float along=g((p.x+5.-(t-13.91)*6.43)*.88);
    vec4 silk=texture(cloud,vec2(.043*p.x,.411*p.y)+.128*b.yw);
    float ribbon=.54*sin(uv.y*24.+p.x*1.95+b.y*3.53+n.w*2.35)+.46*sin(uv.y*39.-p.x*1.92+5.87*silk.z);
    if(m==3||m==8){
        float f=uv.y;
        vec4 crys=texture(cloud,vec2(.174*p.x,f*.964)+.138*silk.yz+.031*n.xw);
        float crack=pow(saturate(1.-abs(crys.x-.431)*10.),4.);
        float grain=smoothstep(.31,.83,silk.z*.38+.23*crys.g+.39*b.x);
        float bands=g(ribbon*13.)+g((ribbon+.218)*41.)*.79;
        vec3 base=mix(vec3(.002,.016,.059),vec3(.093,.336,.811),pow(saturate(f),3.64));
        float bandLight=.492+.509*square(sin(.83*p.x-.67*t+.46*silk.y+1.63*f));
        color=base*(.542+.65*grain+pat.z*.24)*bandLight+spec*vec3(.214,.389,.476)*(.386+.181*pat.b);
        color+=vec3(.08,.21,.38)*g((f-.53-.12*sin(1.04*p.x-.817*t)) * 4.8)*(.094+grain*.271);
        color+=vec3(.127,.38,.678)*(.121+.229*crys.x+.225*grain)*(crack*.581+.158*bands);
        color+=frost*(g((f-.706)*47.)*.042+.069*g((f-.889)*14.)+.182*glancing);
        color+=white*(.004+.106*g((f-.935)*31.));
        if(m==8)color+=vec3(.252,.671,1.)*.69;
        color+=vec3(.36,.786,1.)*(1.04*beam+.33*along)*(.11+.82*f*f);
    }else if(m==4){
        float veins=g((silk.x*.59+.41*n.y-.518)*25.);
        color=vec3(.149,.313,.474)*(.169+.681*silk.w+.197*veins)+.19*spec;
        color+=vec3(.25,.46,.58)*(.479*glancing+.14*g(v.z*9.));
        color*=.51+.49*S(0.,.15,min(abs(p.x+.525)-.17,min(abs(p.x+1.881)-.092,abs(p.x+3.26)-.17)));
    }else if(m==5||m==6){
        float gem=saturate(dot(N,V));
        float spark=g((t-1.746)*8.)+g((t-11.54)*12.);
        float scint=sin(22.*N.x-13.*N.y+4.*V.x)*cos(6.*N.x-17.*N.z);
        color=spec*vec3(.086,.279,.774)+vec3(.001,.009,.052);
        color+=vec3(.006,.065,.294)*pow(saturate(.5+.49*scint),2.);
        color+=white*1.741*g((R.y+.105+.43*R.x)*32.)*S(-.1,.25,R.x);
        color+=frost*(.103*glancing+(.018+.12*beam+.551*spark)*pow(gem,3.)+.133*abs(N.y));
        color+=vec3(.17,.785,1.)*g((N.y+.671)*7.)*.94;
        if(m==6)color=vec3(.064,.577,1.)*(1.366+3.41*spark);
    }else{
        vec3 tint=vec3(.832,.86,.887);
        float gain=m==0?.064:m==1?.675:m==2?.981:m==7?.009:m==9?.271:m==11?.362:.686;
        if(m==11||m==0)tint=vec3(.474,.671,.846);
        color=tint*(spec+diffuse*.65+glancing*.137)*gain*(.473+.715*pat.z);
        color+=frost*exp(-4.779*length(p.xy-vec2(.011,-.02)))*(.038+.167*g((t-1.752)*6.));
        color+=white*(.11*beam+.215*along)*gain*(.044+spec);
        if(p.x>.36 && p.x<10.7 && uv.y>.982 && uv.y<=1.0001&& m==2)color+=white*1.42;
    }
    
    if(m!=6&&m!=3&&m!=8) {
        float striation=.58*pat.b+.41*n.a;
        color*=.614+.412*S(.18,.652,striation);
    }
    color*=a.ao;

    float refY=spine(p.x);
    float f=saturate((refY-p.y)/max(.081,band(p.x)));
    float split=scar(f);
    float d=p.x-split;
    float shock=flare(t,1.742,4.8);
    float graft=t-lockTime(p.x);
    float fused=t-forgeTime(p.x);
    float cold=t-frostTime(p.x);
    float vein=g((abs(p.x)-(t-1.74)*9.184)*2.11)*S(1.731,1.768,t);
    float surfaceIce=texture(iceTex,p.xy*vec2(.316,.413)+p.zx*.063).b;
    vec3 cyan=vec3(.085,.527,1.);
    vec3 azure=vec3(.151,.671,1.);
    vec3 hot=vec3(1.,.181,.013);
    float age=a.info.x;float id=a.info.z;
    vec3 v_out=color;
    if(m<20){
        bool cutting= m==3||m==8||(m==2&&uv.y>.961&&p.x>1.6);
        if(p.x>1.312&&d>0.){
            float delay=(cutting||f>.325)?fused-.447:graft-.251;
            if(delay<0.)discard;
        }
        if(cutting){
            float warmth=S(-.345,-.041,fused+.413*(1.-S(.02,3.154,p.x)))*(1.-S(10.266,11.286,t));
            float brush=.239+.431*n.g+.487*b.g+.423*surfaceIce;
            vec3 forged=furnace((.443+1.37*g((fused-.285)*2.404))*brush)+.118*spec;
            float fold=g((sin(27.*f+p.x*1.86+3.*silk.x+2.31*n.w))*6.);
            forged+=hot*(.038+fold*.47+.97*pow(f,4.))*brush;
            vec3 steelPlate=mix(color*.526,vec3(.047,.092,.126)*(.311+.46*pat.y)+spec*.227,.65);
            v_out=mix(steelPlate,forged,warmth);
            
            float fissure=g((d+.017+.337*abs(sin(14.*f+3.624*pat.b))+.052*b.g)*94.);
            v_out+=cyan*fissure*(1.-S(5.42,6.71,t))*(.1+.27*shock+.17*S(1.8,3.12,t));
            float flash=g(cold*14.838);
            v_out=mix(v_out,color,S(-.105,.047,cold));
            v_out+=azure*(1.262+1.471*pow(f,2.))*flash;
            v_out+=white*g((cold+.022)*37.)*.73;
            v_out+=cyan*(vein*.57+shock*.64)*pow(f,2.);
        }else{
            
            float backLight=S(1.81,3.328,p.x)*S(5.453,5.731,t)*(1.-S(8.27,9.04,t));
            float litLine=g((f-.157)*14.6)*.862+.112;
            v_out+=vec3(.049,.414,1.)*litLine*backLight*(.674+1.021*spec);
            v_out+=white*litLine*backLight*(.161+.419*g((graft-.423)*5.168));
            v_out+=hot*S(3.21,3.77,p.x)*g((fused+.042)*5.221)*(.148+.291*spec);
            v_out+=cyan*(.16+spec*.55)*vein;
            v_out+=hot*spec*.292*g((fused+.11)*1.747);
            v_out+=white*spec*.296*g(cold*8.);
            if(p.x<1.66){
                float dist=length(p.xy-vec2(.032,-.041));
                v_out+=cyan*(.137+.216*spec)*exp(-2.67*dist)*(shock+g((t-11.53)*8.));
                if(m==5||m==6){
                    float pulse=shock+1.71*flare(t,11.531,6.14);
                    v_out*=.181+.819*S(1.29,1.751,t);
                    v_out+=azure*pulse*(m==5?1.197:2.21);
                }
            }
        }
        if(p.x>1.14){
            v_out*=1.-.67*g(d*11.)*(1.-S(5.22,5.47,t));
            v_out+=cyan*g(d*35.944)*(.21+S(1.765,2.641,t))*(1.-S(5.47,5.87,t));
            v_out+=white*g(d*27.)*g((t-5.456)*11.);
        }
        v_out*=.606+.394*S(1.41,1.99,t);
    }else if(m==32){
        if(t>8.26||(f<.31&&t>5.48))discard;
        float cr=pow(saturate(1.-abs(.44-b.g)*7.),4.);
        v_out=vec3(.026,.042,.061)+.081*spec+cyan*(.03+.49*cr)*S(1.72,2.39,t);
        v_out+=azure*(.41+.86*n.y)*(vein+.7*flare(t,5.454,4.61));
    }else{
        int layer=(m-20)/3;
        int kind=(m-20)%3;
        float edge=kind==0?g(uv.x*36.5):kind==1?1.:.026;
        float flash=flare(age,.0,9.35);
        float on=S(-.648,-.03,age);
        float temper=.126+.78*glancing+.268*surfaceIce;
        float mica=pow(saturate(surfaceIce+.179+.174*n.x),2.);
        float keystone=1.-S(.01,.79,a.group);
        float glint=g((R.x+.42*R.y+.18)*24.)*g((R.z-.36)*1.13);
        vec3 pane=spec*(.081+.274*pat.z)+vec3(.007,.019,.034)*(.371+.526*n.x)+white*(.84*glint+.098*mica);
        pane*=.41+.856*float(id);
        if(layer==0){
            vec2 rel=vec2((p.x-a.info.y),p.y-spine(p.x)+.116);
            float path=abs(rel.y-.055*sin(rel.x*11.+.337));
            float mirror=abs(rel.y+.05*sin(rel.x*11.+.337));
            float glyph=(g(path*162.)+.658*g(mirror*195.))*S(.0,.241,uv.x);
            v_out=pane*(kind==2?.419:.825)+.31*spec*edge;
            v_out+=white*edge*(.216+.334*temper);
            v_out+=azure*(.73*glyph+.244*edge+.036*surfaceIce);
            v_out+=cyan*(.015+.16*on+.16*glyph);
            v_out+=white*flash*(.31+1.158*edge)+azure*flash*.57;
            float veinA=g((rel.y-.043*sin(12.8*rel.x)+.031*cos(19.3*rel.x))*185.);
            v_out+=keystone*(white*(.787*veinA+.274*edge+.237*spec)+azure*.66*glyph);
        }else if(layer==1){
            float burn=S(-.464,-.042,age);
            vec3 liquid=furnace((.963+.536*pat.z+.114*edge)*(1.14+.236*b.y))+spec*.166;
            v_out=pane*vec3(.571,.649,.91)+cyan*(.154*edge+.009+.024*surfaceIce);
            v_out=mix(v_out,liquid,burn);
            v_out+=edge*(.11*white+hot*(.691*burn+1.73*flash))+.23*white*flash;
        }else if(layer==2){
            float f0=.008+.274*surfaceIce+.281*glancing;
            vec3 ice=vec3(.002,.009,.018)+spec*vec3(.094,.283,.42)+frost*(f0+.006*pat.x)+.21*white*glint;
            float e= S(10.297,11.53,t);
            float glow=(.03+.293*float(id))*edge;
            v_out=mix(hot*(.566+.48*n.y)+spec*.111,ice,e);
            v_out+=mix(vec3(1.,.52,.088),white,e)*glow;
            v_out+=azure*(.061+.218*edge)*g((age+.193)*7.2)+white*(edge*1.318+.556)*flash;
            v_out*=1.-.42*S(.01,.627,age);
        }else{
            v_out=pane*vec3(.472,.634,.7)+cyan*(edge*.216+.007)+white*edge*.192;
            v_out+=azure*(.005+.14*glancing)*(.28+.538*float(id));
            v_out+=.571*hot*S(7.84,8.65,t)*S(-.771,.0,age);
        }
    }
    
    if(m<20||m==32){
        float wake=S(1.721,1.789,t);
        vec3 dull=mix(v_out*.354,vec3(.609,.817,1.)*dot(v_out,vec3(.212,.685,.103))*.252,.52);
        dull+=.128*spec*glancing+.092*white*pow(glancing,4.)+.06*spec*S(.467,3.068,s.lift);
        if(m==5||m==6)dull=dull*.083+spec*.0281;
        if(m==4)dull*=.538;
        if(m==32)dull*=.666;
        v_out=mix(dull,v_out,wake);
        float wave=g((length(p.xy)-(t-1.737)*9.631)*3.11)*wake;
        v_out+=wave*(.164*white+.71*cyan*(.163+spec+.264*glancing));
        
        float seize=flare(t,EYE,4.602);
        float plant=.63*flare(t,EYE+.253,4.577),draw=.371*g((t+1.38)*1.633);
        float spark=S(EYE-.032,EYE+.054,t)*(1.-S(1.737,1.938,t));
        float current=g((abs(p.x)-(t-EYE)*8.265)*2.064)*S(EYE-.023,EYE+.044,t);
        float wrist=g((p.x+.036)*2.084);
        float charge=S(EYE+.022,EYE+.427,t)*(.699+.301*S(-2.16,-1.17,t));
        float trace=g((p.x+(t-EYE)*8.15)*2.06)*spark;
        float edge=m==32?1.:g(d*13.);
        if(m==5||m==6){
            float facets=.121+.62*pow(saturate(dot(N,V)),4.)*square(sin(7.61*N.y+9.87*N.x-.29*t));
            float intensity=((p.x<-1.8)?.31:1.);
            v_out+=color*spark*.625;
            v_out+=azure*spark*intensity*facets*(.132+(m==6?1.9:2.03*seize+.287*charge)+.41*current);
            v_out+=white*spark*(.06+.22*glancing)*(.103+draw+.74*plant)*intensity;
        }else if(m==4){
            v_out+=spark*(.39*current+.16*trace+.249*charge)*vec3(.152,.422,.746)*(.21+silk.x);
        }else{
            v_out+=spark*cyan*(.317*trace+.416*current+.117*charge)*(.19+spec);
            v_out+=spark*white*(.371*charge+.29*current+.244*seize)*spec;
            v_out+=spark*cyan*(.019+seize+.48*draw)*wrist*(.34+1.031*glancing);
            if(p.x>1.114){
                v_out+=spark*cyan*edge*(.021+1.455*plant+.918*charge+.62*draw);
                if(m==3||m==8||m==32){
                    v_out+=spark*charge*(azure*(.047+.304*pow(f,4.))+.204*spec);
                    v_out+=spark*azure*(plant*.837+draw*.296)*S(.763,3.25,p.x);
                }
            }
        }
        float breath=S(13.92,14.763,t)*(.61+.389*sin(t*2.742-.58*p.x));
        if(m==3||m==8)v_out+=azure*breath*(.039+.219*pow(f,4.));
        if(m==5||m==6)v_out+=azure*breath*(.123+.324*glancing);
    }
    if(t>QUAKE-.05&&t<QUAKE+1.73){
        float lock=flare(t,QUAKE,7.271);
        v_out+=lock*((m==3||m==8)?(.974*white+.58*frost)*(.54+.46*f):frost*(.084+.481*spec+.315*glancing));
        v_out+=white*g((t-QUAKE-.11)*13.041)*.291*spec;
    }
    if(t>QUAKE && s.span>26. && (m==3||m==8||m==6)){
        float glacial=S(26.,53.,s.span);
        v_out+=vec3(.153,.647,1.)*(.149+.381*f*f)*glacial;
    }
    float sec=s.frame/60.;
    
    
    if(t<EYE+.048){
        float face=saturate(dot(N,normalize(vec3(-.471,.719,-.514))));
        float rough=.29+.9*pat.b;
        vec3 raw=vec3(.009,.013,.019)*(.46+1.26*face)*rough;
        vec3 satin=min(vec3(.52),spec)*(.102+.116*glancing);
        vec3 skyRim=vec3(.116,.148,.19)*glancing*(.524+.627*face);
        vec3 still=(raw+satin+skyRim)*(.49+.51*a.ao);
        if(m==4||m==0||m==7)still*=.55;
        if(m==5||m==6)still=raw*.31+satin*.051;
        if(m==3||m==8)still+=vec3(.018,.022,.031)*(.37+.63*face);
        v_out=mix(still,v_out,S(EYE-.002,EYE+.048,t));
    }
    float silt=g((v.y+1.72+depthAt(sec))*11.41);
    v_out*=1.-.732*silt;
    v_out+=white*silt*.144*S(EYE,EYE+.53,t);
    if(s.mirror>.5)return vec4(vec3(.963*exp(-.661*max(0.,v.y+1.72+depthAt(sec)))),1.);
    return vec4(clamp(v_out,.0,12.),a.depth);
}
out vec4 result;
void main(){result=fragmentMain(Surface(gl_FragCoord,pass_v,pass_p,pass_n,pass_uv,pass_mat,pass_ao,pass_depth,pass_info,pass_group),shot,u_cloud,u_tex,u_iceTex);}
`,
    streak: `
out vec2 pass_uv;
out vec3 pass_rgb;
flat out float pass_mode;
Spark vertexMain(int id, Shot s){
    int j=id/6;
    int i=j/14;
    int section=j%14;
    const vec2 coords[6]=vec2[6](vec2(0,-1),vec2(1,-1),vec2(1,1),vec2(0,-1),vec2(1,1),vec2(0,1));
    vec2 q=coords[id%6];
    float phase=(float(section)+q.x)/14.;
    vec3 random=hash3(float(i)+3.731);
    bool rail=i<22;
    float t=s.time;
    float age=rig(int(clamp(t*120.,0.,1919.))*int(s.nParts)+i).info.x;
    if(age>.387||t<2.241)return Spark(vec4(2,2,2,1),vec2(0),vec3(0),float(3));
    float window=rail?.219:.137;
    float s0=t-phase*window;
    vec3 p=currentCenter(s0,i,s,0,0);
    if(p.y< -1.7)return Spark(vec4(2,2,2,1),vec2(0),vec3(0),float(3));
    vec3 next=currentCenter(s0-.012,i,s,0,0);
    Lens c=camera(s);
    vec3 tangent=p-next;
    vec3 perp=normalize(cross(c.z,tangent)+vec3(0,.00001,0));
    float speed=S(.017,.173,length(tangent));
    p+=perp*q.y*(rail?.038:.024)*(.94-.68*phase);
    float gain=(1.-phase)*(.258+.71*random.z)*speed*S(2.22,3.03,t)*(1.-S(.01,.192,age));
    vec3 L=frost*(rail?.706:.338);
    if(!rail)L=mix(L,heat*.926,S(-.714,-.361,age));
    return Spark(project(p,c,s),vec2(q.y,phase),L*gain,float(3));
}
void main(){
    Spark v=vertexMain(gl_VertexID,shot);
    vec4 clip=v.position;
    gl_Position=vec4(clip.x,-clip.y,2.*clip.z-clip.w,clip.w);
    pass_uv=v.uv;
    pass_rgb=v.rgb;
    pass_mode=v.mode;
}
`,
    tail: `
in vec2 pass_uv;
in vec3 pass_rgb;
flat in float pass_mode;

vec4 fragmentMain(Spark a,Shot shotState){

    float e=a.uv.x;
    return vec4(a.rgb*(.77*g(e*5.8)+.221*g(e*1.8)),0.);
}
out vec4 result;
void main(){result=fragmentMain(Spark(gl_FragCoord,pass_uv,pass_rgb,pass_mode),shot);}
`,
    ejectPowder: `
out vec2 pass_uv;
out vec4 pass_color;
Grain vertexMain(int id, Shot s){
    const vec2 Q[6]=vec2[6](vec2(-1,-1),vec2(1,-1),vec2(1,1),vec2(-1,-1),vec2(1,1),vec2(-1,1));
    vec2 index=Q[id%6];
    int i=id/6;
    vec3 a=hash3(float(i)*2.137+14.21),b=hash3(float(i)*.5723+11.8),d=hash3(float(i)*1.381+7.02);
    vec3 emitter=hash3(float(i%67)*5.47+19.38);
    bool heavy=i<7741;
    float dt=s.frame/60.-IMPACT;
    float age=dt-.037-.212*emitter.x-.261*a.z;
    if(age<=0.)return Grain(vec4(2,2,2,1),vec2(0),vec4(0));
    float lift=1.-exp(-3.76*age);
    float h=heavy?2.65+b.y*8.99:1.91+4.24*emitter.y+3.26*b.y;
    float size=heavy?pow(a.y,2.09):pow(a.y,3.4);
    float settle=heavy?4.88+3.15*size:1.38+1.76*size+.711*b.z;
    float y=-1.81+h*lift-settle*(age-lift/3.76);
    float arc=TAU*emitter.z+.582*(b.x-.5);
    vec2 dir=vec2(cos(arc),.813*sin(arc));
    float radial=3.29+1.5*emitter.x+(.96+4.39*emitter.y+4.14*a.x)*lift;
    float wave=1.16*age+.68*arc+.051*radial;
    radial+=.81*sin(wave+1.36*emitter.y)*lift;
    vec3 p=vec3(dir.x*radial+.541*age,y,dir.y*radial);
    p+=lift*(vec3(.76,1.15,1.26)*(d-.5)+vec3(.33*cos(wave),.56*sin(wave+d.y*2.),.37*sin(wave+1.62)));
    float finish=heavy?2.82:3.891;
    float envelope=S(.0,.129,age)*(1.-S(finish-1.33,finish,dt))*S(-6.47,-5.14,p.y);
    if(envelope<.007 || obscured(camera(s).eye,p))return Grain(vec4(2,2,2,1),vec2(0),vec4(0));
    Lens c=camera(s);
    float unitPx=s.span*dot(c.eye-p,c.z)/(s.width*c.distance);
    float rad=heavy?.019+.047*size:.008+.023*size;
    float coverage=clamp(rad/(unitPx+.0001),.0,1.);
    float scale=max(rad,.871*unitPx);
    vec2 local=rot(index*vec2(1.,.717+.386*d.y),d.z*PI+age*(.412+b.y));
    p+=scale*(local.x*c.x+local.y*c.y);
    float light=S(-2.,4.,y)*(.59+.38*emitter.y);
    vec3 color=mix(vec3(.003,.009,.013),vec3(.253,.247,.236),S(.226,.819,d.x));
    color*=(.337+.736*light)*(.682+.51*b.x);
    float alpha=coverage*envelope*(heavy?.733:.516)*(.452+.646*d.y);
    return Grain(project(p,c,s),index,vec4(color,alpha));
}
void main(){
    Grain v=vertexMain(gl_VertexID,shot);
    vec4 clip=v.position;
    gl_Position=vec4(clip.x,-clip.y,2.*clip.z-clip.w,clip.w);
    pass_uv=v.uv;
    pass_color=v.color;
}
`,
    mineral: `
in vec2 pass_uv;
in vec4 pass_color;

vec4 fragmentMain(Grain a,Shot shotState){

    float radius=length(a.uv);
    return vec4(a.color.rgb,a.color.a*(1.-S(.243,1.,radius)));
}
out vec4 result;
void main(){result=fragmentMain(Grain(gl_FragCoord,pass_uv,pass_color),shot);}
`,
    seedDust: `
out vec2 pass_uv;
out vec3 pass_rgb;
flat out float pass_mode;
Spark vertexMain(int id, Shot s){
    int idx=id/6;
    const vec2 Q[6]=vec2[6](vec2(-1,-1),vec2(1,-1),vec2(1,1),vec2(-1,-1),vec2(1,1),vec2(-1,1));
    vec2 rel=Q[id%6];
    vec3 a=hash3(float(idx)+17.), b=hash3(float(idx)+2914.), h=hash3(float(idx)+8332.);
    float t=s.time;
    Lens c=camera(s);
    vec3 v=vec3(0),rgb=vec3(0),vel=vec3(0);
    float trail=0.,mode=0.,sz=0.;
    float sec=s.frame/60.;
    if(sec<IMPACT+2.35){
        float dt=sec-IMPACT;
        if(idx<1536){
            float age=.365*square(a.x);
            float emit=sec-age;
            if(emit>IMPACT||dt>.291)return Spark(vec4(2,2,2,1),rel,vec3(0),float(0));
            float r=.123+age*(4.37+26.4*h.x);
            vec3 side=normalize(vec3(1.,-.817,0.))*cos(TAU*a.y)+vec3(0.,0.,1.)*sin(TAU*a.y);
            v=zeroPoint+pathUp*fall(emit)+r*side;
            vel=-pathUp*112.;
            trail=.00213+.00961*h.z;sz=.052+.172*pow(b.x,3.);
            rgb=mix(vec3(1.,.624,.241),white,b.y)*(.33+2.17*h.y)*(1.-S(.031,.28,age));
        }else{
            bool moraine=idx>7631;
            float az=a.x*TAU;
            vec2 dir=vec2(cos(az),sin(az));
            float age=dt-.133*a.y;
            float speed=18.3+166.4*pow(b.y,1.13);
            float lift=9.7+83.6*square(b.z);
            if(moraine){
                v=vec3((h.x<.5?-1.:1.)*(55.+57.*a.x),-1.52+24.*h.y,-119.+39.*a.z);
                age-=.153+.0016*length(v.xz);
                dir=normalize(vec2(-.21*sign(v.x)+.22*b.x,.77));
                lift*=.537;speed*=.41;
            }else v=vec3(0.,-1.44,0.);
            if(age<0.||age>1.95)return Spark(vec4(2,2,2,1),rel,vec3(0),float(0));
            v.xz+=dir*speed*(1.-exp(-1.89*age))/1.89;
            v.y+=age*(lift-48.71*age);
            vel=vec3(dir.x*speed*exp(-1.89*age),lift-97.42*age,dir.y*speed*exp(-1.89*age));
            trail=.0016+.013*pow(h.y,4.);
            float molten=moraine?0.:exp(-age*6.42);
            mode=h.z>.76?4.:0.;
            sz=.036+.217*pow(h.x,2.4);
            rgb=(mix(frost,white,b.x)*(.036+.473*h.z)+vec3(2.847,1.296,.421)*molten)*(.147+1.42*h.y)*(1.-S(.45,1.69,age));
        }
    }else if(t<=EYE)return Spark(vec4(2,2,2,1),rel,vec3(0),float(0));
    else if(idx>=2816&&t>QUAKE&&idx<8420){
        bool wall=idx>6618;
        float az=TAU*a.y;
        float radius=wall?0.:.587+18.7*pow(b.x,1.78);
        vec2 direction=vec2(cos(az),sin(az));
        vec2 delta=direction*radius;
        if(wall){
            delta=vec2((h.y<.5?-1.:1.)*(9.182+9.35*a.x),-21.+4.67*h.z);
            radius=length(delta);
        }
        float age=t-arrival(radius)-.369*h.x;
        if(age<0.||age>2.443)return Spark(vec4(2,2,2,1),rel,vec3(0),float(0));
        v=vec3(3.287+delta.x,-1.696+(wall?5.638*b.z:0.),delta.y);
        float speed=2.429+8.412*a.z;
        float push=.536*(1.-exp(-1.867*age));
        vec3 launch=vec3(direction.x*speed,wall?6.634*b.y:.619+9.614*pow(b.y,2.7),direction.y*speed);
        v+=launch*push;v.y-=3.82*age*age;
        vel=launch*exp(-1.867*age)-vec3(0,7.64*age,0);
        float glimmer=.153+.841*square(sin(19.212*age+h.y*TAU));
        sz=wall?.009+.049*pow(b.x,3.):.004+.019*pow(h.y,3.);
        rgb=mix(frost,white,a.x)*glimmer*(.086+2.073*pow(h.z,2.168))*(1.-S(.29,wall?2.074:1.36,age));
        trail=.0026;mode=4.;
    }else if(idx>=2816&&t>EYE&&t<1.65){
        
        float age=t-EYE-.35-3.382*h.x;
        if(age<0.||age>2.712||idx>5024)return Spark(vec4(2,2,2,1),rel,vec3(0),float(0));
        float phi=TAU*a.y+(1.176+.793*b.x)*age;
        float r=(.337+1.273*h.y)*(.756+.191*sin(1.14*age));
        float speed=1.442+3.774*b.z;
        v=vec3(.766+r*cos(phi),-1.716+age*speed,r*sin(phi));
        vel=vec3(-1.372*r*sin(phi),speed,1.372*r*cos(phi));
        float bright=S(-3.177,-2.133,t)*(1.-S(.87,1.642,t))*S(.0,.268,age)*(1.-S(.67,2.64,age));
        rgb=mix(white,frost,a.x)*(.061+.737*pow(h.z,3.))*bright;
        sz=.003+.015*pow(b.y,3.);trail=.003;mode=4.;
    }else if(idx>=2816&&t<1.65){
        return Spark(vec4(2,2,2,1),rel,vec3(0),float(0));
    }else if(idx<2816){

        
        float u=fract(h.z-t*(.024+.052*h.x));
        v=vec3(23.*a.x-7.5+sin(1.65*t+a.y*26.)*.206,-1.71+(8.951+max(0.,s.lift-1.45))*u,-7.8+11.6*b.y);
        v.x+=.86*sin(.851*t+4.21*h.z);
        sz=(1.+.084*max(.0,s.lift))*.00173+.012*pow(b.z,4.);
        vel=vec3(.476,-.291,0);
        rgb=vec3(.46,.727,1.)*(.013+.61*pow(h.y,4.))*(.343+.893*square(sin(t*1.61+a.y*36.)))*sin(u*PI)*S(EYE,EYE+.802,t);
    }else if(idx<5216){
        
        float u=fract(a.x-.196*t+.028*sin(t+b.x*7.));
        float x=1.89+u*12.76;
        float theta=7.817*u+2.59*t+PI*float(idx%2)+2.75*(b.z-.5);
        float r=(.309+2.34*u)*(1.+.876*(a.y-.5));
        float born=1.719+.671*h.x+.119*x;
        v=show(vec3(x,.139+r*sin(theta),r*cos(theta)),s);
        v.y=mix(-1.82,v.y,S(born,born+.86,t));
        vel=vec3(-2.51,r*.681*cos(theta),-r*.687*sin(theta));
        sz=.002+.0091*square(h.y);trail=.018;
        rgb=frost*(.091+.96*pow(b.x,3.))*sin(u*PI)*S(1.744,2.152,t)*(1.-S(6.68,8.817,t));
    }else if(idx<8752){
        bool spineFirst=idx<6816;
        float u=a.y,x=3.16+u*7.523;
        float st=spineFirst?lockTime(x):forgeTime(x)+.131;
        if(idx<5440){st=5.451;x=3.449+.167*b.x;}
        float age=t-st-.083*b.x;
        if(age<0.||age>1.04)return Spark(vec4(2,2,2,1),rel,vec3(0),float(0));
        float angle=h.x*TAU,force=(spineFirst?3.62:6.05)*(.37+.84*a.z);
        vec3 launch=vec3(force*(.381+1.476*(b.y-.5)),force*sin(angle),force*cos(angle));
        vec3 center=vec3(x,spine(x)-(spineFirst?.062:.488)*band(x),.022);
        v=show(center+launch*(1.-exp(-2.47*age))/2.47,s);
        v.y-=3.245*age*age;
        vel=launch*exp(-2.47*age)-vec3(0,6.49*age,0);
        sz=.0023+.0072*h.z;
        vec3 hot=furnace(1.5+4.6*b.z);
        rgb=(spineFirst?mix(white,frost,h.y)*3.24:hot)*(.334+.66*h.y)*(1.-S(.061,.328+.456*a.x,age));
        trail=.004+.011*h.z;
    }else{
        bool lift=idx<9216;
        float x=lift?(.31+9.7*a.x):.018+10.68*a.x;
        float age=t-(lift?1.784+x*.114:frostTime(x))-.317*b.y;
        if(age<0.||age>1.58)return Spark(vec4(2,2,2,1),rel,vec3(0),float(0));
        vec3 launch=vec3(2.338+5.1*(h.y-.5),lift?6.16*a.y+1.22:10.56*(a.y-.41),7.647*(a.z-.5));
        v=lift?vec3(x,-1.72,1.726*(b.x-.5)):show(vec3(x,spine(x)-band(x)*h.z,0),s);
        v+=launch*(1.-exp(-1.02*age))/1.02; v.y-=3.41*age*age;
        vel=launch*exp(-1.02*age)-vec3(0,6.82*age,0);
        sz=.0034+.0173*pow(h.x,3.);
        rgb=mix(frost,white,h.y)*(.091+2.35*pow(h.z,2.))*(1.-S(.477,1.576,age));
        trail=.004;mode=4.;
    }
    if(idx>=2816&&t>QUAKE&&idx<8420){
        v=toWorld(v);
        vel*=vec3(BASIN,SCARP,BASIN);
        sz*=5.94;
    }
    if(v.y< -1.72)return Spark(vec4(2,2,2,1),rel,vec3(0),float(0));
    vec2 velocity=vec2(dot(c.x,vel),dot(c.y,vel));
    vec2 dir=normalize(velocity+vec2(.00001,.00002));
    vec2 pixel=dir*rel.x*(sz+trail*length(velocity))+vec2(-dir.y,dir.x)*rel.y*sz;
    v+=c.x*pixel.x+c.y*pixel.y;
    return Spark(project(v,c,s),rel,rgb,mode);
}
void main(){
    Spark v=vertexMain(gl_VertexID,shot);
    vec4 clip=v.position;
    gl_Position=vec4(clip.x,-clip.y,2.*clip.z-clip.w,clip.w);
    pass_uv=v.uv;
    pass_rgb=v.rgb;
    pass_mode=v.mode;
}
`,
    dust: `
in vec2 pass_uv;
in vec3 pass_rgb;
flat in float pass_mode;

vec4 fragmentMain(Spark a,Shot shotState){

    float r=length(a.uv);
    float s=a.mode==2.?(1.-S(.83,1.,r))*.48+.427*g((r-.892)*14.):a.mode==1.?.618*g((r-.54)*4.)+.87*g(length(a.uv-vec2(-.24,.31))*4.64):g(a.uv.y*1.76)*g(a.uv.x*1.227);
    if(a.mode==4.){
        float z=abs(a.uv.x)+abs(a.uv.y)*1.128;
        s=(1.-S(.86,1.,z))*(.341+.61*S(-.09,.04,a.uv.y+.296*a.uv.x)+.537*g((z-.792)*7.4));
    }
    return vec4(a.rgb*s,0);
}
out vec4 result;
void main(){result=fragmentMain(Spark(gl_FragCoord,pass_uv,pass_rgb,pass_mode),shot);}
`,
    combine: `
in vec2 coord;
uniform highp sampler2D u_scene;
uniform highp sampler2D u_smoke;
vec4 fragmentMain(Quad q,Shot shotState,highp sampler2D scene,highp sampler2D smoke){
Shot s=shotState;

    vec2 uv=q.uv;float t=s.time;
    vec4 surf=texture(scene,uv);
    vec3 col=surf.xyz;
    vec2 unit=vec2(1./s.width,1./s.height);
    vec2 f=(uv-.5)*vec2(s.width/s.height,1.);
    if(surf.w<122.){
        float ao=0.;
        float step=clamp(.017*s.width/s.span,.85,3.2);
        for(int k=0;k<11;k++){
            float a=float(k)*2.4+.65*hash(floor(q.position.xy));
            vec2 u=uv+unit*vec2(cos(a),sin(a))*(1.+step*float(k));
            float dz=surf.w-texture(scene,u).w;
            float rad=(1.+step*float(k))*s.span/s.width;
            ao+=S(.4*rad,.95*rad,dz)*(1.-S(.008+.7*rad,.14+rad,dz));
        }
        col*=1.-.862*ao/11.;
    }
    Lens c=camera(s);
    vec3 ray=normalize(-c.z+(c.x*f.x-c.y*f.y)*(s.span/c.distance)*(s.height/s.width));
    float sec=s.frame/60.;
    float since=sec-IMPACT;
    
    
    if(since<.411){
        col+=fireball(ray,c.eye,sec,smoke,0.);
        vec2 head=located(zeroPoint+pathUp*fall(sec),s);
        vec2 delta=(uv-head)*vec2(s.width/s.height,1.);
        float power=1.-S(.003,.142,since);
        col+=vec3(1.,.751,.487)*power*(.491*g(delta.y*326.)*g(delta.x*5.61)+.089*g(delta.y*59.)*g(delta.x*3.64));
    }
    if(since>=0.&&since<1.917){
        vec3 source=zeroPoint-c.eye;
        float dist=length(cross(ray,source));
        float onset=1.-exp(-since*159.);
        float peak=onset*exp(-since*12.61);
        vec3 hot=vec3(1.,.639,.349);
        col+=hot*peak*(10.*g(dist/(7.87+131.*since))+.836*g(dist/47.)+.071);
        float front=163.*(1.-exp(-3.14*since));
        float decay=onset*(1.-S(.438,1.719,since));
        if(ray.y<-.003){
            for(int k=0;k<6;k++){
                float alt=float(k)*1.785;
                float d=(-1.51+alt-c.eye.y)/ray.y;
                if(d<0.||d*(-dot(ray,c.z))>surf.w+.162)continue;
                vec2 m=c.eye.xz+ray.xz*d;
                float r=length(m);
                vec2 dir=m/max(.001,r);
                vec4 cloud0=texture(smoke,m*.018+.186*dir*since+.009*alt);
                vec4 swirl=texture(smoke,m*.081-.396*dir*since+cloud0.rg*.278);
                float gust=.487*cloud0.r+.183*swirl.z+.33*swirl.a;
                float edge=r-front+1.94*alt+22.38*(gust-.513);
                float salt=pow(saturate(.366+.917*gust),2.7);
                float impulse=g(edge/(2.436+.037*front));
                float skirt=g((edge+10.16)/(7.826+.044*front));
                float plow=decay*S(.0,21.,r)*(1.-S(.036,5.412+7.841*gust,alt));
                vec3 ash=mix(vec3(.237,.309,.423),vec3(.212,.156,.097),1.-S(24.,123.,r));
                float veil=plow*(.511*impulse+.394*skirt)*salt*(.351+1.472*swirl.r);
                col=mix(col,ash*(.361+.931*cloud0.b),saturate(veil));
                col+=plow*impulse*salt*(hot*peak*1.2+white*.34*g(alt*.542));
            }
        }
    }
    
    
    if(sec>24. && sec<30. && c.z.z<.86){
        vec2 origin=c.eye.xz-vec2(3.287,0.);
        float h=dot(origin,ray.xz),a=dot(ray.xz,ray.xz);
        float d=(-h+sqrt(max(0.,h*h+a*(62.*62.-dot(origin,origin)))))/a;
        vec3 farPoint=c.eye+ray*d;
        float sea=farPoint.y+1.72;
        float u=atan(farPoint.x-3.287,farPoint.z);
        vec4 w=turbulence(vec2(1.627*u,.073*sea)+vec2(-.028*t,0),.21*t,smoke);
        float reach=S(.0,.62,.86-c.z.z)*S(24.,24.35,sec)*(1.-S(29.2,30.,sec));
        float depth=min(surf.w,ray.y<-.001?(-1.72-c.eye.y)*-dot(ray,c.z)/ray.y:1888.);
        float wind=S(c.distance+11.,c.distance+38.,depth);
        float bank=wind*g((sea-1.58-2.81*(w.r-.52))/(3.34+5.88*w.g));
        vec3 scat=vec3(.042,.091,.153)*(.691+.496*w.b);
        col=mix(col,scat,reach*bank*(.43+.223*w.r));
    }
    
    float shaft=-ray.z;
    vec3 w=c.eye+ray*(c.eye.z/(shaft>=0.?max(.18,shaft):min(-.18,shaft)));
    vec3 p=unshow(w,s);
    float x=p.x,y=p.y-spine(x)+.377*band(x);
    vec4 curl=turbulence(p.xy*.137+vec2(.02*t,-.043*t),t*.711,smoke);
    vec4 ice=turbulence(p.xy*.276+vec2(.017*t,-.078*t)+.096*curl.yw,t*.927,smoke);
    float plume=.42*curl.y+.19*curl.z+.39*ice.g;
    float cloud=S(.32,.76,plume);
    float v=S(-1.97,.314,x)*(1.-S(10.51,12.35,x))*S(.18,.51,abs(shaft));
    float mist=g((y+.271*(curl.x-.5))*.872)*v*(surf.w>154.?.926:.136);
    float cold=t-frostTime(x);
    float shut=flare(t,1.751,3.119);
    float forge=g((t-forgeTime(x)-.126)*4.016);
    float lit=flare(t,8.287,3.496);
    float whiteout=flare(t,11.533,5.15);
    float hz=cloud*(.266+.734*ice.r);
    float pulse=g(cold*6.73);
    col+=mist*vec3(.046,.356,.899)*(.008+.279*hz+.083*cloud*g((plume-.603)*25.))*(.009+.335*S(1.721,1.817,t)+.66*S(10.84,12.09,t)+.6*shut);
    col+=mist*heat*(.062+.229*hz)*(forge*2.1+lit+.23*S(8.284,9.65,t)*(1.-S(10.3,11.13,t)));
    float vapor=v*(S(-.177,.044,cold)-S(.343,1.676,cold))*g((y-.447*cold)*.928);
    float swirl=hz+.197*cloud+.05*g((plume-.642)*25.);
    col+=white*(.052+.393*swirl)*vapor*(.367+.41*pulse)*(surf.w>154.?1.:.29);
    col+=frost*(.176+swirl*1.168)*mist*pulse;
    col+=white*(whiteout*.052+shut*.026)*cloud;
    if(t>=EYE-.02&&t<1.821){
        float ember=flare(t,EYE,4.41),draw=S(EYE,EYE+.38,t);
        float charge=draw*(1.-S(1.674,1.819,t));
        vec3 gem=show(vec3(.01,-.015,.34),s);
        float radius=length(cross(gem-c.eye,ray));
        float glow=g(radius*1.694);
        col+=frost*glow*(.453*ember+.061*charge);
        col+=frost*g(length(cross(show(vec3(3.489,.162,.0),s)-c.eye,ray))*1.82)*.073*charge;
        col+=frost*g(y*1.398)*S(-3.97,-2.27,x)*(1.-S(2.836,3.82,x))*(.013+.163*hz)*charge*S(-3.25,-1.16,t)*(surf.w>154.?1.:.079);
    }
    
    
    if(t>QUAKE-.027){
        float second=t-QUAKE;
        vec3 airTint=vec3(.392,.691,1.);
        vec3 c0=vec3(3.287,1.469,0.);
        float r0=length(w-c0);
        float ignition=flare(t,QUAKE,5.3);
        col+=frost*g(r0*.286)*ignition*(.219+.267*hz);
        col+=airTint*g((w.y-c0.y)*3.117)*g((w.x-c0.x)*.21)*ignition*.12;
        if(second<5.521&&ray.y<-.004){
            for(int j=0;j<5;j++){
                float alt=.076+float(j)*.283;
                float step=(-1.72+SCARP*alt-c.eye.y)/ray.y;
                if(step<=0.||step>766.||step*(-dot(ray,c.z))>surf.w+.163)continue;
                vec2 q=(c.eye.xz+step*ray.xz-vec2(3.287,.0))/BASIN;
                float r=length(q);
                float u=t-arrival(r);
                vec2 dir=q/max(r,.001);
                vec4 iceFog=texture(smoke,q*.106+vec2(.02,-.079)*second+alt*.141);
                vec2 slide=q*(.193+.04*float(j))-.39*dir*second+.11*iceFog.rg;
                vec4 stratus=texture(smoke,slide);
                float density=.43*iceFog.r+.276*stratus.g+.291*stratus.b;
                float front=u+.316*(density-.514)+.117*(iceFog.b-.5);
                float ridge=g((front-.019)*14.343);
                float cap=(.263+1.82*S(.216,.793,density))*(.726+.51*iceFog.b)*S(.23,2.01,r);
                float cloud=1.-S(.16*cap,1.47*cap+.093,alt);
                float shell=g((front-.098*alt-.083)*6.971)*(.257+.791*stratus.a);
                float plume=g((front-.428)*2.37)*(.026+.098*stratus.z)*S(.046,.219,u);
                float horizon=(1.-S(21.,32.,r))*S(.017,.189,second);
                float mask=(ridge*.263+shell+plume)*cloud*horizon*(.137+.988*S(.285,.689,density));
                vec3 glacialMist=mix(vec3(.092,.222,.361),vec3(.277,.545,.828),1.-S(.12,1.31,front));
                col=mix(col,glacialMist*(.463+.816*iceFog.x),saturate(mask*.435));
                col+=white*horizon*ridge*g((alt-.089)*5.341)*(.063+.191*pow(stratus.g,3.));
            }
        }
        
        if(second>1.73&&second<8.1&&ray.z<-.01){
            for(int j=0;j<2;j++){
                float z0=j==0?-16.43:-22.57;
                vec3 v0=fromWorld(c.eye+ray*((c.eye.z-z0*BASIN)/max(.01,-ray.z)));
                float d=abs(v0.x-3.287);
                float age=t-arrival(length(vec2(d,z0)))-.1;
                vec4 loc=turbulence(v0.xy*.144+vec2(.0,.143)*age,age*.227,smoke);
                vec4 flake=texture(smoke,.361*v0.xy+vec2(.012,.237)*age+.307*loc.zx);
                float w0=.397*loc.y+.357*loc.b+.246*flake.g;
                float vertical=v0.y+1.694;
                float fall=3.71-2.981*S(.218,2.56,age);
                float height=g((vertical-fall)/(.721+2.316*w0))*S(-.656,.271,vertical);
                float lateral=S(8.94-1.813*S(.249,2.15,age),13.21, d+.764*loc.w);
                float warm=S(-.126,.615,age)*(1.-S(1.548,4.197,age));
                float mask=warm*lateral*height*S(.209,.726,w0);
                if(surf.w<length(c.eye-toWorld(v0))-.3&&surf.w<.99*c.distance)mask*=.133;
                col=mix(col,vec3(.121,.238,.399)*(.276+.816*loc.z),mask*.921);
            }
        }
    }
    
    vec2 hotSpot=vec2(3.24+7.335*saturate((t-8.26)/2.092),0.);
    hotSpot.y=spine(hotSpot.x)-.586*band(hotSpot.x);
    vec2 offset=p.xy-hotSpot;
    float burn=S(8.21,8.38,t)*(1.-S(10.346,10.61,t));
    col+=vec3(1.,.267,.044)*burn*(.41*g(length(offset)*3.24)+.416*g(offset.y*37.)*g(offset.x*1.611));
    col+=vec3(1.,.629,.288)*burn*1.033*g(length(offset)*14.);
    col+=vec3(.15,.536,.974)*g((x-3.568)*4.)*g(y*4.)*g((t-5.47)*18.);
    

    return vec4(col*s.inv,1.);
}
out vec4 result;
void main(){result=fragmentMain(Quad(gl_FragCoord,coord),shot,u_scene,u_smoke);}
`,
    grade: `
in vec2 coord;
uniform highp sampler2D u_tex;
vec4 fragmentMain(Quad i,Shot shotState,highp sampler2D tex){
Shot s=shotState;

    vec2 uv=i.uv;
    float t=s.time;
    vec2 f=(uv-.5)*vec2(s.width/s.height,1.);
    
    vec3 col=textureLod(tex,uv,0.).rgb;
    vec2 pixel=vec2(.51)/vec2(s.width,s.height);
    vec3 box=(textureLod(tex,uv+pixel,0.).rgb+textureLod(tex,uv-pixel,0.).rgb+
        textureLod(tex,uv+pixel*vec2(1,-1),0.).rgb+textureLod(tex,uv+pixel*vec2(-1,1),0.).rgb)*.25;
    float contrast=length(col-box)/(.13+length(box));
    col=mix(col,box,.53*smoothstep(.09,.56,contrast));
    vec3 bloom=vec3(0.);
    float l=log2(s.width/1920.);
    for(int n=0;n<6;n++){
        float lev=float(n)+2.+l;
        vec2 d=exp2(lev)*vec2(.51/s.width,.51/s.height);
        vec3 sum=textureLod(tex,uv+d,float(lev)).rgb+textureLod(tex,uv-d,float(lev)).rgb+textureLod(tex,uv+vec2(-d.x,d.y),float(lev)).rgb+textureLod(tex,uv+vec2(d.x,-d.y),float(lev)).rgb;
        bloom+=max(vec3(0),sum*.25-.045)*(.047-.003*float(n));
    }
    col+=bloom*(t<8.?.901:.849);
    float age0=s.frame/60.-IMPACT;
    if(age0>0.&&age0<.912){
        vec2 xy=(uv-located(zeroPoint,s))*vec2(s.width/s.height,1.);
        float r=length(xy);
        float front=1.348*(1.-exp(-3.287*age0));
        float amp=g(12.67*(r-front))*(1.-S(.31,.743,age0))*S(.0,.048,age0);
        vec2 bend=xy/(r+.061)*vec2(.563,1.)*.026;
        col=mix(col,textureLod(tex,uv+bend*amp,float(0.)).rgb+bloom*.879,.847*amp);
    }
    
    if(t>=EYE&&t<EYE+1.67){
        vec2 center=located(show(vec3(.01,-.015,.34),s),s);
        vec2 d=(uv-center)*vec2(s.width/s.height,1.);
        float a=t-EYE;
        float pulse=exp(-4.71*a);
        col+=white*(.65*g(length(d)*83.)+.338*g(d.y*403.)*g(d.x*7.1))*pulse;
        col+=ion*(.152*g(length(d)*12.)+.117*g(d.y*167.)*g(d.x*3.2))*pulse;
    }
    if(t>QUAKE&&s.span>57.){
        vec2 spot=located(show(vec3(3.36,.086,.0),s),s);
        vec2 d=(uv-spot)*vec2(s.width/s.height,1.);
        float shine=S(57.,325.,s.span);
        col+=ion*g(length(d)*32.)*.155*shine;
        col+=white*g(length(d)*157.)*shine*.816;
        col+=vec3(.176,.781,1.)*shine*(.159*g(d.y*566.)*g(d.x*14.));
    }
    if(t>QUAKE-.018&&t<QUAKE+1.879){
        float dt=t-QUAKE;
        vec2 centre=located(vec3(3.287,1.522,.0),s);
        vec2 v=(uv-centre)*vec2(s.width/s.height,1.);
        float d=length(v);
        float r=1.211*(1.-exp(-1.482*max(.0,dt)));
        float band=g((d-r)*26.331);
        float power=S(.04,.146,dt)*(1.-S(.421,1.46,dt));
        vec2 bend=v/(.081+d)*vec2(.561,1.)*power*band*.019;
        vec3 field=textureLod(tex,uv+bend,float(0.)).rgb;
        col=mix(col,field+bloom*.83,power*band*.735);
        col+=vec3(.206,.542,.982)*power*(.069*band+.041*g((d-r+.092)*9.67))*(.43+.87*col.b);
        col+=frost*(.171*g((v.y-v.x*.246)*93.)+.052*g(d*3.5))*flare(t,QUAKE,6.43);
    }
    
    for(int j=0;j<2;j++){
        float age=t-(j==0?1.742:11.531);
        if(age>-.12&&age<.979){
            vec2 center=located(show(vec3(.01,-.015,.39),s),s);
            vec2 xy=(uv-center)*vec2(s.width/s.height,1.);
            float d=length(xy);
            float amp=g(age*10.862)*S(-.033,.018,age);
            float front=d-max(age,0.)*1.362;
            float ripple=g(front*36.)*S(.016,.082,age)*(1.-S(.103,.884,age));
            col+=frost*(.22*g(xy.y*167.)*g(xy.x*1.91)+.193*g(d*9.57))*amp;
            col+=white*(.615*g(d*38.)+.454*g(xy.x*267.)*g(xy.y*14.5))*amp;
            col+=frost*(.04+.048*col.b)*ripple;
        }
    }
    if(t>12.9&&t<13.65){
        vec2 tip=located(show(vec3(10.68,1.35,.0),s),s);
        vec2 dif=(uv-tip)*vec2(s.width/s.height,1.);
        float glint=g((t-13.229)*11.68);
        vec2 flare=rot(dif,.54);
        col+=white*glint*(3.97*g(length(dif)*82.)+.314*g(length(dif)*16.)+
            .682*g(flare.x*243.)*g(flare.y*12.)+.455*g(flare.y*337.)*g(flare.x*7.3));
        col+=frost*glint*(.376*g(dif.x*1.824)*g(dif.y*164.)+.092*g(dif.x*1.31)*g(dif.y*41.));
    }
    col*=1.-S(.092,1.276,dot(f,f))*.529;
    vec3 image=tone(col*1.076)+vec3(.007,.011,.018);
    
    
    if(s.frame>1300.){
        vec2 px=1./vec2(s.width,s.height);
        vec3 adjacent=.25*(textureLod(tex,uv+vec2(px.x,0),float(0.)).rgb+
            textureLod(tex,uv-vec2(px.x,0),float(0.)).rgb+
            textureLod(tex,uv+vec2(0,px.y),float(0.)).rgb+
            textureLod(tex,uv-vec2(0,px.y),float(0.)).rgb);
        vec3 high=tone(1.076*textureLod(tex,uv,float(.0)).rgb)-tone(1.076*adjacent);
        image+=.291*clamp(high,-.065,.097)*S(1300.,1385.,s.frame);
    }
    float grain=hash(i.position.xy+13.*s.frame)+hash(i.position.yx-87.*s.frame)-1.;
    image+=grain*(.004+.005*image.y);
    return vec4(image,1.);
}
out vec4 result;
void main(){result=fragmentMain(Quad(gl_FragCoord,vec2(coord.x,1.-coord.y)),shot,u_tex);}
`,
    loft: `
in vec2 coord;

vec3 voxelCoord(){
    vec2 block=floor(gl_FragCoord.xy/vec2(96.,32.));
    return vec3(fract(gl_FragCoord.xy/vec2(96.,32.)),(block.y*8.+block.x+.5)/56.);
}
vec4 grid(sampler2D atlas,vec3 p){
    if(any(greaterThan(abs(p-.5),vec3(.5))))return vec4(0.);
    vec2 st=clamp(p.xy,vec2(.5/96.,.5/32.),vec2(95.5/96.,31.5/32.));
    float z=clamp(p.z*56.-.5,0.,55.),a=floor(z),b=min(55.,a+1.);
    vec2 lo=vec2(mod(a,8.),floor(a/8.)),hi=vec2(mod(b,8.),floor(b/8.));
    return mix(textureLod(atlas,(st+lo)/vec2(8,7),0.),textureLod(atlas,(st+hi)/vec2(8,7),0.),fract(z));
}
uniform highp sampler3D u_turbulence3D;
vec4 fragmentMain(Quad screenPoint,Shot shotState,highp sampler3D turbulence3D){
Shot s=shotState;

    vec3 uv=voxelCoord();
    vec3 p=lowerBank+bankSize*uv;
    p.y+=1.72;
    
    float dt=max(0.,s.frame/60.-IMPACT);
    float t=.682*dt+.087*(1.-exp(-4.1*dt));
    float end=1.-S(2.327,2.868,t);
    float wind=(1.-exp(-2.92*t));
    float rolling=1.-exp(-1.38*t);
    float push=(1.-exp(-4.19*t));
    float loft=1.-exp(-8.29*t);
    float cloud=(1.-exp(-7.8*t));
    float h=p.y;
    vec2 o=p.xz-vec2(-.047-.57*wind+.472*t,.17);
    vec2 radial=o*vec2(.842,1.34);
    float r=length(radial);
    vec2 dir=radial/max(.001,r);
    vec3 q=vec3(o.x/(1.+.76*wind),h-.931*wind-.19*t,o.y/(1.+.75*wind));
    q.xz-=dir*vec2(.77,.533)*rolling*S(.05,3.36,r);
    vec3 churn=textureLod(turbulence3D,.054*q+vec3(.032*t,.0,.061*t),float(0.)).xyz-.5;
    q+=churn*(.31+.96*wind);
    
    q.y+=.27*sin(q.x*1.76-.63*t+.861*q.z)*rolling;
    q.x+=.478*rolling*cos(1.34*h-2.18*t+.58*q.z);
    
    
    float turn=.96*rolling*g((r-6.34)*.32)*g((h-2.08)*.58);
    vec2 curl=rot(vec2(.73*(r-6.34),h-2.08),turn)-vec2(.73*(r-6.34),h-2.08);
    q.xz+=.81*dir*curl.x;
    q.y+=.88*curl.y;
    q.xy=rot(q.xy,.581);
    q.yz=rot(q.yz,-.356);
    vec4 n=textureLod(turbulence3D,q*.165+vec3(.86,.58,.15),float(0.));
    vec4 m=textureLod(turbulence3D,q.zxy*.432+.147*n.ywz+vec3(.0,.019,-.024)*t,float(0.));
    vec4 wisps=textureLod(turbulence3D,q.yzx*.838+.079*m.ywx+vec3(-.027,-.061,-.04)*t,float(0.));
    float f=.471*n.x+.342*m.z+.187*wisps.w;
    float pockets=(.078+2.56*S(.379,.69,f))*(.312+1.41*S(.241,.739,wisps.y+.22*(m.x-.5)));
    float local=.82*churn.y+.71*(n.z-.5)+.38*(m.w-.5)+.17*(wisps.x-.5);
    float rf=r+wind*(.81*churn.x+1.716*local);
    float y=h+(local*.87+.19*(m.y-.5))*S(.0,.64,h)*cloud;

    
    vec2 nearEdge=vec2(max(0.,abs(p.x+.29)-3.17),p.z);
    float reach=length(nearEdge*vec2(1.,1.19));
    float hit=1.-S(.21+6.27*push,.49+9.86*push,reach+.36*local);
    float ceiling=.14+cloud*(2.33+1.471*churn.x+1.064*churn.y);
    float dense=g(reach/(.286+2.93*wind))*g((y-.46*loft)/(.031+ceiling*.681));
    float center=dense*(1.-S(.31,1.697,t))*(1.51+2.41*(1.-wind));
    float transport=1.3+5.216*wind+1.23*t;
    float lip=g((rf-transport)/(.844+wind*1.743));
    float sheet=lip*g((y-.127*loft)/(.136+.781*loft+.43*churn.z*wind));
    sheet*=1.765*(1.-S(.456,2.69,t));
    
    
    float billow=0.;
    for(int i=0;i<11;i++){
        vec3 a=hash3(float(i)*6.383+23.41);
        vec3 b=hash3(float(i)*107.86+53.66);
        float signX=(i%2)==0?-1.:1.;
        float age=max(0.,t-.078*a.z);
        float spread=1.-exp(-(1.86+b.y*1.82)*age);
        float radius=.152+(.829+1.342*a.x)*spread+.196*age;
        vec2 c=vec2(signX*(.47+2.18*b.y+(1.7+3.781*a.z)*spread+.41*t),(.51-b.z)*(.41+7.4*spread));
        c.x+=.719*t-.63*wind;
        float y0=(.63+1.897*b.x)*spread+.38*age-.159*age*age;
        vec3 diff=vec3((p.x-c.x)*.938,y-y0,(p.z-c.y)*1.146);
        diff.x-=signX*.31*max(0.,y-y0);
        diff.y+=.18*(m.g-.42);
        diff+=wind*(churn*1.51+.893*(n.wyz-.5)+.375*(m.xyw-.5));
        diff.y*=.77+.46*a.y;
        float core=dot(diff,diff)/square(radius);
        float life=1.-S(.716+.527*a.y,2.81+.58*b.z,t);
        billow+=exp(-1.171*core)*life*(.661+.573*b.y);
    }
    
    float split=1.-S(.26,2.18,t);
    float tail=g((rf-4.5*rolling)/(2.31+5.63*wind))*g((y-.65*rolling)/(1.69*loft+.061));
    float clear=1.-S(.558,1.852,t)*g(r*.161)*1.29;
    float jets=0.;
    for(int i=0;i<9;i++){
        vec3 shift=hash3(float(i)*7.153+14.28);
        vec2 origin=vec2(-3.26+.787*float(i)+.44*shift.y,.043+.447*shift.z);
        vec2 off=p.xz-origin-(h*.481+.72*rolling)*vec2(origin.x*.586+shift.y-.477,shift.z*2.41-1.1);
        float ymax=(2.71+shift.x*4.28)*(1.-exp(-7.34*t));
        float rad=.131+loft*.469+.133*h;
        float narrow=g(length(off+.35*churn.xz+.222*(m.zw-.5))/rad);
        jets+=narrow*(1.-S(.551*ymax,ymax+.017,y))*(1.-S(.163,.711+shift.z*.476,t));
    }
    float bank=1.51*center+.884*sheet+jets*2.11+max(.0,clear)*(billow+.351*tail*split);
    
    float slide=1.-exp(-1.18*max(.0,t-.728));
    float inner=g((rf-5.27+2.06*slide)/1.78)*g((y-2.774+2.117*slide)/1.352);
    bank+=.341*inner*S(.64,1.278,t)*(1.-S(2.08,2.854,t))*(.19+1.16*n.z);
    
    float veil=0.;
    for(int i=0;i<9;i++){
        vec3 e=hash3(67.43+17.37*float(i));
        float age=max(0.,t-.437-.41*e.z);
        float k=1.-exp(-3.461*age);
        float theta=float(i)*2.399963+e.y*.729;
        vec2 core=vec2(cos(theta),.813*sin(theta))*(5.06-1.31*float(k)+.633*e.z);
        core+=vec2(.404,.109)*age;
        vec3 offset=vec3(p.x-core.x,y-2.147-float(k)*(.36+e.y)+age*age*.582,p.z-core.y);
        offset+=.819*churn+.691*(n.zyx-.5)+.287*(m.zxw-.5);
        float radius=.26+float(k)*(.38+.676*e.x)+age*.16;
        veil+=g(length(offset)/radius)*S(0.,.384,age)*(1.-S(.811,2.24,age));
    }
    bank+=.542*veil;
    bank*=hit*(1.-S(4.81*loft+.13,7.631*loft+.17,h));
    bank*=S(0.,.027,t)*end*pockets*(.891+1.815*max(0.,f-.42));
    bank*=1.-S(.831,1.,max(abs(uv.x-.5),abs(uv.z-.5))*2.);
    return vec4(max(0.,bank));
}
out vec4 result;
void main(){result=fragmentMain(Quad(gl_FragCoord,coord),shot,u_turbulence3D);}
`,
    scatterLight: `
in vec2 coord;

vec3 voxelCoord(){
    vec2 block=floor(gl_FragCoord.xy/vec2(96.,32.));
    return vec3(fract(gl_FragCoord.xy/vec2(96.,32.)),(block.y*8.+block.x+.5)/56.);
}
vec4 grid(sampler2D atlas,vec3 p){
    if(any(greaterThan(abs(p-.5),vec3(.5))))return vec4(0.);
    vec2 st=clamp(p.xy,vec2(.5/96.,.5/32.),vec2(95.5/96.,31.5/32.));
    float z=clamp(p.z*56.-.5,0.,55.),a=floor(z),b=min(55.,a+1.);
    vec2 lo=vec2(mod(a,8.),floor(a/8.)),hi=vec2(mod(b,8.),floor(b/8.));
    return mix(textureLod(atlas,(st+lo)/vec2(8,7),0.),textureLod(atlas,(st+hi)/vec2(8,7),0.),fract(z));
}
uniform highp sampler2D u_amount;
vec4 fragmentMain(Quad q,Shot shotState,highp sampler2D amount){
Shot s=shotState;

    float density=texture(amount,q.uv).r;
    if(density<.001){return vec4(0.);}
    vec3 uv=voxelCoord();
    vec3 l=normalize(vec3(-.772,.631,-.462))/bankSize;
    float sky=grid(amount,uv+vec3(0,.076,0)).r;
    sky+=grid(amount,uv+vec3(0,.227,0)).r*.762;
    float ob=.041*density;
    float at=.049;
    
    for(int i=0;i<13;i++){
        float stride=.071+.258*at;
        ob+=stride*grid(amount,uv+l*(at+.5*stride)).r;
        at+=stride;
    }
    float lit=exp(-1.62*ob);
    float ambient=exp(-.731*sky-.374*density);
    vec3 light=mix(vec3(.013,.016,.022),vec3(.062,.075,.099),.922*ambient);
    light+=vec3(.159,.151,.138)*lit;
    light*=.387+.613*S(.0,.335,uv.y);
    return vec4(light,min(8.,density));
}
out vec4 result;
void main(){result=fragmentMain(Quad(gl_FragCoord,coord),shot,u_amount);}
`,
    drift: `
in vec2 coord;

vec3 voxelCoord(){
    vec2 block=floor(gl_FragCoord.xy/vec2(96.,32.));
    return vec3(fract(gl_FragCoord.xy/vec2(96.,32.)),(block.y*8.+block.x+.5)/56.);
}
vec4 grid(sampler2D atlas,vec3 p){
    if(any(greaterThan(abs(p-.5),vec3(.5))))return vec4(0.);
    vec2 st=clamp(p.xy,vec2(.5/96.,.5/32.),vec2(95.5/96.,31.5/32.));
    float z=clamp(p.z*56.-.5,0.,55.),a=floor(z),b=min(55.,a+1.);
    vec2 lo=vec2(mod(a,8.),floor(a/8.)),hi=vec2(mod(b,8.),floor(b/8.));
    return mix(textureLod(atlas,(st+lo)/vec2(8,7),0.),textureLod(atlas,(st+hi)/vec2(8,7),0.),fract(z));
}
uniform highp sampler2D u_hdr;
uniform highp sampler2D u_scene;
uniform highp sampler2D u_volume;
uniform highp sampler3D u_flow;
vec4 fragmentMain(Quad q,Shot shotState,highp sampler2D hdr,highp sampler2D scene,highp sampler2D volume,highp sampler3D flow){
Shot s=shotState;

    vec2 uv=q.uv;
    vec3 original=textureLod(hdr,uv,float(0.)).rgb;
    float depth=textureLod(scene,uv,float(0.)).a;
    vec2 f=(uv-.5)*vec2(s.width/s.height,1.);
    Lens c=camera(s);
    vec3 ray=normalize(-c.z+(c.x*f.x-c.y*f.y)*(s.span/c.distance)*(s.height/s.width));
    
    
    if(depth>1000.&&ray.y<-.001)depth=((-1.72-c.eye.y)/ray.y)*(-dot(ray,c.z));
    float age=s.frame/60.-IMPACT;
    float expansion=exp(-.86*age);
    vec3 magnify=vec3(1.35,2.09,1.34)+vec3(1.92,2.75,1.801)*expansion;
    float thinning=mix(.931,.427,S(.29,1.986,age))*(1.-.613*S(2.,3.775,age));
    vec3 size=bankSize*magnify;
    vec3 lower=vec3(-.5*size.x,-1.72-depthAt(s.frame/60.),-.5*size.z);
    vec3 a=(lower-c.eye)/ray,b=(lower+size-c.eye)/ray;
    vec3 lo=min(a,b),hi=max(a,b);
    float enter=max(0.,max(lo.x,max(lo.y,lo.z)));
    float leave=min(depth/max(.01,-dot(ray,c.z)),min(hi.x,min(hi.y,hi.z)));
    if(leave<=enter)return vec4(original,1.);
    vec3 sum=vec3(0);
    float trans=1.;
    
    
    float path=leave-enter;
    int count=int(clamp(ceil(path*.81),12.,28.));
    float dx=path/float(count);
    vec3 adv=vec3(.334,.576-.092*age,.064)*age;
    vec3 start=c.eye+ray*enter;
    vec3 local=normalize(vec3(-.78,.62,-.51));
    vec3 sunlight=vec3(.832,.424,.148)*exp(-age*6.32);
    float phase=1.+.257*pow(saturate(-dot(ray,local)),3.);
    float attenuation=1.13*thinning/magnify.x;
    float jitter=hash(q.position.xy*.3123);
    for(int i=0;i<count;i++){
        float u=.5+.39*(fract(jitter+float(i)*.618033989)-.5);
        vec3 p=start+ray*(dx*(float(i)+u));
        vec3 coord=(p-lower)/size;
        vec3 eddy=textureLod(flow,(p-adv)*.259,float(0.)).zxy-.5;
        vec4 cell=grid(volume,coord+.359*eddy/size);
        if(cell.a<.00043)continue;
        vec3 pt=(p-adv)*vec3(.953,1.14,.984);
        pt.xz=rot(pt.xz,.627);
        pt.zy=rot(pt.zy,-.417);
        vec4 noise=textureLod(flow,.422*pt,float(0.));
        float fine=textureLod(flow,pt.zxy*.951+.093*noise.rgb,float(0.)).g;
        vec4 flake=textureLod(flow,pt.yzx*1.48+.104*noise.bgr,float(0.));
        float pocket=saturate(.532*noise.w+.302*fine+.166*flake.g);
        
        float fold=S(.284,.787,flake.x+.337*(noise.y-.5));
        float f=(.143+1.73*S(.326,.679,pocket))*(.46+1.15*fold);
        float extinction=1.-exp(-cell.a*dx*attenuation*f);
        vec3 radiance=cell.rgb*(.639+.534*noise.x+.198*fine+.19*(flake.b-.5))*phase+sunlight*(.38+pocket);
        sum+=radiance*trans*extinction;
        trans*=1.-extinction;
        if(trans<.003)break;
    }
    return vec4(original*trans+sum,1.);
}
out vec4 result;
void main(){result=fragmentMain(Quad(gl_FragCoord,coord),shot,u_hdr,u_scene,u_volume,u_flow);}
`,
  }
  const shader = (...names) => names.map(name => glsl[name]).join('\n')
  const sky = program(null,
    shader("common","arrival","g","S","depthAt","openPit","rot","camera","flare","stratosphere","bedrock","turbulence","tempest","cap","sky"), {"u_smoke": 1, "u_surface": 2, "u_winter": 3, "u_ice": 4, "u_real": 5, "u_fault": 6, "u_alps": 7, "u_shards": 8, "u_basalt": 9})
  const gravel = program(shader("common","attributes","S","square","hash3","rot","camera","project","scatter"),
    shader("common","square","camera","gravel"), {"motionTable": 10, "pivotTable": 11, "debrisTable": 12})
  const escarpment = program(shader("common","attributes","S","depthAt","openPit","rimStart","camera","project","excavate"),
    shader("common","g","S","square","depthAt","obscured","rot","camera","flare","bedrock","escarpment"), {"u_fog": 1, "u_grain": 2, "u_real": 5, "u_fault": 6, "u_basalt": 9, "motionTable": 10, "pivotTable": 11, "debrisTable": 12})
  const shale = program(shader("common","attributes","arrival","S","depthAt","openPit","rimStart","camera","project","flare","ledges"),
    shader("common","arrival","S","obscured","camera","flare","shale"), {"u_fog": 1, "u_grain": 2, "u_basalt": 9, "motionTable": 10, "pivotTable": 11, "debrisTable": 12})
  const glacial = program(shader("common","attributes","toWorld","arrival","S","hash3","rot","camera","project","kicked","calve"),
    shader("common","g","S","camera","flare","glacial"), {"u_fog": 1, "u_rock": 2, "u_alpine": 3, "u_iceTex": 4, "u_alps": 7, "motionTable": 10, "pivotTable": 11, "debrisTable": 12})
  const metallic = program(shader("common","attributes","S","depthAt","fall","rot","camera","project","show","object"),
    shader("common","g","S","square","depthAt","camera","furnace","environment","scar","spine","band","advance","lockTime","forgeTime","frostTime","flare","metallic"), {"u_cloud": 1, "u_tex": 2, "u_iceTex": 4, "motionTable": 10, "pivotTable": 11, "debrisTable": 12})
  const tail = program(shader("common","S","fall","hash3","rot","camera","project","show","currentCenter","streak"),
    shader("common","g","tail"), {"motionTable": 10, "pivotTable": 11, "debrisTable": 12})
  const mineral = program(shader("common","S","obscured","hash3","rot","camera","project","ejectPowder"),
    shader("common","S","mineral"), {"motionTable": 10, "pivotTable": 11, "debrisTable": 12})
  const dust = program(shader("common","toWorld","arrival","S","square","fall","hash3","rot","camera","project","furnace","show","spine","band","advance","lockTime","forgeTime","frostTime","seedDust"),
    shader("common","g","S","dust"), {"motionTable": 10, "pivotTable": 11, "debrisTable": 12})
  const combine = program(null,
    shader("common","toWorld","fromWorld","arrival","g","S","square","fall","hash","rot","camera","project","located","show","unshow","spine","band","advance","forgeTime","frostTime","flare","fireball","turbulence","combine"), {"u_scene": 0, "u_smoke": 1})
  const grade = program(null,
    shader("common","g","S","fall","hash","rot","camera","project","located","show","flare","tone","grade"), {"u_tex": 0})
  const loft = program(null,
    shader("common","g","S","square","hash3","rot","loft"), {"u_turbulence3D": 0})
  const scatterLight = program(null,
    shader("common","S","scatterLight"), {"u_amount": 0})
  const drift = program(null,
    shader("common","S","depthAt","hash","rot","camera","drift"), {"u_hdr": 0, "u_scene": 1, "u_volume": 2, "u_flow": 3})
  // Render graph for 悬锋. The dolly's time (shot[15]) is a retimed
  // simulation clock. Impact, sediment and the camera stay on real seconds.
  const scene = target(true), shadow = target(true,true)
  const lit = target(false,true), plume = target(), scattering = target(), dusty = target(false,true)
  const shot = new Float32Array(24)
  const materials = ['mist','hammer','winter','ice',null,'fault','massif','split','slate','shards','pivots','debris']
  const flow = unit => {
    gl.activeTexture(gl.TEXTURE0+unit)
    gl.bindTexture(gl.TEXTURE_3D,maps.turbulence)
  }
  function weapon(t) {
    if (t>1.70 && t<15.1) meshes.cells(metallic)
    meshes.body(metallic)
    meshes.hilt(metallic)
  }
  return (sec,w,h) => {
    pose(sec,shot,16,null,120)
    const t=shot[15]
    shot[13]=1096
    shot[16]=w; shot[17]=h; shot[22]=1; shot[23]=sec*60
    materials.forEach((key,i)=>{ if(key) bind(i+1,maps[key]) })
    const haze=sec>.9 && sec<301/60
    if (sec<7.98) {
      shadow.begin(w>>1,h>>1)
      gl.clearColor(0,0,0,0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      shot[12]=1; set(shot)
      gl.enable(gl.DEPTH_TEST)
      weapon(t)
      gl.disable(gl.DEPTH_TEST)
      shadow.finish(5)
    } else bind(5,maps.mist)
    shot[12]=0; set(shot)
    scene.begin(w,h)
    draw(sky)
    gl.enable(gl.DEPTH_TEST)
    if (sec>=.9 && sec<3.7) meshes.grit(gravel)
    if (sec>=.9 && sec<17.778) meshes.crater(escarpment)
    meshes.seated(shale)
    meshes.fjord(glacial)
    weapon(t)
    gl.depthMask(false)
    gl.enable(gl.BLEND)
    gl.blendFuncSeparate(gl.ONE,gl.ONE,gl.ZERO,gl.ONE)
    if (t>2.21 && t<10.81) draw(tail,6*184*14)
    if (haze) {
      gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE)
      draw(mineral,6*35750)
      gl.blendFuncSeparate(gl.ONE,gl.ONE,gl.ZERO,gl.ONE)
    }
    draw(dust,6*10400)
    gl.disable(gl.BLEND)
    gl.depthMask(true)
    gl.disable(gl.DEPTH_TEST)
    scene.finish(0)
    lit.begin(w,h)
    draw(combine)
    if (haze) {
      plume.begin(96*8,32*7)
      flow(0)
      draw(loft)
      plume.finish(0)
      scattering.begin(96*8,32*7)
      draw(scatterLight)
      scattering.finish(2)
      bind(0,lit.tex)
      bind(1,scene.tex)
      flow(3)
      dusty.begin(w,h)
      draw(drift)
      dusty.finish(0)
    } else lit.finish(0)
    screen(grade)
  }
})
