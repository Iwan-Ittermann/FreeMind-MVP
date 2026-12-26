import { useSearchParams } from 'react-router-dom';
import { useState } from 'react';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { EmbeddedChatView } from '@/components/chat/EmbeddedChatView';
import type { Opinion } from '@/types/graph';
import type { SwipeRequest } from '@/hooks/useSwipeData';
import type { TTChatListItem } from '../panels/types';
import { swipeSide, type SwipeSide } from '@/lib/swipe-opinions';
export interface PublicSwipeChat {id:string;opinion_a_id:string;opinion_b_id:string;difference:number;introduction:string;intro_kind:string;}
interface Props {
 side:SwipeSide;own:string|null;opinions:Opinion[];ratings:Map<string,number>;requests:SwipeRequest[];publicChats:PublicSwipeChat[];chats:TTChatListItem[];
 /** Shared with the arrows, so a person is always counted where they are listed. */
 sideOf:(id:string)=>SwipeSide|null;
 selected:string|null;onSelected:(id:string|null)=>void;publicSelected:PublicSwipeChat|null;onPublicSelected:(chat:PublicSwipeChat|null)=>void;
 onAction:(id:string,action:'accept'|'decline'|'cancel')=>Promise<void>;readOnly:boolean;
}
export function SwipeChatPanel({side,own,opinions,ratings,requests,publicChats,chats,sideOf,selected,onSelected,publicSelected,onPublicSelected,onAction,readOnly}:Props){
 const {t}=useTranslation();const [params,setParams]=useSearchParams();const [working,setWorking]=useState(false);
 const scope=params.get(`${side}-scope`)??(own?'mine':'all');const search=params.get(`${side}-search`)??'';const filter=params.get(`${side}-filter`)??'any';
 const change=(key:string,value:string)=>setParams(prev=>{const next=new URLSearchParams(prev);next.set(`${side}-${key}`,value);return next;},{replace:true});
 const texts=new Map(opinions.map(o=>[o.id,o.text]));
 const requestFor=(id:string)=>requests.find(r=>(r.requester_opinion_id===own&&r.target_opinion_id===id)||(r.target_opinion_id===own&&r.requester_opinion_id===id));
 const pairRequest=selected?requestFor(selected):undefined;
 const action=async(id:string,a:'accept'|'decline'|'cancel')=>{setWorking(true);try{await onAction(id,a);}finally{setWorking(false);}};
 const mineIds=new Set([...ratings.keys(),...requests.flatMap(r=>[r.requester_opinion_id,r.target_opinion_id]).filter(id=>id!==own),...chats.map(c=>c.theirOpinionId)]);
 const mine=[...mineIds].filter(id=>{
  const r=requestFor(id);const c=chats.find(c=>c.theirOpinionId===id);
  return texts.has(id)&&sideOf(id)===side&&(filter==='any'||(filter==='pending'?r?.status==='pending':filter==='active'?r?.status==='accepted'||!!c?.started:(c?.unreadCount??0)>0))&&[texts.get(id),c?.lastMessage,c?.draft].join(' ').toLowerCase().includes(search.toLowerCase());
 }).sort((a,b)=>(chats.find(c=>c.theirOpinionId===b)?.unreadCount??0)-(chats.find(c=>c.theirOpinionId===a)?.unreadCount??0));
 const all=publicChats.filter(c=>swipeSide(c.difference)===side&&[texts.get(c.opinion_a_id),texts.get(c.opinion_b_id)].join(' ').toLowerCase().includes(search.toLowerCase()));
 const intro=publicSelected?.introduction??pairRequest?.ai_intro;const kind=publicSelected?.intro_kind??pairRequest?.intro_kind;
 const active=pairRequest?.status==='accepted'||chats.some(c=>c.theirOpinionId===selected&&!c.id.startsWith('pending:'));
 return <section data-testid={`swipe-chats-${side}`} aria-label={t(side==='left'?'swipe.differentViews':'swipe.community')} className="flex h-full flex-col overflow-hidden rounded-t-3xl border border-border/40 bg-background/95 backdrop-blur-xl">
 <header className="flex shrink-0 items-center gap-2 border-b border-border/30 p-4">{(selected||publicSelected)&&<button aria-label={t('common.back')} onClick={()=>{onSelected(null);onPublicSelected(null);}}><ArrowLeft size={18}/></button>}<h2 className="text-sm font-semibold">{t(side==='left'?'swipe.differentViews':'swipe.community')}</h2></header>
 {selected||publicSelected?<>
 {intro&&<div className="max-h-28 shrink-0 overflow-y-auto border-b border-primary/20 p-3 text-xs"><p className="mb-1 flex items-center gap-1 text-primary"><Sparkles size={12}/>{t(kind==='ai'?'swipe.aiIntro':'swipe.automaticIntro')}</p>{intro}</div>}
 {publicSelected?<div className="min-h-0 flex-1"><EmbeddedChatView key={publicSelected.id} theirOpinionId={publicSelected.opinion_b_id} sourceOpinionId={publicSelected.opinion_a_id} readOnly/></div>:active?<div className="min-h-0 flex-1"><EmbeddedChatView key={selected} theirOpinionId={selected!} sourceOpinionId={readOnly?own??undefined:undefined} readOnly={readOnly}/></div>:<div className="overflow-y-auto space-y-4 p-4"><p className="text-sm">{texts.get(selected!)}</p><p className="text-xs text-muted-foreground">{t(pairRequest?.status==='declined'?'swipe.declined':pairRequest?'swipe.requested':'swipe.notRequested')}</p>{pairRequest?.status==='pending'&&!readOnly&&<div className="flex gap-3">{pairRequest.target_opinion_id===own?<><button disabled={working} className="rounded-full bg-primary px-4 py-2 text-xs text-primary-foreground" onClick={()=>void action(pairRequest.id,'accept')}>{t('swipe.accept')}</button><button disabled={working} onClick={()=>void action(pairRequest.id,'decline')}>{t('swipe.decline')}</button></>:<button disabled={working} onClick={()=>void action(pairRequest.id,'cancel')}>{t('common.cancel')}</button>}</div>}</div>}
 </>:<>
 <div className="flex shrink-0 gap-1 px-4 pt-3">{(['mine','all'] as const).map(s=><button key={s} onClick={()=>change('scope',s)} aria-pressed={scope===s} className={`flex-1 rounded-full py-2 text-xs ${scope===s?'bg-primary text-primary-foreground':'bg-muted/50'}`}>{t(s==='mine'?'swipe.mine':'swipe.all')}</button>)}</div>
 <input aria-label={t('tt.searchChats')} placeholder={t('tt.searchChats')} value={search} onChange={e=>change('search',e.target.value)} className="mx-4 my-3 shrink-0 rounded-xl border border-border bg-background px-3 py-2 text-sm"/>
 {scope==='mine'&&<div className="flex shrink-0 gap-1 overflow-x-auto px-4 pb-2">{(['any','pending','active','unread'] as const).map(f=><button key={f} aria-pressed={filter===f} onClick={()=>change('filter',f)} className={`whitespace-nowrap rounded-full px-3 py-1 text-[11px] ${filter===f?'bg-primary/15 text-primary':'text-muted-foreground'}`}>{t(`swipe.filter.${f}`)}</button>)}</div>}
 <div className="min-h-0 flex-1 overflow-y-auto">{scope==='mine'?mine.map(id=>{const c=chats.find(c=>c.theirOpinionId===id);const r=requestFor(id);return <button key={id} onClick={()=>onSelected(id)} className="block w-full border-b border-border/20 p-4 text-left"><p className="line-clamp-2 text-sm">{texts.get(id)}</p><p className="mt-1 flex justify-between gap-2 text-xs text-muted-foreground"><span className="line-clamp-1">{c?.draft?`${t('swipe.draft')}: ${c.draft}`:c?.lastMessage??t(r?.status==='accepted'?'swipe.accepted':r?.status==='pending'?'swipe.requested':r?.status==='declined'?'swipe.declined':'swipe.notRequested')}</span>{!!c?.unreadCount&&<span className="rounded-full bg-primary px-2 text-primary-foreground">{c.unreadCount}</span>}</p></button>;}):all.map(c=><button key={c.id} onClick={()=>onPublicSelected(c)} className="block w-full border-b border-border/20 p-4 text-left text-sm"><p className="line-clamp-2">{texts.get(c.opinion_a_id)} ↔ {texts.get(c.opinion_b_id)}</p></button>)}{!(scope==='mine'?mine.length:all.length)&&<p className="p-6 text-center text-sm text-muted-foreground">{t('swipe.emptyChats')}</p>}</div>
 </>}
 </section>;
}
