import { useEffect, useState } from 'react';
import { motion, useMotionValue, useTransform, useReducedMotion, animate } from 'framer-motion';
import { ChevronDown, Flag, SkipForward } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ReportDialog } from '@/components/moderation/ReportDialog';
import type { Opinion } from '@/types/graph';
import { sliderDifference } from '@/lib/swipe-opinions';
interface Props {
 opinion:Opinion|null; own:boolean; hasOwn:boolean; readOnly:boolean; rating:number|undefined; busy:boolean; composer:boolean;
 onComposer:()=>void; onPost:(text:string)=>Promise<void>; onSave:(value:number)=>Promise<void>;
 onSkip:()=>void; onCollapse:()=>void; onFinished:()=>void;
}
export function SwipeOpinionCard({opinion,own,hasOwn,readOnly,rating,busy,composer,onComposer,onPost,onSave,onSkip,onCollapse,onFinished}:Props){
 const {t}=useTranslation();const reduced=useReducedMotion();const [value,setValue]=useState(rating??5);
 const [text,setText]=useState(own?opinion?.text??'':'');const [report,setReport]=useState(false);const [flying,setFlying]=useState(false);
 const x=useMotionValue(0);const rotate=useTransform(x,[-160,160],[-7,7]);
 const background=useTransform(x,[-140,0,140],['hsl(var(--destructive) / 0.15)','hsl(var(--background) / 0.94)','hsl(var(--primary) / 0.15)']);
 useEffect(()=>{setValue(rating??5);},[rating]);
 const commit=async(v:number)=>{
  if(busy||flying)return;setValue(v);
  if(!hasOwn){onComposer();return;}
  setFlying(true);
  try{await onSave(v);await animate(x,reduced||v===5?0:v>5?-240:240,{type:'spring',stiffness:330,damping:30}).finished;onFinished();}
  catch{await animate(x,0,{type:'spring',stiffness:380,damping:32}).finished;}
  finally{setFlying(false);}
 };
 return <motion.section data-testid="swipe-card" data-tt-help="swipe-card" aria-label={t('swipe.card')} style={{x,rotate:reduced?0:rotate,backgroundColor:background,touchAction:'pan-y'}} initial={reduced?{opacity:0}:{opacity:0,y:14,scale:0.98}} animate={{opacity:1,y:0,scale:1}} transition={{type:'spring',stiffness:380,damping:32}} className="relative max-h-[40dvh] overflow-y-auto rounded-3xl border border-primary/25 p-4 shadow-xl backdrop-blur-xl" drag={!composer&&!own&&!readOnly&&!busy&&!flying&&!!opinion?'x':false} dragConstraints={{left:0,right:0}} dragElastic={0.3} onDragEnd={(_,info)=>{if(Math.abs(info.offset.x)>65)void commit(info.offset.x>0?0:10);}}>
 <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground"><span>{t(composer?'swipe.postFirst':own?'swipe.own':'swipe.card')}</span><div className="flex items-center gap-1">{opinion&&!own&&!composer&&<button aria-label={t('tt.report')} onClick={()=>setReport(true)} className="rounded-full p-2"><Flag size={14}/></button>}<button aria-label={t('swipe.collapse')} onClick={onCollapse} disabled={busy||flying} className="rounded-full p-2"><ChevronDown size={16}/></button></div></div>
 {composer||own?<><p className="mb-2 text-xs text-muted-foreground">{t(composer?'swipe.postExplanation':'swipe.editHint')}</p><Textarea aria-label={t('swipe.opinionText')} value={text} onChange={e=>setText(e.target.value)} maxLength={500} className="h-24 resize-none" disabled={readOnly||busy}/>{!readOnly&&<Button disabled={busy||text.trim().length<10} className="mt-2 w-full rounded-full" onClick={()=>void onPost(text)}>{t(own?'swipe.saveOpinion':'tt.post')}</Button>}</>:<>
 <div className="max-h-[min(100px,13dvh)] min-h-12 overflow-y-auto overscroll-contain px-2 py-1 text-center text-sm leading-relaxed" style={{touchAction:'pan-y'}}>{opinion?.text??t('swipe.caughtUp')}</div>
 {opinion&&!readOnly&&<><div className="mt-4" onPointerDownCapture={()=>{if(!hasOwn)onComposer();}} onKeyDownCapture={()=>{if(!hasOwn)onComposer();}}><Slider aria-label={t('swipe.slider')} min={0} max={10} step={1} value={[10-value]} disabled={busy||flying} onPointerDown={e=>e.stopPropagation()} onValueChange={v=>setValue(sliderDifference(v[0]))} onValueCommit={v=>void commit(sliderDifference(v[0]))}/></div><div className="mt-2 flex justify-between text-[11px] text-muted-foreground"><span>{t('swipe.disagree')}</span><span>{t('swipe.neutral')}</span><span>{t('swipe.agree')}</span></div><p className="mt-1 text-center text-[10px] text-muted-foreground" role="status">{t(busy||flying?'swipe.saving':'swipe.autoRequestHint')}</p></>}
 <button onClick={onSkip} disabled={busy||flying} className="mx-auto mt-2 flex items-center gap-1 rounded-full px-3 py-1 text-xs text-muted-foreground"><SkipForward size={13}/>{t(opinion?'swipe.skip':'swipe.restart')}</button>
 </>}
 {opinion&&<ReportDialog open={report} onOpenChange={setReport} contentId={opinion.id} contentType="Opinion" contentPreview={opinion.text}/>}
 </motion.section>;
}
