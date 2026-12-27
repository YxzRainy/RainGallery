import { random } from './math.js';

// Every sound sample is synthesized locally. No audio file or request is used.
export class OceanSound {
  constructor(){this.context=null;this.enabled=false;this.storm=0;}
  async toggle(){
    if(!this.context){
      const AudioContext=window.AudioContext||window.webkitAudioContext;
      if(!AudioContext)throw new Error('当前浏览器不支持 Web Audio。');
      const ctx=this.context=new AudioContext(),rand=random(801);
      const buffer=ctx.createBuffer(2,ctx.sampleRate*8,ctx.sampleRate);
      for(let ch=0;ch<2;ch++){
        const data=buffer.getChannelData(ch);let brown=0;
        for(let i=0;i<data.length;i++){brown=(brown+(rand()*2-1)*.022)/1.022;data[i]=brown*4;}
        // Cross-fade the loop boundary to avoid a click every eight seconds.
        const fade=Math.floor(ctx.sampleRate*.08);
        for(let i=0;i<fade;i++){const t=i/fade;data[i]=data[i]*t+data[data.length-fade+i]*(1-t);}
      }
      const source=ctx.createBufferSource();source.buffer=buffer;source.loop=true;
      const lowpass=ctx.createBiquadFilter();lowpass.type='lowpass';lowpass.frequency.value=900;lowpass.Q.value=.3;this.filter=lowpass;
      const highpass=ctx.createBiquadFilter();highpass.type='highpass';highpass.frequency.value=75;
      const gain=ctx.createGain();gain.gain.value=.36;this.gain=gain;
      const compressor=ctx.createDynamicsCompressor();compressor.threshold.value=-18;compressor.ratio.value=3;
      source.connect(lowpass).connect(highpass).connect(gain).connect(compressor).connect(ctx.destination);
      const swell=ctx.createOscillator();swell.frequency.value=.115;
      const swellDepth=ctx.createGain();swellDepth.gain.value=.13;swell.connect(swellDepth).connect(gain.gain);swell.start();source.start();
    }
    this.enabled=!this.enabled;
    await this.sync();
    return this.enabled;
  }
  async sync(){
    if(!this.context || this.context.state==='closed')return;
    if(this.enabled&&!document.hidden)await this.context.resume();
    else await this.context.suspend();
  }
  update(storm){
    this.storm=storm;if(!this.context||!this.enabled)return;
    this.filter.frequency.setTargetAtTime(850+storm*2100,this.context.currentTime,1);
    this.gain.gain.setTargetAtTime(.36+storm*.19,this.context.currentTime,1);
  }
  async dispose(){if(this.context&&this.context.state!=='closed')await this.context.close();}
}
