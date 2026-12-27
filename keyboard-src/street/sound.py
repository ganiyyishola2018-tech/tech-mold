import numpy as np
from scipy.io import wavfile
SR=48000;L=26;N=SR*L;t=np.arange(N)/SR;rg=np.random.default_rng(4);TAU=2*np.pi
def noise(lo,hi,sl=0):  # periodic, so the loop has no seam
    f=np.fft.rfftfreq(N,1/SR);S=np.exp(1j*rg.uniform(0,TAU,f.size));S*=1/(1+(lo/np.maximum(f,1e-3))**6)/(1+(f/hi)**6)*np.maximum(f,20)**-sl;x=np.fft.irfft(S,N);return x/np.abs(x).std()/3
def sm(a,b,x): x=np.clip((x-a)/(b-a),0,1);return x*x*(3-2*x)
def bump(c,w): d=(t-c+L/2)%L-L/2;return np.exp(-(d/w)**2)
CLICK,SUCKED,OUT=14.95,16.4,23.3;stops=[2+1.9*i for i in range(7)]
out=1-sm(CLICK+.5,SUCKED,t)+sm(OUT,OUT+1.2,t)          # 1 on the street, 0 inside the page
Lch=np.zeros(N);Rch=np.zeros(N)
def add(x,pan=0,g=1): 
    global Lch,Rch; Lch=Lch+x*g*np.sqrt((1-pan)/2);Rch=Rch+x*g*np.sqrt((1+pan)/2)
# city air, two sides
for s in(-.8,.8): add(noise(40,420,.7),s,.16*(.28+.72*out)); add(noise(300,2600,.8),s,.05*out)
# cars passing on a wet road
for c,w,p,g in((3.4,1.1,-1,.16),(8.9,1.4,1,.2),(13.1,.9,-1,.13),(25.2,1.3,1,.17)):
    e=bump(c,w);d=((t-c+L/2)%L-L/2)/w;x=noise(120,1700,.5)*e+.5*np.sin(TAU*np.cumsum(62-9*np.tanh(d))/SR)*e; add(x*np.sqrt((1+np.tanh(d)*p*.8)/2),.6,g*out);add(x*np.sqrt((1-np.tanh(d)*p*.8)/2),-.6,g*out)
# mains hum of the screens, stronger at each lit sign; the set whines a little
hum=sum(np.sin(TAU*f*t+i)/(i+1) for i,f in enumerate((50,100,200,300,700)))
near=sum(bump(stops[i]+.9,.75)*g for i,g in((0,.8),(3,1),(5,.8),(6,.9)))
add(hum*(.25+near)*out,0,.035);add((np.sin(TAU*9500*t)*.25+noise(3000,9000,.2)*.5)*bump(stops[2]+.9,.6),.2,.035)
def at(c,x,pan=0,g=1):
    i=int(c*SR);b=np.zeros(N);k=min(len(x),N-i);b[i:i+k]=x[:k];add(b,pan,g)
q=lambda d:np.arange(int(d*SR))/SR
# the camera swinging past: air, then a loose sign creaking and ringing
for i,s in enumerate(stops):
    e=bump(s-.18,.27);n=noise(180,1500,.35);add(n*e,(-.5,.5)[i&1],.3)
    x=q(1.1);f=(310,420,265,380,455,290,240)[i];ring=sum(np.sin(TAU*f*r*x)*np.exp(-x*(4+3*j))/(j+1) for j,r in enumerate((1,2.76,5.4,8.9)))
    at(s+.18,ring*np.minimum(1,x*300),(.4,-.4)[i&1],.055)
    x=q(.5);cr=np.sign(np.sin(TAU*np.cumsum(38+30*np.sin(x*7+i))/SR));cr=np.convolve(cr*np.sin(np.pi*x/.5)**2,np.hanning(60)/30,'same');cr=np.diff(cr,prepend=0);at(s+.35,cr/np.abs(cr).max()*np.sin(TAU*900*x+3*np.sin(TAU*60*x)),(-.3,.3)[i&1],.03)
# traffic light relay
for k in range(3):
    for p in(0,.42,.52):
        x=q(.05);at((k+p)*L/3,(rg.normal(size=x.size)*np.exp(-x*220)+np.sin(TAU*1900*x)*np.exp(-x*130)),.15,.09*(1 if (k+p)*L/3<CLICK or (k+p)*L/3>OUT else .12))
# the press, and the whole street going in
x=q(.12);at(CLICK-.04,np.sin(TAU*(170*x-300*x*x))*np.exp(-x*38)+rg.normal(size=x.size)*np.exp(-x*400)*.5,0,.5)
x=q(1.5);u=x/1.5;w=u**2.2;sw=np.sin(TAU*np.cumsum(60+900*u**3)/SR)*w*.35+rg.normal(size=x.size)*0
at(CLICK,sw*np.minimum(1,(1.5-x)*30),0,.32);add(noise(250,5200,.3)*np.where((t>CLICK)&(t<SUCKED+.03),((t-CLICK)/1.45)**2.4,0),0,.55)
x=q(1.4);at(SUCKED,np.sin(TAU*(46*x+22*(1-np.exp(-x*9))/9*4))*np.exp(-x*3.4),0,.6)
# inside: a warm soft chord, paper-like moves as the page scrolls, drops under the cursor
ins=sm(SUCKED-.1,SUCKED+.9,t)*(1-sm(OUT-.5,OUT+.3,t))
for j,f in enumerate((110,164.81,220,277.18,329.63)): add(np.sin(TAU*f*t+.7*np.sin(TAU*.23*t+j))*(1+.3*np.sin(TAU*.31*t+j))*ins,(-.6,.3,0,.6,-.3)[j],.035/(1+j*.25))
SB,SE=SUCKED+.37,OUT-.3
for k in range(4): add(noise(500,4200,.4)*bump(SB+(k+.45)*(SE-SB)/4,.24)*ins,(-.3,.3)[k&1],.13)
for k,c in enumerate((16.9,17.6,18.4,19.2,20.1,20.9,21.7,22.4)):
    x=q(.35);fq=520+(k*7%5)*95;at(c,np.sin(TAU*np.cumsum(fq*(1+.9*x/.35))/SR)*np.exp(-x*17)*np.minimum(1,x*400),(-.5,.4,0,.6)[k&3],.06)
# and out again
add(noise(200,4200,.35)*np.where((t>OUT-.05)&(t<OUT+1.6),np.exp(-np.abs(t-OUT-.1)*2.6),0),0,.42)
x=q(1);at(OUT,np.sin(TAU*(70*x-18*x*x))*np.exp(-x*5),0,.4)
fd=np.minimum(1,np.minimum(t,L-t)*120);Lch*=fd;Rch*=fd
y=np.stack([Lch,Rch],1);y=np.tanh(y*1.5);y=y/np.abs(y).max()*.8;print('rms dB',20*np.log10(y.std()),'seam',np.abs(y[0]-y[-1]).max());[print(i,round(20*np.log10(y[i*SR:(i+2)*SR].std()),1),end=' ') for i in range(0,26,2)]
wavfile.write('street.wav',SR,(y*32767).astype(np.int16))
