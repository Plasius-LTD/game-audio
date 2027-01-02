/** Host-neutral gait event mapping. The host owns committed contact evidence,
 * material classification and movement; no renderer/physics dependency. */
export const GROUND_CONTACT_CUE_CLASSES = Object.freeze(["grass","earth","stone","wood"] as const);
export type GroundContactCueClass = (typeof GROUND_CONTACT_CUE_CLASSES)[number];
export type GroundContactPosition = readonly [number,number,number];

export interface GroundContactSample {
  /** Consecutive committed physical sample sequence, never a UI/timer tick. */
  readonly revision:number;
  readonly committed:boolean;
  readonly position:GroundContactPosition;
  readonly grounded:boolean;
  readonly support?: { readonly point:GroundContactPosition; readonly materialId:string };
}
export interface GroundContactCue {
  readonly id:string;
  readonly revision:number;
  readonly materialId:string;
  readonly cueClass:GroundContactCueClass;
  readonly emitter:GroundContactPosition;
  readonly seed:number;
}
export type GroundContactStatus = "primed"|"stationary"|"accumulating"|"cue"|"stale"|"unavailable"|"discontinuity"|"uncommitted"|"cancelled";
export interface GroundContactOutcome { readonly status:GroundContactStatus; readonly cue?:GroundContactCue }
export interface GroundContactOptions {
  /** Unique among simultaneously authorized playback streams/visits. */
  readonly streamId:string;
  readonly strideMeters:number;
  /** Valid maximum horizontal travel in one committed physical sample. */
  readonly maximumTravelPerSampleMeters:number;
  /** Explicit authored host material→cue map; unknown material is silent. */
  readonly materialCues:Readonly<Record<string,GroundContactCueClass>>;
  readonly signal?:AbortSignal;
}
const id = (value:unknown): value is string => typeof value==="string"&&/^[a-z0-9][a-z0-9._-]{0,47}$/iu.test(value);
const validPosition = (value:unknown): value is GroundContactPosition =>
  Array.isArray(value)&&value.length===3&&value.every(v=>typeof v==="number"&&Number.isFinite(v)&&Math.abs(v)<=1_000_000);
const cueClass = (value:unknown): value is GroundContactCueClass => (GROUND_CONTACT_CUE_CLASSES as readonly unknown[]).includes(value);
function seedFor(text:string):number {
  let hash=0x811c9dc5;
  for(let i=0;i<text.length;i++){hash^=text.charCodeAt(i);hash=Math.imul(hash,0x01000193);}
  return (hash>>>0)||1;
}
const outcome = (status:GroundContactStatus):GroundContactOutcome => Object.freeze({status});

/** Each stream observes authoritative consecutive ground-support samples. A
 * cue is a traveled-distance receipt, not an animation or timer prediction.
 * Airborne, invalid/unknown support, missing revisions or excessive travel
 * clear cadence; replay and cancellation cannot create another event. */
export function createGroundContactCueTracker(options:GroundContactOptions) {
  const {streamId,strideMeters,maximumTravelPerSampleMeters,signal}=options;
  if(!id(streamId)||!Number.isFinite(strideMeters)||strideMeters<.2||strideMeters>3||
    !Number.isFinite(maximumTravelPerSampleMeters)||maximumTravelPerSampleMeters<=0||maximumTravelPerSampleMeters>strideMeters||
    !options.materialCues||typeof options.materialCues!=="object"||Array.isArray(options.materialCues))throw new RangeError("Invalid ground-contact options");
  const entries=Object.entries(options.materialCues);
  if(entries.length<1||entries.length>32||entries.some(([material,klass])=>!id(material)||!cueClass(klass)))throw new RangeError("Invalid ground material cue map");
  const classes=new Map(entries);
  let seen=-1, previous:GroundContactPosition|undefined, traveled=0, cancelled=false;
  function reset(){previous=undefined;traveled=0;}
  function cancel(){cancelled=true;reset();}
  return {
    observe(sample:GroundContactSample):GroundContactOutcome {
      if(cancelled||signal?.aborted){cancel();return outcome("cancelled");}
      if(!sample||sample.committed!==true)return outcome("uncommitted");
      if(!Number.isSafeInteger(sample.revision)||sample.revision<0){reset();return outcome("unavailable");}
      if(sample.revision<=seen)return outcome("stale");
      const gap=seen>=0&&sample.revision!==seen+1;
      seen=sample.revision;
      const support=sample.support;
      const klass=support&&id(support.materialId)?classes.get(support.materialId):undefined;
      if(sample.grounded!==true||!validPosition(sample.position)||!support||!validPosition(support.point)||!klass){
        reset();return outcome("unavailable");
      }
      const next:GroundContactPosition=[...sample.position];
      if(gap){previous=next;traveled=0;return outcome("discontinuity");}
      if(!previous){previous=next;return outcome("primed");}
      const distance=Math.hypot(next[0]-previous[0],next[2]-previous[2]);
      previous=next;
      if(distance>maximumTravelPerSampleMeters+1e-9){traveled=0;return outcome("discontinuity");}
      if(distance<=1e-9){traveled=0;return outcome("stationary");}
      traveled+=distance;
      // A decimal stride reached within rounding precision counts as exactly reached.
      if(traveled+1e-12<strideMeters)return outcome("accumulating");
      traveled=Math.max(0,traveled-strideMeters);
      const eventId="ground-"+streamId+"-"+sample.revision;
      const cue:GroundContactCue=Object.freeze({id:eventId,revision:sample.revision,materialId:support.materialId,
        cueClass:klass,emitter:Object.freeze([...support.point]) as GroundContactPosition,seed:seedFor(eventId)});
      return Object.freeze({status:"cue",cue});
    },
    cancel,
  };
}
