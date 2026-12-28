const shaderSource={
"air.frag":`#version 300 es
precision highp float;
precision highp int;
precision highp sampler3D;
precision highp sampler2DShadow;
// A reduced-resolution, depth-bounded participating medium. The cloud positions remain in world space.
in vec2 uv;
out vec4 air;
uniform sampler2D geom;
uniform int count;
uniform vec4 spheres[12],media[12];
uniform sampler3D clouds;
uniform sampler2DShadow depthTex;
uniform mat4 shadow;
uniform mat3 orientation;
uniform vec3 eye,key;
uniform float fovy,focus,fog,sky,time,cloudY;
float field(vec3 p){return textureLod(clouds,p*.035,0.).r;}
float density(vec3 p){
    // Shear the night inversion around the rising shoulders, then clear the central wake.
    float t=max(0.,time-13.21667);
    float r=length(p.xz-vec2(0.,.92));
    float crest=exp(-.187*pow(abs(r-5.52-9.67*t),2.))*exp(-2.4*t)*step(13.21665,time);
    float h=(p.y-cloudY)*.621-.793*crest;
    vec3 c=p*vec3(.579,.866,.498)+vec3(time*.269,.317,time*.078);
    c.y-=.73*cloudY;
    float n=field(c)*.491+field(c*2.19)*.244+field(c*4.77)*.134+field(c*9.5)*.089+field(c*18.52)*.043;
    float bank=max(0.,n*4.024-1.566-abs(h)*.894);
    float wall=smoothstep(4.1,11.,r);
    float wake=smoothstep(12.58,13.41,time);
    float opening=mix(.469+.48*wall,.068+.971*wall,wake);
    return (bank*opening+crest*.529*exp(-h*h))*mix(1.,.195+.706*smoothstep(5.21,13.1,abs(p.x)),step(15.39,time))*smoothstep(5.36,13.62,distance(eye,p));
}
void main(){
    vec3 ray=orientation*vec3((2.*uv-1.)*vec2(1.77777778,1.)*fovy,-1.);
    vec3 dir=normalize(ray);
    float z=texture(geom,uv).w;
    float limit=(z>0.?z:focus*4.)*length(ray);
    float j=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    float transmit=1.;vec3 c=vec3(0);
    if(sky>.01){
        vec3 sun=normalize(vec3(-.47,.46,-.80));
        float mu=clamp(dot(sun,dir),0.,1.);
        float stepSize=min(limit,68.)/42.;
        for(int i=0;i<42;i++){
            vec3 p=eye+dir*((float(i)+j)*stepSize);
            float d=density(p);
            if(d>.0){
                float lighting=exp(-1.19*density(p+sun*2.1)-.68*density(p+sun*5.));
                vec3 cc=mix(vec3(.003,.011,.018),vec3(.099,.163,.214),lighting);
                cc*=.27+.47*smoothstep(-4.,4.,p.y-cloudY)+.781*pow(mu,10.);
                cc+=vec3(.043,.021,.008)*exp(-.082*abs(p.y-6.))*smoothstep(5.86,14.39,abs(p.x));
                float opacity=1.-exp(-d*stepSize*.319*sky);
                c+=transmit*cc*opacity;transmit*=1.-opacity;
                if(transmit<.018)break;
            }
        }
    }
    // Local dust plumes, integrated only across each intersected sphere, truncated by the scene depth.
    for(int k=0;k<count;k++){
        vec4 fogball=spheres[k],m=media[k];
        vec3 offset=eye-fogball.xyz;
        vec3 rd=dir;rd.y*=m.z;offset.y*=m.z;
        float a=dot(rd,rd),b=dot(offset,rd);
        float d=b*b-a*(dot(offset,offset)-fogball.w*fogball.w);
        if(d<=0.)continue;
        float near=max(0.,(-b-sqrt(d))/a),far=min(limit,(-b+sqrt(d))/a);
        if(far<=near)continue;
        float densityInt=0.;
        for(int i=0;i<11;i++){
            vec3 rel=(offset+rd*mix(near,far,(float(i)+j)/11.))/fogball.w;
            vec3 p=rel*3.71-vec3(.28,m.w,0.);
            float nap=field(p)*.51+field(2.32*p)*.31+field(4.9*p)*.18;
            densityInt+=smoothstep(.0,1.,nap*1.77-dot(rel,rel));
        }
        float opacity=1.-exp(-densityInt*(far-near)*m.x/(fogball.w*8.));
        vec3 color=mix(vec3(.205,.228,.227),vec3(.171,.237,.291),sky);
        color=mix(color,vec3(.556,.126,.025),m.y);
        color*=.61+.55*j*.05+.47*smoothstep(-.3,.85,-dir.z);
        c=mix(c,color,opacity);transmit*=1.-opacity;
    }
    float dist=min(limit,focus*3.65);
    float sum=0.,shafts=0.;
    for(int i=0;i<16;i++){
        vec3 p=eye+dir*((float(i)+j)*dist/16.);
        vec3 sm=(shadow*vec4(p,1.)).xyz*.5+.5;
        float l=texture(depthTex,sm);
        float m=field(p*(5.3/focus)+vec3(time*.21,0.,0.))+.06;
        sum+=m;shafts+=m*l;
    }
    vec3 haze=mix(vec3(.146,.194,.212),vec3(.091,.137,.185),sky)*(.09+shafts/max(sum,.1));
    float T=exp(-fog*dist*sum/(focus*8.));
    if(sky>.5){
        // Pools of vapour lit by the furnace openings at the sides of the nave.
        float slag=0.,shaft=0.,column=0.;
        for(int j1=0;j1<19;j1++){
            vec3 p=eye+dir*min(56.,limit)*((float(j1)+j)/19.);
            float n=.44+field(p*.483+vec3(time*.033,0.,0.));
            vec3 u=vec3(abs(p.x)-10.31,p.y-5.84,p.z+9.38);
            slag+=n*exp(-dot(u,u)*.019);
            float x=abs(p.x-.44*(p.y-15.)+1.317);
            shaft+=n*(.514*exp(-.064*x*x)+.663*exp(-.381*x*x))*smoothstep(4.4,20.,p.y);
            column+=n*exp(-.052*pow(abs(abs(p.x)-11.28),2.)-.0077*pow(abs(p.z+3.7),2.));
        }
        haze+=vec3(.181,.061,.017)*min(slag/3.57,1.);
        haze+=vec3(.121,.216,.342)*shaft*.098;
        c+=transmit*sky*min(limit,55.)*.000081*(slag*vec3(.676,.149,.037)+column*vec3(.118,.161,.241));
    }
    if(sky>.5){
        float drift=smoothstep(19.,76.,limit)*(.54+.362*(1.-smoothstep(-.816,-.031,dir.y)));
        float u=mix(1.,.782,smoothstep(.2,1.1,abs(dir.y)));
        vec3 depth=mix(vec3(.031,.061,.104),vec3(.116,.161,.201),smoothstep(-.62,.321,dir.y));
        c+=transmit*depth*drift*u;
        transmit*=1.-drift*u;
    }
    c+=transmit*(1.-T)*haze;
    air=vec4(c,transmit*T);
}
`,
"bloom.frag":`#version 300 es
precision highp float;
precision highp int;
precision highp sampler3D;
precision highp sampler2DShadow;
in vec2 uv;out vec4 result;uniform sampler2D base;uniform vec2 axis;
void main(){
    vec3 c=vec3(0);float tot=0.;
    for(int i=-10;i<=10;i++){
        float w=exp(-.028*float(i*i));vec3 a=texture(base,uv+float(i)*axis).rgb;
        float y=max(max(a.r,a.g),a.b);
        if(axis.x>0.)a*=smoothstep(.35,1.75,y);
        c+=a*w;tot+=w;
    }result=vec4(c/tot,1);
}
`,
"depth.frag":`#version 300 es
precision highp float;
precision highp int;
precision highp sampler3D;
precision highp sampler2DShadow;
void main(){}
`,
"depth.vert":`#version 300 es
precision highp float;
precision highp int;
precision highp sampler3D;
precision highp sampler2DShadow;
layout(location=0) in vec3 position;
layout(location=2) in mat4 model;
uniform mat4 shadow;
void main(){gl_Position=shadow*model*vec4(position,1);}
`,
"develop.frag":`#version 300 es
precision highp float;
precision highp int;
precision highp sampler3D;
precision highp sampler2DShadow;
in vec2 uv;out vec4 result;
uniform sampler2D base,geom,motion,mist;
uniform sampler3D clouds;
uniform float shutter;
uniform float focus,dof,fovy,sky,time;
uniform mat3 orientation;
uniform vec2 pixel;
vec3 view(vec2 a){return orientation*vec3((2.*a-1.)*vec2(1.77777778,1.)*fovy,-1.);}
vec3 vault(vec3 dir){
    // Night storm. Two banks advect across the colder break above the tower line.
    vec3 key=normalize(vec3(.447,.463,-.844));
    float mu=max(dot(key,dir),0.);
    vec3 p=dir*vec3(.763,1.823,.667)+vec3(.002617*time,.061,.302);
    float m=0.,w=.505;
    for(int i=0;i<7;i++){m+=textureLod(clouds,p,0.).r*w;p=p*2.16+.277;w*=.506;}
    float ridges=smoothstep(.28,.676,m);
    float val=smoothstep(.20,.821,dir.y);
    vec3 sky0=mix(vec3(.052,.079,.099),vec3(.004,.014,.033),val);
    sky0*=.384+1.371*(1.-ridges);
    sky0+=vec3(.31,.488,.632)*pow(mu,7.1)*(.113+1.27*pow(1.-ridges,1.9));
    sky0+=vec3(.314,.468,.682)*pow(mu,35.)*pow(1.-ridges,1.57);
    sky0*=.462;
    float horiz=exp(-abs(dir.y)*8.7);
    float sun=max(0.,dot(dir,normalize(vec3(.874,.361,-.413))));
    sky0+=vec3(.131,.21,.313)*pow(sun,11.3)*(.024+1.19*(1.-ridges));
    sky0+=vec3(.236,.318,.441)*pow(sun,64.)*(1.-ridges);
    sky0+=vec3(.106,.073,.045)*horiz*(.195+.914*(1.-ridges));
    sky0+=vec3(.048,.074,.12)*horiz;
    sky0*=.57+.695*smoothstep(-.1,.41,dir.y);
    sky0+=vec3(.074,.103,.137)*(1.-smoothstep(-.36,.11,dir.y));

    return mix(vec3(.016,.028,.039)*(max(0.,dir.y)+.463),sky0,sky);
}
void main(){
    vec4 g=texture(geom,uv);
    float z=g.w;
    vec3 ray=view(uv);
    vec3 c;
    if(z>0.){
        vec3 p=ray*z;
        vec2 speed=texture(motion,uv).rg*shutter;
        float coc=min(17.,abs(1.-focus/z)*dof*4.9);
        float radius=min(31.,max(coc,length(speed/pixel)));
        float total=1.;
        c=texture(base,uv).rgb;
        if(radius>.54){
            float t=fract(dot(gl_FragCoord.xy,vec2(.75488,.56984)));
            for(int i=0;i<15;i++){
                float r=(float(i)+t)/15.;
                float phi=float(i)*2.399963+6.283*t;
                vec2 du=vec2(cos(phi),sin(phi))*pixel*coc*sqrt(r)+speed*(r-.5);
                float d=texture(geom,uv+du).w;
                float w=(d<.01||d<z*.84)?.085:1.;
                c+=texture(base,uv+du).rgb*w;total+=w;
            }
        }
        c/=total;
        float ao=0.;
        float angle=fract(dot(gl_FragCoord.xy,vec2(.75488,.56984)))*6.283185;
        vec2 dir=vec2(cos(angle),sin(angle));
        for(int i=0;i<14;i++){
            dir=mat2(-.737369,.67549,-.67549,-.737369)*dir;
            vec2 t=uv+dir*(1.4+pow(float(i)/14.,1.65)*14.)*pixel;
            float d=texture(geom,t).w;
            vec3 r=view(t)*d-p;
            float l=length(r);
            ao+=max(0.,dot(g.xyz,r)/max(.0001,l)-.095)*max(0.,1.-l/(.065*z));
        }
        c*=max(.17,1.-ao*.216);
        if(sky>.5){
            float dist=length(p);
            c=mix(c,vault(normalize(ray)),smoothstep(48.,112.,dist));
        }
    }else c=vault(normalize(ray));
    vec4 vapor=texture(mist,uv);
    result=vec4(c*vapor.a+vapor.rgb,1.);
}
`,
"finish.frag":`#version 300 es
precision highp float;
precision highp int;
precision highp sampler3D;
precision highp sampler2DShadow;
in vec2 uv;out vec4 result;
uniform sampler2D base,glow;
uniform vec2 pixel;
uniform float exposure,time;
float y(vec3 a){return dot(a,vec3(.299,.587,.114));}
vec3 aces(vec3 x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
    vec3 c=texture(base,uv).rgb;
    // Directional pixel reconstruction
    vec2 o=pixel*.74;
    float a=y(texture(base,uv-o).rgb),b=y(texture(base,uv+vec2(o.x,-o.y)).rgb);
    float d=y(texture(base,uv+vec2(-o.x,o.y)).rgb),e=y(texture(base,uv+o).rgb);
    vec2 dir=vec2(d+e-a-b,a+d-b-e);
    dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+.035*(a+b+d+e)+.004),vec2(-4.),vec2(4.))*pixel;
    vec3 f=.5*(texture(base,uv+dir*.21).rgb+texture(base,uv-dir*.21).rgb);
    c=mix(c,f,.67);
    c+=texture(glow,uv).rgb*.263;
    float vignette=clamp(1.-1.23*dot(uv-.5,uv-.5),.32,1.);
    c*=exposure*vignette*.71;
    float storm=smoothstep(12.562,12.579,time);
    c*=mix(vec3(.966,.99,1.04),vec3(.961,.989,1.013),storm);
    c=mix(vec3(y(c)),c,.905);
    c=aces(max(vec3(0),c-.0048));
    c*=vec3(.958,1.,.996)+smoothstep(.17,.93,c)*vec3(.087,.002,-.042);
    c=pow(c,vec3(.4545));
    float grain=fract(52.982*fract(dot(gl_FragCoord.xy+time*127.,vec2(.06711056,.00583715))))-.5;
    c+=vec3(.004,.008,.013)+grain*(.021+.018*y(c));
    result=vec4(c,1);
}
`,
"quad.vert":`#version 300 es
precision highp float;
precision highp int;
precision highp sampler3D;
precision highp sampler2DShadow;
out vec2 uv;
void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(uv*2.-1.,0.,1.);}
`,
"scene.frag":`#version 300 es
precision highp float;
precision highp int;
precision highp sampler3D;
precision highp sampler2DShadow;
in vec3 world,N,local,coord,axisNormal;
in vec4 current,prev;
flat in vec4 mat,state;
layout(location=0)out vec4 image;
layout(location=1)out vec4 geometry;
layout(location=2)out vec2 velocity;
uniform mat4 shadow;
uniform sampler2DShadow depthTex;
uniform sampler2D metal;
uniform sampler3D grainField;
uniform vec3 eye,key,lamp,frontFoot,rearFoot,leftSole,rightSole;
uniform float power,reach,sky;
float sat(float a){return clamp(a,0.,1.);}
float visibility(vec3 p,vec3 n){
    vec3 a=(shadow*vec4(p,1)).xyz*.5+.5;
    if(max(abs(a.x-.5),abs(a.y-.5))>.499)return 1.;
    a.z-=.000091+.00023*(1.-sat(dot(n,key)));
    float s=0.;
    for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)s+=texture(depthTex,a+vec3(i,j,0)*.000332);
    return s/9.;
}
float occludeFoot(vec3 p,vec3 ankle,float s){
    float h=max(.0,ankle.y-1.323);
    vec2 d=(p-ankle).xz;
    float turn=s*.153;
    d=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*d;
    vec2 q=abs(d-vec2(0,.837))-vec2(1.596,2.455);
    float edge=length(max(q,vec2(0.)));
    return 1.-.878*exp(-edge/(.347+.488*h)-h*.632);
}
float noise(vec3 p){return textureLod(grainField,p,0.).r;}
vec3 env(vec3 r,float rough){
    float blur=rough*rough;
    float top=smoothstep(.19,.93,r.y);
    vec3 c=mix(vec3(.018,.025,.031),vec3(.189,.243,.28),top);
    float panel=exp(-pow(abs(r.y-.59)/(.51*blur+.056),2.))*smoothstep(.23,.75,-r.x);
    float side=exp(-pow(abs(r.x-.73)/(.048+blur*.53),2.))*smoothstep(-.32,.2,r.y);
    float rim=exp(-max(0.,r.z+1.)/(.121+blur*.72))*smoothstep(-.51,.23,r.y);
    c+=panel*vec3(3.02,3.83,4.05)+side*vec3(2.39,1.66,1.07)+rim*vec3(3.35,3.82,4.13);
    return c*(1.-.66*rough);
}
float lobe(vec3 l,vec3 n,vec3 v,float r){
    float d=max(dot(n,normalize(v+l)),.0);
    float a=pow(r,4.);
    return min(a/pow(d*d*(a-1.)+1.,2.),55.)*.16;
}
void main(){
    vec3 n=normalize(N),V=normalize(eye-world);
    if(dot(n,V)<0.)n=-n;
    vec3 tint=mat.rgb;
    float off=fract(state.y*.6180339);
    vec3 q=local+vec3(off*3.2,off*4.73,off*18.37);
    vec3 an=abs(normalize(axisNormal));
    vec3 weights=pow(an,vec3(6.));weights/=dot(weights,vec3(1.));
    vec3 p=q*.743;
    vec3 tex=texture(metal,p.xy).rgb*weights.z+texture(metal,p.yz).rgb*weights.x+texture(metal,p.zx).rgb*weights.y;
    float scale=length(fwidth(local));
    float coarse=noise(q*.151);
    float streak=noise(q*vec3(1.787,.078,1.619));
    float mottle=noise(q*.627)*.62+noise(q*2.619)*.38;
    float grain=mix(noise(q*6.724),.5,smoothstep(.006,.043,scale));
    float grime=.21*coarse+.26*streak+.31*mottle+.11*tex.r+.11*grain;
    float corrosion=smoothstep(.559,.702,grime);
    float edge=state.w>90000.?1.-smoothstep(.010,.038,abs(length(coord.xy)-1.)):
        state.w<4.?smoothstep(.444,.492,max(abs(coord.x),abs(coord.y))):smoothstep(.2,.62,an.z)*(1.-smoothstep(.74,.95,an.z));
    float bronze=smoothstep(.017,.069,mat.r-mat.b);
    float wear=smoothstep(.364,.707,.29*tex.r+.44*mottle+.27*grain+.194*edge)*edge;
    float pitting=smoothstep(.575,.786,.43*grain+.35*mottle+.22*tex.g);
    float dark=1.-smoothstep(.17,.33,mat.r);
    tint*=mix(.52,1.17,mottle)*(.75+.39*coarse)*(.94+.19*off);
    tint=mix(tint,vec3(.11,.054,.026),corrosion*.81*dark);
    tint=mix(tint,vec3(.035,.081,.074),bronze*corrosion*.92);
    tint=mix(tint,mix(vec3(.146,.141,.129),vec3(.382,.231,.091),bronze),wear*.64);
    tint+=vec3(.064,.055,.04)*tex.b;
    tint*=1.-.44*pitting;
    float rough=clamp(mat.a+.25*(streak-.5)+.22*(tex.r-.5)+.188*corrosion-.162*wear+.20*pitting,.18,.79);
    // A local height derivative keeps cast scale, rolled metal and oxidation aligned to each part.
    float height=.0028*mottle+.0019*streak+.00097*grain+.00038*tex.r+.00024*tex.b-.0012*pitting;
    vec3 dx=dFdx(world),dy=dFdy(world);
    vec3 rx=cross(dy,n),ry=cross(n,dx);
    float det=dot(dx,rx);
    vec3 dn=(dFdx(height)*rx+dFdy(height)*ry)*sign(det)/max(abs(det),1.e-8);
    n=normalize(n-clamp(dn,vec3(-.24),vec3(.24))*(.41+.54*dark));
    float ao=visibility(world,n);
    // The exposed castings carry a broken, rain-wet clear coat.
    float wet=sky*smoothstep(.173,.762,.716*mottle+.284*streak+.154*n.y);
    rough=mix(rough,max(.226,rough*.714),wet);
    float fres=pow(1.-sat(dot(n,V)),4.);
    vec3 f0=mix(tint,vec3(.528),.044);
    vec3 ref=reflect(-V,n);
    vec3 F=f0+(1.-f0)*fres*.68;
    vec3 fill=env(ref,rough)*F*(.176+.51*ao+sky*.145);
    float nl=sat(dot(n,key));
    vec3 keyCol=mix(vec3(.988,1.122,1.195),vec3(.852,1.213,1.519),sky);
    vec3 c=fill+tint*(.046+sat(.35+n.y*.62)*.118);
    c+=keyCol*(tint*.588+f0*lobe(key,n,V,rough))*nl*ao*1.62;
    vec3 back=normalize(vec3(.64,.47,-.63));
    c+=vec3(1.21,.872,.563)*(.164*tint+F*(.133+lobe(back,n,V,rough)))*sat(dot(n,back))*(.68+2.27*fres);
    vec3 delta=lamp-world;
    float falloff=power/(1.+dot(delta,delta)/(reach*reach));
    vec3 dir=normalize(delta);
    c+=vec3(1.,.073,.021)*falloff*sat(dot(n,dir))*(tint*.81+f0*lobe(dir,n,V,rough));
    if(sky>.5){
        vec3 rim=normalize(vec3(-.391,.829,-.548));
        vec3 hot=normalize(vec3(1.,-.192,-.309));
        float bm=sat(dot(n,rim));
        float facing=smoothstep(.21,.91,ref.y);
        float edgeLight=.296+.69*ao;
        c*=vec3(.514,.607,.726);
        c+=vec3(.398,.537,.742)*bm*(.242*tint+F*(.268+lobe(rim,n,V,rough)))*1.817;
        c+=vec3(.391,.577,.744)*fres*(.258+.289*wet)*facing*edgeLight;
        c+=vec3(.962,.266,.081)*sat(dot(n,hot))*(tint*.378+F*(.033+.706*lobe(hot,n,V,rough)))*(.427+.626*fres)*edgeLight;
        vec3 side=normalize(vec3(-1.,.192,.075));
        c+=vec3(.313,.396,.531)*max(dot(n,side),0.)*(.38*tint+F*lobe(side,n,V,rough)*.89);
        c+=vec3(1.,.062,.014)*falloff*sat(dot(n,dir))*tint*1.33;
    }
    if(sky>.5&&state.z<.5){
        c*=1.-.34*smoothstep(.225,1.7,max(c.r,max(c.g,c.b)))*fres;
        c/=1.+(1.48+2.136*smoothstep(.36,.89,fres))*max(vec3(0.),c-.138);
        float wearLight=mix(.67,1.17,smoothstep(.263,.66,grime));
        c*=wearLight;
        float darkSlope=smoothstep(0.,.296,abs(n.y));
        c*=.56+.27*ao+.091*darkSlope;
        vec3 amber=normalize(vec3(.617,.346,.942));
        float facingEdge=sat(dot(n,amber));
        c+=vec3(.924,.402,.119)*facingEdge*(.036*tint+.06*F+.4*lobe(amber,n,V,rough)*F);
        c*=.953-.137*smoothstep(.12,.254,mat.r);
        c+=vec3(.011,.012,.014)*max(dot(n,V),0.);
        c+=vec3(.021,.032,.049)*wet*smoothstep(.35,.91,n.y)*(.28+.63*ao);
    }
    if(state.z>2.5){
        // Perspective-filtered facade glazing. Columns are aligned to the building axes.
        vec2 cell=vec2(axisNormal.x>.6||axisNormal.x<-.6?local.z:local.x,local.y)*vec2(5.54,5.86);
        vec2 ii=floor(cell);
        float seed=state.y*.1511;
        float k=fract(sin(dot(ii+vec2(seed,seed*.37),vec2(126.718,331.64)))*17123.916);
        float district=fract(sin(dot(floor(ii/vec2(7,3))+off,vec2(47.2,136.32)))*9174.02);
        vec2 g=abs(fract(cell)-.5),w=max(fwidth(cell)*.461,vec2(.015));
        vec2 pane=1.-smoothstep(vec2(.278,.227)-w,vec2(.278,.227)+w,g);
        vec3 glow=mix(vec3(.554,.704,.867),vec3(1.,.481,.159),step(.593,district));
        float lit=step(.847-.233*district,k);
        c=c*.231+glow*lit*pane.x*pane.y*(.274+2.744*pow(k,9.))*(1.-smoothstep(.32,.67,abs(n.y)));
    }else if(state.z>1.5){
        float g=noise(world*vec3(3.143,.67,.569));
        float s=abs(abs(world.x+3.211)-3.376);
        float b=exp(-.91*abs(s+(g-.5)*1.82));
        vec3 gloss=mix(vec3(.131,.18,.23),vec3(.67,.191,.046),b);
        c=mix(.013,.074,grime)*c+.046*tint;
        c+=gloss*(.057+.112*b)*(.04+.88*smoothstep(.321,.739,g))*fres*sat(n.y)*(.368+.637*ao);
        c*=occludeFoot(world,frontFoot,-1.)*occludeFoot(world,rearFoot,1.);
        c*=occludeFoot(world,leftSole-vec3(0,0,1.77),1.)*occludeFoot(world,rightSole-vec3(0,0,1.77),-1.);
        vec2 tile=fract(world.xz*vec2(.716,.281));
        vec2 seam=smoothstep(vec2(.001),vec2(.018),min(tile,1.-tile));
        c*=.39+.61*seam.x*seam.y;
        float stripes=1.-smoothstep(.009,.037,abs(abs(world.x)-5.891));
        c+=vec3(.104,.051,.018)*stripes*(.42+.51*g);
        c+=vec3(.113,.142,.174)*.13*exp(-1.43*pow(abs(abs(world.x)-7.361),2.))*(.23+g);
    }
    else if(state.z>.5)c*=.471;
    if(state.x>0.)c=mat.rgb*state.x;
    image=vec4(c,1.);
    geometry=vec4(n,current.w);
    velocity=clamp(.5*(current.xy/current.w-prev.xy/max(.01,prev.w)),vec2(-.11),vec2(.11));
}
`,
"scene.vert":`#version 300 es
precision highp float;
precision highp int;
precision highp sampler3D;
precision highp sampler2DShadow;
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in mat4 model;
layout(location=6) in mat4 previous;
layout(location=10) in vec4 material;
layout(location=11) in vec4 info;
uniform mat4 viewProj, oldVP;
out vec3 world,N,local;
out vec4 current,prev;
flat out vec4 mat;
flat out vec4 state;out vec3 axisNormal,coord;
void main(){
    world=(model*vec4(position,1)).xyz;
    mat3 b=mat3(model);
    vec3 scale=vec3(length(b[0]),length(b[1]),length(b[2]));
    N=normalize(b*(normal/(scale*scale)));
    local=position*scale;axisNormal=normal;coord=position;
    mat=material;state=info;
    gl_Position=current=viewProj*vec4(world,1);
    prev=oldVP*previous*vec4(position,1);
}
`,
"silhouette.vert":`#version 300 es
precision highp float;
precision highp int;
precision highp sampler3D;
precision highp sampler2DShadow;

layout(location=0) in vec4 base;
layout(location=1) in vec4 surfaceNormal;
layout(location=2) in vec4 joints;
layout(location=3) in vec4 weights;
layout(location=4) in vec4 paint;
layout(location=5) in vec4 st;
uniform mat4 bones[43], lastBones[43];
uniform vec3 front, pressN, pressX, pressY;
uniform float contact, rimStrength;
mat4 deform(mat4 palette[43]){
    mat4 bone = palette[int(joints.x)]*weights.x;
    if(weights.y>0.)bone+=palette[int(joints.y)]*weights.y;
    if(weights.z>0.)bone+=palette[int(joints.z)]*weights.z;
    if(weights.w>0.)bone+=palette[int(joints.w)]*weights.w;
    return bone;
}
vec3 fit(vec3 p){
    if(contact<.5)return p;
    vec3 delta=p-front;
    float a=dot(delta,pressX),b=dot(delta,pressY),d=dot(delta,pressN);
    if(d< -2.45||d>1.98||abs(a)>2.71||abs(b)>2.36)return p;
    float dx=max(0.,abs(a)-1.36),dy=max(0.,abs(b)-.846);
    float h=sqrt(dx*dx+dy*dy);
    float w=(1.-smoothstep(.0,1.09,h))*smoothstep(-2.45,-1.37,d)*(1.-smoothstep(1.43,1.98,d));
    float k=.5*(d+sqrt(d*d+.0025));
    float surround=rimStrength*exp(-5.*(h-.40)*(h-.40))*smoothstep(.009,.447,h)*smoothstep(-2.45,-.28,d);
    return p-pressN*(k*w-.148*surround)+(pressX*a+pressY*b)*(.049*surround);
}
uniform mat4 shadow;
void main(){gl_Position=shadow*vec4(fit((deform(bones)*base).xyz),1.);}
`,
"skin.frag":`#version 300 es
precision highp float;
precision highp int;
precision highp sampler3D;
precision highp sampler2DShadow;
in vec3 world,N,rest,tint;
in vec2 texCoord;
flat in float kind;
in vec4 current,prev;
layout(location=0)out vec4 image;
layout(location=1)out vec4 geometry;
layout(location=2)out vec2 velocity;
uniform mat4 shadow;
uniform sampler2DShadow depthTex;
uniform sampler2D buttercup;
uniform sampler3D grain;
uniform vec3 eye,key,lamp;
float sat(float a){return clamp(a,0.,1.);}
float vis(vec3 p,vec3 n){
    vec3 a=(shadow*vec4(p+n*.021,1.)).xyz*.5+.5;
    if(max(abs(a.x-.5),abs(a.y-.5))>.499)return 1.;
    a.z-=.000114+.000283*(1.-sat(dot(n,key)));
    float s=0.;
    for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)s+=texture(depthTex,a+vec3(i,j,0)*.000337);
    return s/9.;
}
void main(){
    vec3 n=normalize(N),v=normalize(eye-world);
    if(dot(n,v)<0.)n=-n;
    vec3 base=tint;
    if(kind<.5)base*=texture(buttercup,texCoord).rgb;
    vec3 cool=normalize(vec3(.41,.67,.73)),soft=normalize(vec3(-.68,.23,-.71));
    float rim=pow(1.-sat(dot(n,v)),3.);
    float shadowed=vis(world,n);
    float keyLight=pow(sat((dot(n,key)+.24)/1.24),1.71)*(.234+.766*shadowed);
    float back=sat(dot(n,cool)),side=sat(dot(n,soft));
    float hemisphere=.67+.33*n.y;
    vec3 diffuse=vec3(.069,.081,.136)*hemisphere+vec3(.179,.179,.196)*side;
    diffuse+=vec3(.578,.656,.939)*keyLight+vec3(.124,.162,.275)*back;
    float softShadow=mix(.6,1.,smoothstep(-.1,1.33,world.y));
    vec3 l=lamp-world;
    diffuse+=vec3(.32,.027,.005)*sat(dot(n,normalize(l)))/(1.+.077*dot(l,l));
    float fuzz=textureLod(grain,rest*vec3(16.2,14.3,16.2),0.).r;
    float grain2=textureLod(grain,rest*vec3(43.,56.,45.),0.).r;
    vec3 rgb=base*diffuse*softShadow;
    if(abs(kind-1.)<.1||kind>3.5){
        // Curved jade irises and ink pupils reflect two shafts of moonlight.
        vec3 r=reflect(-v,n);
        rgb=base*(.496+.77*keyLight+.256*side);
        rgb+=vec3(.267,.337,.431)*(.23*rim+.38*pow(sat(r.y),12.));
        rgb+=vec3(1.,1.27,1.57)*(2.3*pow(sat(dot(r,key)),227.)+.442*pow(sat(dot(r,cool)),133.));
        rgb+=vec3(1.02,.95,.876)*pow(sat(dot(r,normalize(vec3(-.61,.53,-.713)))),379.);
    }else if(kind>2.5){
        rgb*=.49;
    }else{
        float micro=textureLod(grain,rest*vec3(139.,87.,100.),0.).r;
        rgb*=vec3(1.061,.913,.799)*(.873+.143*fuzz+.072*grain2+.046*micro);
        vec3 r=reflect(-v,n);
        float spec=pow(sat(dot(r,key)),26.)*.074*shadowed+pow(sat(dot(r,cool)),17.)*.062;
        rgb+=vec3(.571,.742,.991)*spec*(.61+.91*grain2);
        rgb+=vec3(.144,.226,.383)*rim*(.25+back+.513*keyLight);
        float edge=max(0.,dot(n,normalize(vec3(.828,.331,-.11))));
        rgb+=vec3(.194,.315,.46)*pow(edge,4.)*(.36+1.342*rim)*(.341+.98*grain2);
        float haze=smoothstep(38.,76.,length(eye-world));
        rgb+=haze*(.258+.614*rim)*base*vec3(.634,.437,.21);
        rgb+=base*vec3(.175,.102,.063)*pow(1.-sat(dot(n,v)),1.71)*(.162+side);
    }
    image=vec4(rgb,1.);
    geometry=vec4(n,current.w);
    velocity=clamp(.5*(current.xy/current.w-prev.xy/max(.01,prev.w)),vec2(-.145),vec2(.145));
}
`,
"skin.vert":`#version 300 es
precision highp float;
precision highp int;
precision highp sampler3D;
precision highp sampler2DShadow;

layout(location=0) in vec4 base;
layout(location=1) in vec4 surfaceNormal;
layout(location=2) in vec4 joints;
layout(location=3) in vec4 weights;
layout(location=4) in vec4 paint;
layout(location=5) in vec4 st;
uniform mat4 bones[43], lastBones[43];
uniform vec3 front, pressN, pressX, pressY;
uniform float contact, rimStrength;
mat4 deform(mat4 palette[43]){
    mat4 bone = palette[int(joints.x)]*weights.x;
    if(weights.y>0.)bone+=palette[int(joints.y)]*weights.y;
    if(weights.z>0.)bone+=palette[int(joints.z)]*weights.z;
    if(weights.w>0.)bone+=palette[int(joints.w)]*weights.w;
    return bone;
}
vec3 fit(vec3 p){
    if(contact<.5)return p;
    vec3 delta=p-front;
    float a=dot(delta,pressX),b=dot(delta,pressY),d=dot(delta,pressN);
    if(d< -2.45||d>1.98||abs(a)>2.71||abs(b)>2.36)return p;
    float dx=max(0.,abs(a)-1.36),dy=max(0.,abs(b)-.846);
    float h=sqrt(dx*dx+dy*dy);
    float w=(1.-smoothstep(.0,1.09,h))*smoothstep(-2.45,-1.37,d)*(1.-smoothstep(1.43,1.98,d));
    float k=.5*(d+sqrt(d*d+.0025));
    float surround=rimStrength*exp(-5.*(h-.40)*(h-.40))*smoothstep(.009,.447,h)*smoothstep(-2.45,-.28,d);
    return p-pressN*(k*w-.148*surround)+(pressX*a+pressY*b)*(.049*surround);
}
uniform mat4 viewProj,oldVP;
out vec3 world,N,rest,tint;
out vec2 texCoord;
flat out float kind;
out vec4 current,prev;
void main(){

    mat4 skin = deform(bones);
    vec3 p=(skin*base).xyz;
    world=fit(p);rest=base.xyz;
    N=normalize(transpose(inverse(mat3(skin)))*surfaceNormal.xyz);
    if(contact>.5&&length(world-p)>.000002){
      vec3 u=normalize(cross(N,abs(N.y)<.9?vec3(0,1,0):vec3(1,0,0))),v=cross(N,u);
      vec3 n=cross(fit(p+.003*u)-fit(p-.003*u),fit(p+.003*v)-fit(p-.003*v));
      if(length(n)>1.e-10)N=normalize(n);
    }
    tint=paint.rgb;kind=paint.w;
    texCoord=st.xy;
    gl_Position=current=viewProj*vec4(world,1.);
    prev=oldVP*vec4((deform(lastBones)*base).xyz,1.);
}
`
}
// The VI director and instanced model generator run in WebAssembly. WebGL 2
// renders the shadow, three geometry buffers, volumetric air and film passes.
const canvas=document.querySelector('#screen')
const gl=canvas.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'})
if(!gl?.getExtension('EXT_color_buffer_float')) throw Error('WebGL 2 floating point targets required')
async function bytes(url){
  const r=await fetch(url)
  if(!r.ok) throw Error(url+' '+r.status)
  return r.arrayBuffer()
}
const [module,glb,animation]=await Promise.all([bytes('forge.wasm'),bytes('../cinema/yellow-v4.glb'),bytes('motion.bin')])
const unavailable=()=>8
const {instance:{exports:v}}=await WebAssembly.instantiate(module,{wasi_snapshot_preview1:{
  fd_close:unavailable,fd_prestat_get:unavailable,fd_prestat_dir_name:unavailable,fd_seek:unavailable,
  fd_write:unavailable,poll_oneoff:unavailable,proc_exit(code){throw Error('scene exit '+code)}
}})
v._initialize()
const mem=(p,n)=>new Uint8Array(v.memory.buffer,p,n)
const floats=(p,n)=>new Float32Array(v.memory.buffer,p,n)
mem(v.motion(),animation.byteLength-108).set(new Uint8Array(animation,108))
mem(v.contactData(),108).set(new Uint8Array(animation,0,108))
v.contacts(v.contactData())
function buffer(data,target=gl.ARRAY_BUFFER){
  const b=gl.createBuffer()
  gl.bindBuffer(target,b)
  if(data)gl.bufferData(target,data,gl.STATIC_DRAW)
  return b
}
function attribute(slot,size,stride,offset,divisor=0){
  gl.enableVertexAttribArray(slot)
  gl.vertexAttribPointer(slot,size,gl.FLOAT,false,stride,offset)
  gl.vertexAttribDivisor(slot,divisor)
}
function texture(target=gl.TEXTURE_2D,min=gl.LINEAR,repeat=false){
  const t=gl.createTexture()
  gl.bindTexture(target,t)
  gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,min)
  gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,min===gl.NEAREST?min:gl.LINEAR)
  if(!repeat){
    gl.texParameteri(target,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
    gl.texParameteri(target,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  }
  return t
}
// Both the hand-contact solver and the shaders address the same V4 vertices.
async function actor(){
  const header=new DataView(glb),length=header.getUint32(12,true)
  const file=JSON.parse(new TextDecoder().decode(new Uint8Array(glb,20,length)))
  function view(i){
    const b=file.bufferViews[i]
    return new Uint8Array(glb,length+28+(b.byteOffset||0),b.byteLength)
  }
  function data(i){
    const a=file.accessors[i], b=view(a.bufferView)
    const ArrayType=({5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array})[a.componentType]
    const n=({VEC2:2,VEC3:3,VEC4:4,SCALAR:1})[a.type]
    const x=new ArrayType(glb,b.byteOffset+(a.byteOffset||0),a.count*n)
    return a.normalized?Float32Array.from(x,z=>z/(2**(x.BYTES_PER_ELEMENT*8)-1)):x
  }
  const image=file.images[0]
  const ready=createImageBitmap(new Blob([view(image.bufferView)],{type:image.mimeType}),{colorSpaceConversion:'none'})
  const base=floats(v.vertices(),92079*24),index=new Uint32Array(504072)
  let start=0,cursor=0
  for(const mesh of file.meshes) for(const part of mesh.primitives){
    const geom={}
    for(const [key,num] of Object.entries(part.attributes))geom[key]=data(num)
    const count=geom.POSITION.length/3
    const paint=file.materials[part.material].pbrMetallicRoughness.baseColorFactor||[1,1,1,1]
    const color=geom.COLOR_0,stride=color?.length/count
    for(let i=0;i<count;i++){
      const j=(start+i)*24
      for(let c=0;c<3;c++){
        base[j+c]=geom.POSITION[3*i+c]
        base[j+4+c]=geom.NORMAL[3*i+c]
        base[j+16+c]=paint[c]*(color?color[stride*i+c]:1)
      }
      base[j+3]=1
      base[j+19]=part.material
      for(let c=0;c<4;c++){
        base[j+8+c]=geom.JOINTS_0[i*4+c]
        base[j+12+c]=geom.WEIGHTS_0[i*4+c]
      }
      if(geom.TEXCOORD_0){
        base[j+20]=geom.TEXCOORD_0[i*2]
        base[j+21]=geom.TEXCOORD_0[i*2+1]
      }
    }
    for(const k of data(part.indices))index[cursor++]=start+k
    start+=count
  }
  if(start!==92079||cursor!==index.length)throw Error('V4 mesh mismatch')
  const vao=gl.createVertexArray()
  gl.bindVertexArray(vao);buffer(base)
  for(let i=0;i<6;i++)attribute(i,4,96,i*16)
  buffer(index,gl.ELEMENT_ARRAY_BUFFER)
  gl.bindVertexArray(null)
  const map=await ready
  const skin=texture(gl.TEXTURE_2D,gl.LINEAR_MIPMAP_LINEAR,true)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.SRGB8_ALPHA8,gl.RGBA,gl.UNSIGNED_BYTE,map)
  gl.generateMipmap(gl.TEXTURE_2D);map.close()
  return {vao,skin}
}
function target(w,h,count,depth=false){
  const f=gl.createFramebuffer(),colors=[]
  gl.bindFramebuffer(gl.FRAMEBUFFER,f)
  const attachments=[]
  for(let i=0;i<count;i++){
    colors.push(texture(gl.TEXTURE_2D,i===1?gl.NEAREST:gl.LINEAR))
    gl.texStorage2D(gl.TEXTURE_2D,1,i===2?gl.RG16F:gl.RGBA16F,w,h)
    attachments.push(gl.COLOR_ATTACHMENT0+i)
    gl.framebufferTexture2D(gl.FRAMEBUFFER,attachments[i],gl.TEXTURE_2D,colors[i],0)
  }
  let d
  if(depth){
    d=texture(gl.TEXTURE_2D)
    gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,w,h)
    if(!count){
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL)
      gl.readBuffer(gl.NONE)
    }
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,d,0)
  }
  gl.drawBuffers(count?attachments:[gl.NONE])
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Render target incomplete')
  return {f,w,h,d,colors,dispose(){gl.deleteFramebuffer(f);for(const c of colors)gl.deleteTexture(c);if(d)gl.deleteTexture(d)}}
}
const passes={}
for(const [name,vert,frag] of [['depth','depth','depth'],['cast','silhouette','depth'],['scene','scene','scene'],['skin','skin','skin'],...['air','develop','bloom','finish'].map(k=>[k,'quad',k])]){
  const p=gl.createProgram()
  for(const [key,kind] of [[vert+'.vert',gl.VERTEX_SHADER],[frag+'.frag',gl.FRAGMENT_SHADER]]){
    const s=gl.createShader(kind)
    gl.shaderSource(s,shaderSource[key]);gl.compileShader(s);gl.attachShader(p,s)
  }
  gl.linkProgram(p);passes[name]={p}
}
const hero=await actor()
const clouds=texture(gl.TEXTURE_3D,gl.LINEAR,true)
gl.texImage3D(gl.TEXTURE_3D,0,gl.R8,96,96,96,0,gl.RED,gl.UNSIGNED_BYTE,mem(v.materials(0),96**3))
const metal=texture(gl.TEXTURE_2D,gl.LINEAR_MIPMAP_LINEAR,true)
gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB8,512,512,0,gl.RGB,gl.UNSIGNED_BYTE,mem(v.materials(1),512*512*3))
gl.generateMipmap(gl.TEXTURE_2D)
for(const [name,pass] of Object.entries(passes)){
  const p=pass.p
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(name+': '+gl.getProgramInfoLog(p)+' '+gl.getAttachedShaders(p).map(s=>gl.getShaderInfoLog(s)).join(' '))
  pass.locations={}
  for(let k=0;k<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);k++){
    const u=gl.getActiveUniform(p,k)
    pass.locations[u.name.replace('[0]','')]=gl.getUniformLocation(p,u.name)
  }
}
const depth=target(1024,1024,0,true)
let scene,film,air,bloomA,bloomB,screen,W,H
function resize(){
  const w=Math.max(320,Math.min(960,Math.round(canvas.clientWidth*devicePixelRatio/16)*16))
  if(W===w)return
  for(const t of [scene,film,air,bloomA,bloomB])t?.dispose()
  canvas.width=W=w;canvas.height=H=w*9/16
  scene=target(W,H,3,true);film=target(W,H,1);air=target(Math.round(W/3),Math.round(H/3),1)
  bloomA=target(W/4,H/4,1);bloomB=target(W/4,H/4,1)
  screen={f:null,w:W,h:H}
}
const batches=new Map()
function upload(key,mesh,n,inst,count){
  let b=batches.get(key)
  if(!b){
    const vao=gl.createVertexArray()
    gl.bindVertexArray(vao)

    // Index identical corners once. Hard surface normals stay separated.
    const src=floats(mesh,n*8)
    const unique=new Map(), corners=[], ids=[]
    for(let i=0;i<n*8;i+=8){
      const k=[src[i],src[i+1],src[i+2],src[i+4],src[i+5],src[i+6]]
      const num=k.join(',')
      if(!unique.has(num)){unique.set(num,unique.size);corners.push(...k)}
      ids.push(unique.get(num))
    }
    buffer(new Float32Array(corners));attribute(0,3,24,0);attribute(1,3,24,12)
    buffer(new Uint32Array(ids),gl.ELEMENT_ARRAY_BUFFER)

    const stream=buffer()
    for(let j=0;j<10;j++)attribute(2+j,4,160,j*16,1)
    b={vao,stream,n};batches.set(key,b)
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,b.stream)
  gl.bufferData(gl.ARRAY_BUFFER,mem(inst,count*160),gl.STREAM_DRAW)
  b.count=count
  return b
}
const active=[]
function draw(){
  for(const b of active){
    gl.bindVertexArray(b.vao)
    gl.drawElementsInstanced(gl.TRIANGLES,b.n,gl.UNSIGNED_INT,0,b.count)
  }
}
function quad(){gl.bindVertexArray(null);gl.drawArrays(gl.TRIANGLES,0,3)}
let prior=-1
function frame(t){
  const f=Math.min(1048,Math.floor(t*60+1e-5))
  const count=v.render(f)
  const calls=new Int32Array(v.memory.buffer,v.draws(),count*5)
  active.length=0
  for(let j=0;j<count*5;j+=5)
    active.push(upload(calls[j],calls[j+1],calls[j+2],calls[j+3],calls[j+4]))
  const u=floats(v.params(),216)
  function use(name,target,maps={}){
    const {p,locations:l}=passes[name]
    gl.bindFramebuffer(gl.FRAMEBUFFER,target.f)
    gl.viewport(0,0,target.w,target.h)
    gl.useProgram(p)
    for(const [k,i] of [['viewProj',0],['oldVP',16],['shadow',32]])if(l[k])gl.uniformMatrix4fv(l[k],false,u.subarray(i,i+16))
    if(l.orientation)gl.uniformMatrix3fv(l.orientation,false,[u[48],u[49],u[50],u[52],u[53],u[54],u[56],u[57],u[58]])
    if(l.pixel)gl.uniform2f(l.pixel,1/W,1/H)
    for(const [k,i] of [['eye',64],['key',67],['lamp',70],['frontFoot',73],['rearFoot',76],['leftSole',79],['rightSole',82],['front',101],['pressN',104],['pressX',107],['pressY',110]])if(l[k])gl.uniform3fv(l[k],u.subarray(i,i+3))
    const names=['reach','power','sky','time','focus','fovy','cloudY','fog','shutter','dof','exposure']
    for(let i=0;i<names.length;i++)if(l[names[i]])gl.uniform1f(l[names[i]],u[85+i])
    if(l.count){
      gl.uniform1i(l.count,u[96]);gl.uniform4fv(l.spheres,u.subarray(120,168));gl.uniform4fv(l.media,u.subarray(168,216))
    }
    if(l.bones){
      gl.uniformMatrix4fv(l.bones,false,floats(v.bones(f),688))
      if(l.lastBones)gl.uniformMatrix4fv(l.lastBones,false,floats(v.bones(u[98]?prior:f),688))
      gl.uniform1f(l.contact,u[99]);gl.uniform1f(l.rimStrength,u[100])
    }
    let i=0
    for(const [key,map] of Object.entries(maps)){
      gl.activeTexture(gl.TEXTURE0+i)
      gl.bindTexture(map===clouds?gl.TEXTURE_3D:gl.TEXTURE_2D,map)
      gl.uniform1i(l[key],i++)
    }
    return l
  }
  function drawActor(){
    gl.bindVertexArray(hero.vao)
    gl.drawElements(gl.TRIANGLES,504072,gl.UNSIGNED_INT,0)
  }
  gl.enable(gl.DEPTH_TEST)
  use('depth',depth);gl.clear(gl.DEPTH_BUFFER_BIT);draw()
  if(u[97]){use('cast',depth);drawActor()}
  use('scene',scene,{depthTex:depth.d,metal,grainField:clouds})
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);draw()
  if(u[97]){use('skin',scene,{depthTex:depth.d,buttercup:hero.skin,grain:clouds});drawActor()}
  gl.disable(gl.DEPTH_TEST)
  const [base,geom,motion]=scene.colors
  use('air',air,{geom,clouds,depthTex:depth.d});quad()
  use('develop',film,{base,geom,motion,mist:air.colors[0],clouds});quad()
  gl.uniform2f(use('bloom',bloomA,{base:film.colors[0]}).axis,4/W,0);quad()
  gl.uniform2f(use('bloom',bloomB,{base:bloomA.colors[0]}).axis,0,4/H);quad()
  use('finish',screen,{base:film.colors[0],glow:bloomB.colors[0]});quad()
  prior=f
}
// Upload the high-detail assembly and the skin program before the first combat shot.
resize()
frame(14.45)
await new Promise(requestAnimationFrame)
Reel.mount({duration:1049/60,resize,frame,keys:{j:r=>r.seek(13.5,true)}})
