import { describe, expect, it } from "vitest";
import { createHash } from "node:crypto";
import { createGroundContactCueTracker, createGroundContactCueWave, type GroundContactSample, type GroundContactCueClass } from "../src/index.js";

const materialCues = { grass: "grass", road: "earth", stone: "stone", timber: "wood" } as const;
const position = (x:number,y=0,z=0) => [x,y,z] as const;
const sample = (revision:number,x:number,materialId="road",grounded=true):GroundContactSample=>({
  revision, committed:true, position:position(x,1.2), grounded,
  ...(grounded ? {support:{point:position(x),materialId}} : {}),
});
const tracker = ()=>createGroundContactCueTracker({streamId:"local-avatar",strideMeters:.6,maximumTravelPerSampleMeters:.3,materialCues});
describe("committed ground contact audio",()=>{
  it("accumulates actual horizontal grounded displacement, assigns material and stable anchor once",()=>{
    const t=tracker();
    expect(t.observe(sample(0,0)).status).toBe("primed");
    expect(t.observe(sample(1,.2)).cue).toBeUndefined();
    expect(t.observe(sample(2,.4)).cue).toBeUndefined();
    const hit=t.observe(sample(3,.61,"grass"));
    expect(hit.status).toBe("cue");
    expect(hit.cue).toMatchObject({id:"ground-local-avatar-3",revision:3,materialId:"grass",cueClass:"grass",emitter:position(.61)});
    expect(hit.cue?.seed).toBeGreaterThan(0);
    expect(Object.isFrozen(hit.cue?.emitter)).toBe(true);
    expect(t.observe(sample(3,.61,"grass")).status).toBe("stale");
    expect(t.observe(sample(2,.4)).status).toBe("stale");
    expect(t.observe(sample(4,.61)).cue).toBeUndefined();
    const replay=tracker();[sample(0,0),sample(1,.2),sample(2,.4)].forEach(v=>replay.observe(v));
    expect(replay.observe(sample(3,.61,"grass"))).toEqual(hit);
  });
  it("never treats speculative, airborne, missing, unknown, idle, revision gaps or teleport as taps",()=>{
    const t=tracker();
    t.observe(sample(0,0));
    expect(t.observe({...sample(10,.2),committed:false}).status).toBe("uncommitted");
    t.observe(sample(1,.2));
    t.observe(sample(2,.4,"road",false));
    expect(t.observe(sample(3,.6)).status).toBe("primed"); // landing itself is not a step
    expect(t.observe(sample(4,.8)).cue).toBeUndefined();
    expect(t.observe(sample(5,1,"not-admitted")).status).toBe("unavailable");
    expect(t.observe(sample(6,1.2)).status).toBe("primed");
    expect(t.observe({...sample(7,1.4),support:undefined}).status).toBe("unavailable");
    expect(t.observe(sample(8,1.6)).status).toBe("primed");
    expect(t.observe(sample(12,1.8)).status).toBe("discontinuity"); // no unseen travel
    expect(t.observe(sample(13,9)).status).toBe("discontinuity");
    expect(t.observe(sample(14,9)).status).toBe("stationary");
    expect(t.observe({...sample(15,9),position:position(9,2.8)}).status).toBe("stationary");
    expect(t.observe(sample(16,9.2)).cue).toBeUndefined();
    expect(t.observe(sample(17,9.4)).cue).toBeUndefined();
    expect(t.observe(sample(18,9.6,"stone")).cue?.cueClass).toBe("stone");
  });
  it("rejects malformed facts without resurrecting older or canceled effects and copies host options",()=>{
    const mapping:Record<string,GroundContactCueClass>={road:"earth"};
    const signal=new AbortController();
    const t=createGroundContactCueTracker({streamId:"test",strideMeters:.4,maximumTravelPerSampleMeters:.25,materialCues:mapping,signal:signal.signal});
    mapping.road="stone";
    t.observe(sample(0,0));
    t.observe(sample(1,.2));expect(t.observe(sample(2,.41)).cue?.cueClass).toBe("earth");
    expect(t.observe({...sample(3,.5),position:position(NaN)}).status).toBe("unavailable");
    expect(t.observe(sample(3,.5)).status).toBe("stale");
    expect(t.observe(sample(-1,0)).status).toBe("unavailable");
    signal.abort();expect(t.observe(sample(4,.7)).status).toBe("cancelled");
    const stopped=tracker();stopped.cancel();expect(stopped.observe(sample(0,0)).status).toBe("cancelled");
    for(const options of [
      {streamId:""}, {strideMeters:0}, {maximumTravelPerSampleMeters:2},
      {materialCues:{bad:"wrong" as GroundContactCueClass}}, {materialCues:{}},
    ])expect(()=>createGroundContactCueTracker({streamId:"test",strideMeters:.4,maximumTravelPerSampleMeters:.25,materialCues,...options})).toThrow();
  });
  it("renders distinct seeded original non-musical transient PCM WAVs with bounded decay",()=>{
    const digests=new Set<string>();
    for(const kind of ["grass","earth","stone","wood"] as const){
      const bytes=createGroundContactCueWave(kind,4085),again=createGroundContactCueWave(kind,4085),other=createGroundContactCueWave(kind,4086);
      expect(bytes).toEqual(again);expect(bytes).not.toEqual(other);
      const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
      expect(String.fromCharCode(...bytes.slice(0,4))).toBe("RIFF");
      expect(view.getUint32(4,true)).toBe(bytes.length-8);
      expect(view.getUint32(24,true)).toBe(24000);
      expect(view.getUint16(22,true)).toBe(1);expect(view.getUint16(34,true)).toBe(16);
      expect(view.getUint32(40,true)).toBe(bytes.length-44);
      const n=(bytes.length-44)/2;
      expect(n).toBeGreaterThan(1000);expect(n).toBeLessThan(6000);
      let peak=0,tail=0;
      for(let i=0;i<n;i++){const value=Math.abs(view.getInt16(44+i*2,true));peak=Math.max(peak,value);if(i>=n-12)tail=Math.max(tail,value);}
      expect(peak).toBeGreaterThan(500);expect(peak).toBeLessThan(32767);expect(tail).toBeLessThan(10);
      digests.add(createHash("sha256").update(bytes).digest("hex"));
    }
    expect(digests.size).toBe(4);
    expect(()=>createGroundContactCueWave("earth",0)).toThrow();
    expect(()=>createGroundContactCueWave("grass",Number.NaN)).toThrow();
    expect(()=>createGroundContactCueWave("music" as GroundContactCueClass,1)).toThrow();
  });
});
