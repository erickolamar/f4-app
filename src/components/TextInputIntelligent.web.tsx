import React,{forwardRef,useImperativeHandle,useLayoutEffect,useRef,useState} from 'react';
import {TextInput} from 'react-native';
import type {PropsInputIntelligent} from './TextInputIntelligent';
import {useAppStore} from '../store/useAppStore';
import {initialiserChamp,interrompreGeste,optionsSaisieIntelligenteDefaut,traiterModification,type EtatChamp} from '../domain/saisieIntelligente';
import {nomsUtilises,proposerNom,type PropositionNom} from '../domain/propositionNom';
import {Colors} from '../constants/theme';

/** Le même vrai TextInput et les mêmes styles. Une seule aide, partout la même : un nom déjà
 * utilisé, à toucher, sous la zone. L’espace reste un espace, Entrée garde le texte écrit. */
export default forwardRef<TextInput,PropsInputIntelligent>(function TextInputIntelligent({zoneId,modeMontant=false,zeroAutorise=true,memoriserAuSubmit=false,sansFiligrane=false,phrase=false,...props},ref){
 const store=useAppStore(),ctx=store.contexteMini?.id||'personnel',zone=ctx+'|'+zoneId;
 const options={...optionsSaisieIntelligenteDefaut,...store.preferencesSaisie?.intelligente};options.zero=options.zero&&zeroAutorise;options.filigrane=options.filigrane&&!sansFiligrane;
 const interne=useRef<TextInput>(null),etat=useRef<EtatChamp>(initialiserChamp(zone,props.value||''));
 const affichage=useRef<{model:string;display:string;genere?:boolean}|undefined>(undefined),callbacks=useRef(props),configuration=useRef({options,store,sansFiligrane,zone,modeMontant});
 callbacks.current=props;configuration.current={options,store,sansFiligrane,zone,modeMontant};
 const [version,setVersion]=useState(0),[info,setInfo]=useState('');
 const raf=useRef(0),actualiser=useRef<()=>void>(()=>{});
 useImperativeHandle(ref,()=>interne.current!,[]);
 useLayoutEffect(()=>{
  const input=interne.current as unknown as HTMLInputElement;if(zoneId==='inactif'||!input?.addEventListener||props.secureTextEntry||props.multiline&&!phrase)return;
  let composition=false,revisionEvenement=0,dernierInput:InputEvent|undefined,before:{text:string;start:number;end:number;data:string|null;type:string;time:number}|undefined,annonceTimer:ReturnType<typeof setTimeout>|undefined,gesteTimer:ReturnType<typeof setTimeout>|undefined;
  const parent=input.parentElement;if(!parent)return;
  const boite=document.createElement('div'),bouton=document.createElement('button'),deja=document.createElement('b'),reste=document.createElement('span'),annonce=document.createElement('span');
  boite.dataset.f4Proposition=zone;bouton.type='button';bouton.append(deja,reste);boite.append(bouton);
  Object.assign(boite.style,{display:'flex',marginTop:'8px',alignSelf:'stretch'});
  Object.assign(bouton.style,{display:'inline-block',maxWidth:'100%',minHeight:'44px',boxSizing:'border-box',padding:'0 16px',border:'1px solid #8a7446',borderRadius:'22px',background:'transparent',color:Colors.ink,fontSize:'16px',lineHeight:'20px',whiteSpace:'pre',overflow:'hidden',textOverflow:'ellipsis',cursor:'pointer'});
  Object.assign(deja.style,{color:Colors.accent,fontWeight:'600'});
  let proposition:PropositionNom|undefined,cacheTimer:ReturnType<typeof setTimeout>|undefined;
  const cacher=()=>{proposition=undefined;boite.remove();};
  // Sous la zone entière : jamais à côté du champ dans une ligne.
  const placer=()=>{let ancre:HTMLElement=(input.closest('[data-f4zone]') as HTMLElement)||input;while(ancre.parentElement&&getComputedStyle(ancre.parentElement).flexDirection.startsWith('row'))ancre=ancre.parentElement;if(boite.previousSibling!==ancre)ancre.parentElement?.insertBefore(boite,ancre.nextSibling);};
  const retenir=(e:Event)=>e.preventDefault();// le clavier reste ouvert
  const prendre=()=>{const p=proposition;if(!p)return;const t=input.value.slice(0,p.debut)+p.nom+' ';cacher();etat.current={...initialiserChamp(zone,t,t.length),revision:etat.current.revision+1};affichage.current=undefined;callbacks.current.onChangeText?.(t);setVersion(v=>v+1);input.focus();requestAnimationFrame(()=>input.setSelectionRange?.(input.value.length,input.value.length));};
  bouton.addEventListener('pointerdown',retenir);bouton.addEventListener('mousedown',retenir);bouton.addEventListener('click',prendre);
  const indication=document.createElement('span');indication.dataset.f4Indication='';Object.assign(indication.style,{position:'absolute',pointerEvents:'none',fontSize:'12px',lineHeight:'16px',color:Colors.inkSoft,right:'8px',display:'none'});parent.append(indication);
  const id='f4-suggestion-'+Math.random().toString(36).slice(2);annonce.id=id;annonce.setAttribute('role','status');annonce.setAttribute('aria-live','polite');Object.assign(annonce.style,{position:'absolute',width:'1px',height:'1px',overflow:'hidden',clipPath:'inset(50%)',pointerEvents:'none'});
  const description=input.getAttribute('aria-describedby');input.setAttribute('aria-describedby',[description,id].filter(Boolean).join(' '));parent.append(annonce);
  let derniereAnnonce='';
  const mettreAJour=()=>{
   const c=configuration.current,selectionStart=input.selectionStart??input.value.length,selectionEnd=input.selectionEnd??selectionStart;
   if(etat.current.text!==input.value)etat.current={...initialiserChamp(c.zone,input.value,selectionStart),revision:etat.current.revision+1,selectionEnd};
   else etat.current={...etat.current,selectionStart,selectionEnd,composing:composition};
   const actif=c.options.filigrane&&!c.sansFiligrane&&!c.modeMontant&&!composition&&document.activeElement===input&&selectionStart===selectionEnd&&selectionEnd===input.value.length;
   const p=actif?proposerNom(input.value,nomsUtilises(c.store)):undefined;
   if(!p){cacher();annonce.textContent='';clearTimeout(annonceTimer);return;}
   proposition=p;const police=getComputedStyle(input).fontFamily;bouton.style.fontFamily=police;
   deja.textContent=p.nom.slice(0,p.ecrit);reste.textContent=p.nom.slice(p.ecrit);bouton.setAttribute('aria-label','Choisir '+p.nom);placer();
   const a='Proposition : '+p.nom;if(a!==derniereAnnonce){derniereAnnonce=a;clearTimeout(annonceTimer);annonceTimer=setTimeout(()=>{annonce.textContent=a;},500);}
  };
  actualiser.current=mettreAJour;
  const selectionner=()=>{if(document.activeElement!==input)return;const start=input.selectionStart??0,end=input.selectionEnd??start;if(start!==etat.current.selectionStart||end!==etat.current.selectionEnd)etat.current=interrompreGeste({...etat.current,selectionStart:start,selectionEnd:end});mettreAJour();};
  const avantSaisie=(e:InputEvent)=>{before={text:input.value,start:input.selectionStart??input.value.length,end:input.selectionEnd??input.value.length,data:e.data,type:e.inputType,time:performance.now()};};
  const memoriserInput=(e:InputEvent)=>{dernierInput=e;};
  // L'écoute du vrai input précède la délégation React de onChangeText.
  input.addEventListener('beforeinput',avantSaisie as EventListener);input.addEventListener('input',memoriserInput as EventListener);
  const debutComposition=()=>{composition=true;etat.current=interrompreGeste({...etat.current,composing:true});mettreAJour();};
  const finComposition=()=>{composition=false;etat.current={...initialiserChamp(zone,input.value,input.selectionStart??input.value.length),revision:etat.current.revision+1};mettreAJour();};
  const quitter=()=>{etat.current=interrompreGeste(etat.current);before=undefined;clearTimeout(cacheTimer);cacheTimer=setTimeout(()=>{if(document.activeElement!==input)cacher();},200);annonce.textContent='';};
  input.addEventListener('compositionstart',debutComposition);input.addEventListener('compositionend',finComposition);input.addEventListener('focus',mettreAJour);input.addEventListener('blur',quitter);input.addEventListener('scroll',mettreAJour);document.addEventListener('selectionchange',selectionner);
  const redimensionnement=new ResizeObserver(mettreAJour);redimensionnement.observe(input);redimensionnement.observe(parent);
  // Le contrôleur est appelé uniquement par l'unique onChangeText ci-dessous.
  changer.current=(text:string)=>{
   const c=configuration.current,b=before,e=dernierInput;before=undefined;dernierInput=undefined;
   let precedent=etat.current;if(b)precedent={...precedent,text:b.text,selectionStart:b.start,selectionEnd:b.end};
   const estEspace=e?.inputType==='insertText'&&e.data===' '&&!!b&&b.type==='insertText'&&b.data===' ';
   const ponctuation=!!estEspace&&!!precedent.geste&&text===precedent.text.replace(/ $/,'. ');
   const resultat=traiterModification(precedent,{id:zone+'|'+(++revisionEvenement),text,start:input.selectionStart??text.length,end:input.selectionEnd??text.length,time:performance.now(),type:composition||e?.isComposing?'composition':e?.inputType==='insertFromPaste'?'collage':estEspace?'espace':'autre',fiable:!!e&&!!b&&!composition,pointAutomatiqueProuve:ponctuation},c.options,undefined,c.modeMontant);
   if(resultat.doublon)return;etat.current=resultat.etat;
   const display=resultat.etat.text,genere=!!resultat.transforme||!!affichage.current?.genere&&!!b&&e?.inputType!=='insertFromPaste',model=c.modeMontant&&genere?display.replace(/[\s\u00a0\u202f]/g,''):display;affichage.current={model,display,genere};
   if(resultat.transforme){input.value=display;input.setSelectionRange(resultat.etat.selectionStart,resultat.etat.selectionEnd);}
   if(resultat.indication){annonce.textContent=resultat.indication;setInfo(resultat.indication);indication.textContent=resultat.indication;indication.style.display='block';indication.style.top=(input.getBoundingClientRect().bottom-parent.getBoundingClientRect().top-16)+'px';}else {setInfo('');indication.style.display='none';}
   callbacks.current.onChangeText?.(model);setVersion(v=>v+1);
   cancelAnimationFrame(raf.current);raf.current=requestAnimationFrame(()=>{if(resultat.transforme&&input.value===display)input.setSelectionRange(resultat.etat.selectionStart,resultat.etat.selectionEnd);mettreAJour();});
   clearTimeout(gesteTimer);if(resultat.etat.geste)gesteTimer=setTimeout(mettreAJour,c.options.delai+5);
  };
  mettreAJour();return()=>{cancelAnimationFrame(raf.current);clearTimeout(annonceTimer);clearTimeout(gesteTimer);redimensionnement.disconnect();input.removeEventListener('beforeinput',avantSaisie as EventListener);input.removeEventListener('input',memoriserInput as EventListener);input.removeEventListener('compositionstart',debutComposition);input.removeEventListener('compositionend',finComposition);input.removeEventListener('focus',mettreAJour);input.removeEventListener('blur',quitter);input.removeEventListener('scroll',mettreAJour);document.removeEventListener('selectionchange',selectionner);clearTimeout(cacheTimer);cacher();annonce.remove();indication.remove();if(description)input.setAttribute('aria-describedby',description);else input.removeAttribute('aria-describedby');changer.current=v=>callbacks.current.onChangeText?.(v);};
 },[zone,modeMontant]);
 const changer=useRef<(s:string)=>void>(v=>callbacks.current.onChangeText?.(v));
 useLayoutEffect(()=>{actualiser.current();},[props.value,options.zero,options.filigrane,options.delai,sansFiligrane,version]);
 const affiche=affichage.current,value=affiche&&affiche.model===props.value?affiche.display:props.value;
 return <TextInput {...props} ref={interne} value={value} accessibilityHint={info||props.accessibilityHint} onChangeText={v=>changer.current(v)} onSubmitEditing={e=>{if(etat.current.composing)return;props.onSubmitEditing?.(e);if(memoriserAuSubmit&&props.value?.trim())useAppStore.getState().memoriserSuggestion(zone,props.value);}}/>;
});
