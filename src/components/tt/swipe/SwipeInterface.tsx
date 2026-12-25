import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Sparkles } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { joinEvent } from '@/lib/event-join';
import { getClientIP } from '@/hooks/useClientIP';
import { useSwipeData } from '@/hooks/useSwipeData';
import { opinionQueue, swipeSide, type SwipeSide } from '@/lib/swipe-opinions';
import type { Opinion, GraphNode } from '@/types/graph';
import type { TTChatListItem, TTSideTabsHandle } from '../panels/types';
import { SwipeOpinionCard } from './SwipeOpinionCard';
import { SwipeChatPanel, type PublicSwipeChat } from './SwipeChatPanel';

interface Props {
 slug:string; topicId:string; own:string|null; opinions:Opinion[]; chats:TTChatListItem[];
 selected:GraphNode|null; onSelect:(node:GraphNode|null)=>void; readOnly:boolean;
 onGraphActive:(active:boolean)=>void; onChatActive:(id:string|null)=>void;
 onCardHeight:(height:number)=>void; onPanelOpen:()=>void;
}
/** Event-local presentation only; all conversation writes go through the shared server transaction. */
export const SwipeInterface = forwardRef<TTSideTabsHandle,Props>(function SwipeInterface({slug,topicId,own,opinions,chats,selected,onSelect,readOnly,onGraphActive,onChatActive,onCardHeight,onPanelOpen},ref){
 const {t,i18n}=useTranslation(); const qc=useQueryClient(); const reduced=useReducedMotion();
 const data=useSwipeData(topicId,own);
 const [tab,setTab]=useState<'graph'|SwipeSide>('graph');
 const [collapsed,setCollapsed]=useState(false); const [composer,setComposer]=useState(false);
 const [skipped,setSkipped]=useState(new Set<string>()); const [chat,setChat]=useState<string|null>(null);
 const [publicPair,setPublicPair]=useState<PublicSwipeChat|null>(null);
 const [flight,setFlight]=useState<SwipeSide|null>(null); const [error,setError]=useState(false);
 const [currentId,setCurrentId]=useState<string|null>(null); const seed=useRef(Math.floor(Math.random()*0x7fffffff));
 const cardRef=useRef<HTMLDivElement>(null); const lock=useRef(false);
 const excluded=useMemo(()=>new Set([...(data.eligibility?.excluded??[]),...opinions.filter(o=>o.authorId&&data.eligibility?.blocked.has(o.authorId)).map(o=>o.id)]),[opinions,data.eligibility]);
 const queue=useMemo(()=>opinionQueue(opinions,own,data.ratings,excluded,skipped,data.eligibility?.counts??new Map(),seed.current),[opinions,own,data.ratings,excluded,skipped,data.eligibility]);
 const opinion=selected?.opinion??opinions.find(o=>o.id===currentId)??queue[0]??null;
 useEffect(()=>{if(!currentId&&queue[0])setCurrentId(queue[0].id);},[queue,currentId]);
 useEffect(()=>{setCurrentId(null);setSkipped(new Set());setComposer(false);onSelect(null);},[topicId]);
 useEffect(()=>{onGraphActive(tab==='graph');},[tab,onGraphActive]);
 useEffect(()=>{onChatActive(tab==='graph'?null:chat);},[tab,chat,onChatActive]);
 useEffect(()=>{const el=cardRef.current;if(!el||tab!=='graph'){onCardHeight(0);return;}const measure=()=>onCardHeight(el.getBoundingClientRect().height+16);measure();const observer=new ResizeObserver(measure);observer.observe(el);return()=>observer.disconnect();},[tab,collapsed,opinion?.id,composer,onCardHeight]);
 const openChat=(id:string)=>{setChat(id);setPublicPair(null);const r=data.requests.find(r=>r.requester_opinion_id===id||r.target_opinion_id===id);setTab(swipeSide(data.ratings.get(id)??r?.swipe_difference??5)??'left');setCollapsed(true);onPanelOpen();};
 useImperativeHandle(ref,()=>({openChat,openReadOnlyChat:(a,b)=>{const found=data.publicChats.find(c=>(c.opinion_a_id===a&&c.opinion_b_id===b)||(c.opinion_a_id===b&&c.opinion_b_id===a));if(found){setPublicPair(found);setChat(null);setTab(swipeSide(found.difference)??'left');onPanelOpen();}},openPanel:()=>{setTab('left');onPanelOpen();}}));
 useEffect(()=>{if(selected){setTab('graph');setCollapsed(false);setComposer(false);setError(false);}},[selected]);
 const refresh=async()=>{await Promise.all(['swipeRequests','swipePublic','myOpinionRatings','ttChats','topic','tt-own-opinion','myOpinionForTopic'].map(key=>qc.invalidateQueries({queryKey:[key,topicId]})));};
 const save=useMutation({mutationFn:async({id,value}:{id:string;value:number})=>{
  const {data:response,error}=await supabase.functions.invoke('swipe-introduction',{body:{slug,target:id,difference:value,language:i18n.language.startsWith('de')?'de':'en'}});
  if(error||!response||response.error)throw new Error('swipe_failed');
 },onSuccess:async(_,v)=>{qc.setQueryData(['myOpinionRatings',topicId,own,0],new Map(data.ratings).set(v.id,v.value));await refresh();}});
 const post=useMutation({mutationFn:async(text:string)=>{
  if(readOnly||text.trim().length<10)throw new Error('invalid_opinion');
  const result=await joinEvent(slug,i18n.language.startsWith('de')?'de':'en');
  if(result.status!=='ok')throw new Error('join_failed');
  if(opinion?.id===own){const {data:rows,error}=await supabase.from('opinions').update({text:text.trim()}).eq('id',own).select('id');if(error||!rows?.length)throw new Error('edit_failed');}
  else {const {error}=await supabase.rpc('submit_opinion',{_topic_id:topicId,_text:text.trim(),_ip_address:await getClientIP()});if(error)throw error;}
 },onSuccess:async()=>{setComposer(false);if(selected?.id===own)onSelect(null);await refresh();void qc.invalidateQueries({queryKey:['is-verified']});toast.success(t('tt.opinionPosted'));}});
 const act=useMutation({mutationFn:async({id,action}:{id:string;action:'accept'|'decline'|'cancel'})=>{const {error}=await supabase.rpc('swipe_request_action',{p_request:id,p_action:action});if(error)throw error;},onSuccess:refresh});
 const commit=async(value:number)=>{
  if(!opinion||readOnly||lock.current)return;
  if(!own){setComposer(true);return;}
  lock.current=true;setError(false);
  try{await save.mutateAsync({id:opinion.id,value});setFlight(swipeSide(value));}
  catch{setError(true);toast.error(t('swipe.saveFailed'));throw new Error('swipe_failed');}
  finally{lock.current=false;}
 };
 const advance=()=>{setFlight(null);setCurrentId(null);onSelect(null);};
 const skip=()=>{if(opinion){setSkipped(prev=>{const next=new Set(prev);next.delete(opinion.id);next.add(opinion.id);return next;});}advance();};
 const counts=(side:SwipeSide)=>new Set([...data.ratings.keys(),...data.requests.flatMap(r=>[r.requester_opinion_id,r.target_opinion_id]).filter(id=>id!==own)]).size&&[...new Set([...data.ratings.keys(),...data.requests.flatMap(r=>[r.requester_opinion_id,r.target_opinion_id]).filter(id=>id!==own)])].filter(id=>{const r=data.requests.find(r=>r.requester_opinion_id===id||r.target_opinion_id===id);return swipeSide(data.ratings.get(id)??r?.swipe_difference??5)===side;}).length;
 return <>
 {tab==='graph'&&<div ref={cardRef} className="absolute inset-x-3 bottom-[calc(88px+env(safe-area-inset-bottom))] z-30">
  {collapsed?<button data-tt-help="swipe-card" onClick={()=>setCollapsed(false)} className="mx-auto flex items-center gap-2 rounded-full border border-primary/30 bg-background/90 px-5 py-3 text-sm shadow-lg"><Sparkles size={16}/>{t('swipe.restore')}</button>:<>
   {data.error&&<p role="alert" className="mb-1 rounded-xl bg-background p-2 text-center text-xs text-destructive">{t('swipe.loadFailed')}</p>}
   {error&&<p role="alert" className="mb-1 rounded-xl bg-background p-2 text-center text-xs text-destructive">{t('swipe.saveFailed')}</p>}
   <SwipeOpinionCard key={opinion?.id??'empty'} opinion={opinion} own={!!own&&opinion?.id===own} hasOwn={!!own} readOnly={readOnly} rating={opinion?data.ratings.get(opinion.id):undefined} busy={save.isPending||post.isPending||data.loading} composer={composer} onComposer={()=>setComposer(true)} onPost={async text=>{try{await post.mutateAsync(text);}catch{toast.error(t('tt.opinionFailed'));}}} onSave={commit} onSkip={skip} onCollapse={()=>{setCollapsed(true);setComposer(false);}} onFinished={advance}/>
  </>}
 </div>}
 {(['left','right'] as const).map(side=><div key={side} className={tab===side?'contents':'hidden'}><SwipeChatPanel side={side} own={own} opinions={opinions} ratings={data.ratings} requests={data.requests} publicChats={data.publicChats} chats={chats} selected={tab===side?chat:null} onSelected={id=>{setChat(id);setPublicPair(null);}} publicSelected={tab===side?publicPair:null} onPublicSelected={setPublicPair} onAction={async(id,action)=>{try{await act.mutateAsync({id,action});}catch{toast.error(t('swipe.actionFailed'));}}} readOnly={readOnly}/></div>)}
 <nav aria-label={t('swipe.navigation')} className="absolute inset-x-0 bottom-0 z-40 flex items-end justify-between border-t border-border/30 bg-background/90 px-6 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] backdrop-blur-xl">
  {(['left','graph','right'] as const).map(side=>side==='graph'?<motion.button key={side} data-tt-help="graph-tab" aria-label={t('tt.graph')} aria-pressed={tab==='graph'} whileTap={reduced?undefined:{scale:0.9}} onClick={()=>{setTab('graph');setChat(null);setPublicPair(null);}} className="relative -mt-6 flex h-14 w-14 items-center justify-center rounded-full border border-primary/50 bg-background text-primary shadow-[0_0_24px_hsl(var(--primary)/0.3)]"><Sparkles size={24}/>{!reduced&&<motion.span aria-hidden animate={{rotate:360}} transition={{duration:14,repeat:Infinity,ease:'linear'}} className="pointer-events-none absolute inset-1 rounded-full border-t border-primary/70"/>}</motion.button>:<motion.button key={side} data-tt-help={`swipe-${side}`} aria-label={t(side==='left'?'swipe.differentViews':'swipe.community')} aria-pressed={tab===side} animate={flight===side&&!reduced?{scale:[1,1.18,1]}:{scale:1}} transition={{duration:0.4}} onClick={()=>{setTab(side);setChat(null);setPublicPair(null);onPanelOpen();}} className={`relative flex w-24 flex-col items-center gap-1 text-[10px] ${tab===side?'text-primary':'text-muted-foreground'}`}>
   {side==='left'?<ArrowLeft size={24}/>:<ArrowRight size={24}/>}<span>{t(side==='left'?'swipe.differentViews':'swipe.community')}</span>{!!counts(side)&&<span className="absolute -top-1 right-3 rounded-full bg-primary px-1.5 text-[10px] text-primary-foreground">{counts(side)}</span>}
  </motion.button>)}
 </nav>
 </>;
});
