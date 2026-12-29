// Fotostudio und Zeichen: Glas und Gold wie das Kontor-Zeichen, darin der Brief mit dem Siegel.
export const GEMEINSAM = `#version 300 es
precision highp float;
out vec4 aus;
uniform float t; uniform vec2 res; uniform vec2 maus; uniform float mode,glanz;
#define HIMMEL (mode>.5&&mode<1.5)
#define HELL (mode>1.5&&mode<2.5)
#define NACHT (mode>2.5)
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
/* Fotostudio aus Lichtflächen: das, was Metall und Glas spiegeln */
vec3 studio(vec3 d,float rau){
  float w=.03+rau*.35; vec3 c=mix(vec3(.05,.035,.09),vec3(.20,.16,.30),smoothstep(-.6,.9,d.y));
  c+=vec3(.95,.93,.92)*smoothstep(.1,1.,d.z)*smoothstep(-.75,.55,d.y)*.95; if(HELL)c=c*.75+mix(vec3(.42,.38,.40),vec3(1.05,1.02,1.03),smoothstep(-.6,.5,d.y))*.55;
  if(HIMMEL)c=mix(vec3(.20,.20,.15),vec3(.50,.62,.84),smoothstep(-.12-rau,.12+rau,d.y));
  float a=atan(d.x,d.z);
  float oben=smoothstep(.42-w,.42+w,d.y)*(1.-smoothstep(.86-w,.86+w,d.y));
  c+=vec3(2.3,2.2,2.1)*oben*smoothstep(1.15+w,1.15-w,abs(a+.45));
  c+=vec3(1.9,1.8,2.2)*smoothstep(.13+w,.13-w,abs(a-1.05))*smoothstep(.75+w,.75-w,abs(d.y));
  c+=vec3(.9,.55,1.7)*smoothstep(.10+w,.10-w,abs(a+1.55))*smoothstep(.7+w,.7-w,abs(d.y));
  if(glanz!=0.)c+=vec3(5.2,4.9,5.6)*smoothstep(.16+w,0.,abs(a+d.y*.5-glanz))*smoothstep(-.7,.2,d.z);
  c+=vec3(.55,.42,.32)*smoothstep(-.35+w,-.35-w,d.y)*.7;
  return c;}
vec3 film(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
/* Schwarzes Loch: Lichtstrahlen werden wirklich gebogen, die Scheibe dreht sich */
vec4 singularitaet(vec2 uv,float zeit){
  float ne=.20; vec3 ro=vec3(0.,9.*sin(ne),-9.*cos(ne)); vec3 vor=normalize(-ro),re=vec3(1,0,0),ob=cross(vor,re); float ro2=.18; uv=mat2(cos(ro2),sin(ro2),-sin(ro2),cos(ro2))*uv;
  vec3 v=normalize(vor*1.25+re*uv.x+ob*uv.y),p=ro; vec3 hv=cross(p,v); float h=dot(hv,hv); vec3 c=vec3(0.); float a=0.,nah=99.; int quer=0;
  for(int i=0;i<150;i++){ float r=length(p); if(r<1.){a=1.;break;} if(r>13.&&dot(p,v)>0.)break; nah=min(nah,r); float dt=clamp(r*.085,.03,.9); v+=-1.5*h*p/pow(r,5.)*dt; vec3 n=p+v*dt;
    if(p.y*n.y<0.&&++quer<3){ vec3 x=mix(p,n,p.y/(p.y-n.y)); float d=length(x.xz); if(d>2.3&&d<7.2){ float w=atan(x.z,x.x)+zeit*7./pow(d,1.5); float g=.45+.85*fbm(vec2(d*3.2,3.*cos(w)+9.))*fbm(vec2(d*9.,3.*sin(w)+4.))*2.6;
        float dop=1.+.62*x.x/d; float t2=smoothstep(2.3,6.6,d); vec3 f=mix(vec3(1.7,1.25,.85),mix(vec3(1.15,.45,1.7),vec3(.28,.10,.85),t2),smoothstep(0.,.42,t2)); float st=smoothstep(2.3,2.6,d)*smoothstep(7.2,4.4,d);
        c+=(1.-a)*f*g*st*dop*dop*1.25; a+=(1.-a)*st*.72; } }
    p=n; }
  c+=vec3(1.3,1.1,1.6)*exp(-abs(nah-1.5)*22.)*.7*(1.-a*.6); return vec4(c,a);}
`;
export const ZEICHEN = `uniform vec2 dreh;
float strecke(vec2 p,vec2 a,vec2 b){vec2 q=p-a,s=b-a;return length(q-s*clamp(dot(q,s)/dot(s,s),0.,1.));}
float zug(vec3 p,float d2,float z,float h,float r){vec2 w=vec2(d2+r,abs(p.z-z)-h+r);return min(max(w.x,w.y),0.)+length(max(w,0.))-r;}
vec2 k2(vec2 p){return vec2(p.x-32.,32.-p.y)/30.;}
vec2 karte(vec3 p){
  if(p.z<0.)p.xz=-p.xz; /* Rückseite trägt dasselbe Zeichen */
  vec3 q=abs(p)-vec3(1.,1.,.17)+vec3(.42,.42,.0); float t2=length(max(q.xy,0.))-.42; vec2 w=vec2(t2+.09,abs(p.z)-.17+.09); float tafel=min(max(w.x,w.y),0.)+length(max(w,0.))-.09;
  /* Brief aus Papier: Blatt, zwei Seitenlaschen, Unterlasche, Klappe */
  vec2 a=abs(p.xy)-vec2(.66,.45)+.07; float blatt=zug(p,length(max(a,0.))+min(max(a.x,a.y),0.)-.07,.24,.05,.03);
  float innen=max(abs(p.x)-.655,abs(p.y)-.445);
  float unten=zug(p,max(innen,(p.y+.45)*.80-(.66-abs(p.x))*.55+.02),.30,.022,.016);
  float klappe=zug(p,max(innen,-(p.y+.075)*.80+abs(p.x)*.62-.0),.335,.026,.02);
  /* Siegel aus Gold mit unruhigem Rand, darin das K */
  vec2 m=p.xy-vec2(0.,-.045); float w2=atan(m.y,m.x), rs=.232+.012*sin(w2*5.+.6)+.008*sin(w2*9.+2.);
  float siegel=zug(p,(length(m)-rs)*.92,.40,.050,.035), mulde=zug(p,length(m)-.158,.455,.022,.012); siegel=max(siegel,-mulde);
  vec2 q2=m*4.55; float kk=min(min(strecke(q2,vec2(-.27,.5),vec2(-.27,-.5)),strecke(q2,vec2(.34,.5),vec2(-.2,-.04))),strecke(q2,vec2(-.02,.12),vec2(.36,-.5)));
  float kz=zug(p,kk/4.55-.022,.445,.026,.010);
  vec2 r=vec2(tafel,1.); float papier=min(blatt,min(unten,klappe)); if(papier<r.x)r=vec2(papier,4.); if(siegel<r.x)r=vec2(siegel,3.); if(kz<r.x)r=vec2(kz,3.); return r;}
vec3 norm(vec3 p){vec2 e=vec2(.0012,-.0012);return normalize(e.xyy*karte(p+e.xyy).x+e.yyx*karte(p+e.yyx).x+e.yxy*karte(p+e.yxy).x+e.xxx*karte(p+e.xxx).x);}
mat3 R;
vec3 stoff(vec3 p,vec3 n,vec3 d,float m,bool tief){
  float fr=pow(1.-max(dot(n,-d),0.),5.); vec3 r=reflect(d,n);
  float ao=clamp(karte(p+n*.09).x/.09,0.,1.)*.6+.4*clamp(karte(p+n*.25).x/.25,0.,1.);
  vec3 L=R*normalize(vec3(-.5,.75,.8)); float sh=1.,s=.03; for(int i=0;i<18;i++){float h=karte(p+n*.01+L*s).x;sh=min(sh,9.*h/s);s+=clamp(h,.02,.12);if(sh<.01||s>1.2)break;} sh=clamp(sh,0.,1.);
  vec3 rw=r*R;
  if(m<1.5){ /* farbiges Glas: Tiefe, innere Lichtkante, klare Oberfläche */
    vec3 rf=refract(d,n,.67); vec3 pi=p+rf*.30; float lin=.5+.5*sin(pi.x*2.2-pi.y*3.1+.6); float kante=smoothstep(.62,1.02,max(abs(p.x),abs(p.y)));
    vec3 b=mix(vec3(.045,.010,.17),vec3(.30,.085,.78),clamp(.5+pi.y*.38-pi.x*.18+.18*lin,0.,1.)); b+=vec3(.42,.28,.85)*kante*.38*(.4+.6*smoothstep(-1.,1.,-p.y+p.x));
    return b*(.28+.72*sh)*ao+studio(rw,.02)*(.045+.95*fr)*mix(.6,1.,ao);}
  if(m>3.5){ /* Papier: matt, warm, mit weichem Schatten */ float l=max(dot(n,L),0.)*sh; vec3 pa=vec3(.93,.90,.985); return pa*(.30+.20*n.y+.78*l)*mix(.38,1.,ao)+vec3(.55,.40,.95)*fr*.35; }
  vec3 f=m<2.5?vec3(.95,.95,.98):vec3(1.,.71,.29); float rau=m<2.5?.13:.07;
  vec3 sp=studio(rw,rau); return (sp*mix(f,vec3(1.),fr)*1.05+f*.05)*mix(.45,1.,ao)*mix(.72,1.,sh);}
void main(){
  vec3 col=vec3(0.); float al=0.;
  float cx=cos(dreh.y),sx=sin(dreh.y),cy=cos(dreh.x),sy=sin(dreh.x);
  R=mat3(1,0,0,0,cx,-sx,0,sx,cx)*mat3(cy,0,sy,0,1,0,-sy,0,cy); R=transpose(R);
  for(int a=0;a<2;a++){ vec2 o=(a==0?vec2(-.25,.25):vec2(.25,-.25)); vec2 uv=(gl_FragCoord.xy+o-.5*res)/res.y*2.;
    vec3 ro=R*vec3(0,0,5.2),rd=R*normalize(vec3(uv*.285,-1.)); float s=3.4; vec2 h=vec2(1.);
    for(int i=0;i<72;i++){h=karte(ro+rd*s);if(h.x<.0008||s>7.)break;s+=h.x*.92;}
    if(s<7.&&h.x<.01){ vec3 p=ro+rd*s,n=norm(p);
      if(h.y>1.5&&h.y<3.5){ /* gebürstetes Metall: feine Riefen kippen die Oberfläche */ float st=ns(vec2(p.x*7.+p.y*3.,(p.y-p.x*.3)*230.))-.5; n=normalize(n+vec3(0,st*(h.y<2.5?.07:.035),0)); }
      vec3 c=stoff(p,n,rd,h.y,false); vec3 r=reflect(rd,n); float s2=.02; vec2 g=vec2(1.); for(int i=0;i<26;i++){g=karte(p+n*.004+r*s2);if(g.x<.002||s2>1.8)break;s2+=g.x;}
      if(g.x<.004&&s2<1.8){vec3 p2=p+n*.004+r*s2; vec3 c2=stoff(p2,norm(p2),r,g.y,true); float kr=h.y>3.5?.02:h.y<1.5?.07+.9*pow(1.-max(dot(n,-rd),0.),5.):.8; c=mix(c,c2*(h.y>2.5?vec3(1.,.71,.29):vec3(.95)),kr);}
      col+=film(c); al+=1.; } }
  col*=.5; al*=.5; aus=vec4(pow(col,vec3(.9)),al);
}
`;
