import { GROUND_CONTACT_CUE_CLASSES, type GroundContactCueClass } from "./ground-contact.js";
const SAMPLE_RATE=24000;
const PROFILE={
  grass:{duration:.15,attack:.008,decay:35,smooth:.10,body:.08,grit:.12},
  earth:{duration:.13,attack:.004,decay:43,smooth:.20,body:.16,grit:.32},
  stone:{duration:.10,attack:.001,decay:62,smooth:.40,body:.19,grit:.46},
  wood:{duration:.16,attack:.002,decay:38,smooth:.28,body:.29,grit:.24},
} as const;

/** Original procedural single-shot non-musical contact SFX. No samples,
 * melody, provider, I/O or platform audio dependency. A seeded filtered
 * noise impulse + short decaying impact/grit, rendered mono PCM16 at 24kHz. */
export function createGroundContactCueWave(kind:GroundContactCueClass,seed:number):Uint8Array {
  if(!(GROUND_CONTACT_CUE_CLASSES as readonly unknown[]).includes(kind)||!Number.isInteger(seed)||seed<1||seed>0xffffffff)throw new RangeError("Invalid ground cue seed or class");
  const profile=PROFILE[kind],count=Math.round(profile.duration*SAMPLE_RATE);
  const bytes=new Uint8Array(44+count*2),view=new DataView(bytes.buffer);
  const tag=(offset:number,text:string)=>{for(let i=0;i<text.length;i++)bytes[offset+i]=text.charCodeAt(i);};
  tag(0,"RIFF");view.setUint32(4,bytes.length-8,true);tag(8,"WAVE");tag(12,"fmt ");
  view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);
  view.setUint32(24,SAMPLE_RATE,true);view.setUint32(28,SAMPLE_RATE*2,true);view.setUint16(32,2,true);view.setUint16(34,16,true);
  tag(36,"data");view.setUint32(40,count*2,true);
  let rng=seed|0,slow=0,fast=0,body=0,grit=0;
  const noise=()=>{rng^=rng<<13;rng^=rng>>>17;rng^=rng<<5;return (rng>>>0)/0x7fffffff-1;};
  for(let i=0;i<count;i++){
    const t=i/SAMPLE_RATE,n=noise();
    slow+=(n-slow)*profile.smooth;fast+=(n-fast)*.52;
    body+=(n-body)*.018;
    grit*=.75;
    if((i%29)===0)grit+=noise()*profile.grit;
    const transient=(n-fast)*.32+(fast-slow)*.6+slow*.28+body*profile.body+grit;
    const attack=Math.min(1,t/profile.attack),decay=Math.exp(-profile.decay*t);
    const tail=Math.min(1,(count-i-1)/64);
    const value=transient*attack*decay*tail*.78;
    view.setInt16(44+i*2,Math.round(Math.max(-.95,Math.min(.95,value))*32767),true);
  }
  return bytes;
}
