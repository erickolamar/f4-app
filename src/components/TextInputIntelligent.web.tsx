import React,{forwardRef,useImperativeHandle,useLayoutEffect,useRef,useState} from 'react';
import {TextInput} from 'react-native';
import type {PropsInputIntelligent} from './TextInputIntelligent';
import {useAppStore} from '../store/useAppStore';
import {initialiserChamp,interrompreGeste,optionsSaisieIntelligenteDefaut,traiterModification,type EtatChamp,type SuggestionTexte} from '../domain/saisieIntelligente';
import {proposerSuggestion} from '../domain/suggestionsSaisie';
import {noterChoixSuggestion,oublierChoixSuggestions} from '../domain/saisieSessions';
import {Colors} from '../constants/theme';

/** Le même vrai TextInput et les mêmes styles. Les deux seules couches DOM
 * supplémentaires sont absolues, non interactives et ne changent pas la mise en page. */
export default forwardRef<TextInput,PropsInputIntelligent>(function TextInputIntelligent({zoneId,modeMontant=false,zeroAutorise=true,memoriserAuSubmit=false,sansFiligrane=false,...props},ref){
 const store=useAppStore(),ctx=store.contexteMini?.id||'personnel',zone=ctx+'|'+zoneId;
 const options={...optionsSaisieIntelligenteDefaut,...store.preferencesSaisie?.intelligente};options.zero=options.zero&&zeroAutorise;options.filigrane=options.filigrane&&!sansFiligrane;
 // Les points automatiques des claviers tactiles n'ont pas de preuve universelle
 // d'annulation : l'acceptation par espace y reste inactive avant recette réelle.
 if(/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)options.accepterEspace=false;
 const interne=useRef<TextInput>(null),etat=useRef<EtatChamp>(initialiserChamp(zone,props.value||'')),suggestion=useRef<SuggestionTexte|undefined>(undefined);
 const affichage=useRef<{model:string;display:string;genere?:boolean}|undefined>(undefined),callbacks=useRef(props),configuration=useRef({options,memoire:store.suggestionsSaisie,autorises:[...store.charges.map(c=>c.libelle),...store.entrees.map(e=>e.libelle),...(store.preferencesSaisie?.associations||[]).filter(a=>a.validee).map(a=>a.expression)],zone,modeMontant});
 callbacks.current=props;configuration.current={options,memoire:store.suggestionsSaisie,autorises:[...store.charges.map(c=>c.libelle),...store.entrees.map(e=>e.libelle),...(store.preferencesSaisie?.associations||[]).filter(a=>a.validee).map(a=>a.expression)],zone,modeMontant};
 const [version,setVersion]=useState(0),[info,setInfo]=useState('');
 const raf=useRef(0),actualiser=useRef<()=>void>(()=>{});
 useImperativeHandle(ref,()=>interne.current!,[]);
 useLayoutEffect(()=>{
  const input=interne.current as unknown as HTMLInputElement;if(zoneId==='inactif'||!input?.addEventListener||props.secureTextEntry||props.multiline)return;
  let composition=false,revisionEvenement=0,dernierInput:InputEvent|undefined,before:{text:string;start:number;end:number;data:string|null;type:string;time:number}|undefined,annonceTimer:ReturnType<typeof setTimeout>|undefined,gesteTimer:ReturnType<typeof setTimeout>|undefined;
  const parent=input.parentElement;if(!parent)return;
  const couche=document.createElement('span'),contenu=document.createElement('span'),prefixe=document.createElement('span'),fantome=document.createElement('span'),annonce=document.createElement('span');
  couche.dataset.f4Ghost=zone;fantome.dataset.f4GhostTexte='';couche.setAttribute('aria-hidden','true');prefixe.style.visibility='hidden';contenu.append(prefixe,fantome);couche.append(contenu);
  Object.assign(couche.style,{position:'absolute',pointerEvents:'none',overflow:'hidden',whiteSpace:'pre',zIndex:'1',display:'none'});Object.assign(contenu.style,{display:'inline-block',whiteSpace:'pre'});
  const indication=document.createElement('span');indication.dataset.f4Indication='';Object.assign(indication.style,{position:'absolute',pointerEvents:'none',fontSize:'12px',lineHeight:'16px',color:Colors.inkSoft,right:'8px',display:'none'});parent.append(indication);
  const id='f4-suggestion-'+Math.random().toString(36).slice(2);annonce.id=id;annonce.setAttribute('role','status');annonce.setAttribute('aria-live','polite');Object.assign(annonce.style,{position:'absolute',width:'1px',height:'1px',overflow:'hidden',clipPath:'inset(50%)',pointerEvents:'none'});
  const description=input.getAttribute('aria-describedby');input.setAttribute('aria-describedby',[description,id].filter(Boolean).join(' '));parent.append(couche,annonce);
  let derniereAnnonce='';
  const mettreAJour=()=>{
   const c=configuration.current,selectionStart=input.selectionStart??input.value.length,selectionEnd=input.selectionEnd??selectionStart;
   if(etat.current.text!==input.value)etat.current={...initialiserChamp(c.zone,input.value,selectionStart),revision:etat.current.revision+1,selectionEnd};
   else etat.current={...etat.current,selectionStart,selectionEnd,composing:composition};
   const reserve=etat.current.geste?.type==='montant'&&performance.now()-etat.current.geste.time<=c.options.delai;
   const s=c.options.filigrane&&!c.modeMontant&&!composition&&!reserve&&document.activeElement===input?proposerSuggestion(etat.current,c.memoire,c.autorises):undefined;suggestion.current=s;
   if(!s){couche.style.display='none';fantome.textContent='';annonce.textContent='';clearTimeout(annonceTimer);return;}
   const style=getComputedStyle(input),r=input.getBoundingClientRect(),p=parent.getBoundingClientRect(),gauche=parseFloat(style.paddingLeft)||0,droite=parseFloat(style.paddingRight)||0,haut=parseFloat(style.paddingTop)||0;
   Object.assign(couche.style,{display:'block',left:(r.left-p.left+gauche)+'px',top:(r.top-p.top+haut)+'px',width:Math.max(0,input.clientWidth-gauche-droite)+'px',height:Math.max(0,input.clientHeight-haut-(parseFloat(style.paddingBottom)||0))+'px',fontFamily:style.fontFamily,fontSize:style.fontSize,fontWeight:style.fontWeight,fontStyle:style.fontStyle,letterSpacing:style.letterSpacing,lineHeight:style.lineHeight==='normal'?style.fontSize:style.lineHeight,textAlign:'left',color:Colors.inkSoft});
   prefixe.textContent=input.value;fantome.textContent=s.displayText;contenu.style.transform='translateX('+(-input.scrollLeft)+'px)';
   const a='Suggestion : '+s.replacement;if(a!==derniereAnnonce){derniereAnnonce=a;clearTimeout(annonceTimer);annonceTimer=setTimeout(()=>{annonce.textContent=a;},500);}
  };
  actualiser.current=mettreAJour;
  const selectionner=()=>{if(document.activeElement!==input)return;const start=input.selectionStart??0,end=input.selectionEnd??start;if(start!==etat.current.selectionStart||end!==etat.current.selectionEnd)etat.current=interrompreGeste({...etat.current,selectionStart:start,selectionEnd:end});mettreAJour();};
  const avantSaisie=(e:InputEvent)=>{before={text:input.value,start:input.selectionStart??input.value.length,end:input.selectionEnd??input.value.length,data:e.data,type:e.inputType,time:performance.now()};};
  const memoriserInput=(e:InputEvent)=>{dernierInput=e;};
  // L'écoute du vrai input précède la délégation React de onChangeText.
  input.addEventListener('beforeinput',avantSaisie as EventListener);input.addEventListener('input',memoriserInput as EventListener);
  const debutComposition=()=>{composition=true;etat.current=interrompreGeste({...etat.current,composing:true});mettreAJour();};
  const finComposition=()=>{composition=false;etat.current={...initialiserChamp(zone,input.value,input.selectionStart??input.value.length),revision:etat.current.revision+1};mettreAJour();};
  const quitter=()=>{etat.current=interrompreGeste(etat.current);before=undefined;suggestion.current=undefined;couche.style.display='none';annonce.textContent='';};
  input.addEventListener('compositionstart',debutComposition);input.addEventListener('compositionend',finComposition);input.addEventListener('focus',mettreAJour);input.addEventListener('blur',quitter);input.addEventListener('scroll',mettreAJour);document.addEventListener('selectionchange',selectionner);
  const redimensionnement=new ResizeObserver(mettreAJour);redimensionnement.observe(input);redimensionnement.observe(parent);
  // Le contrôleur est appelé uniquement par l'unique onChangeText ci-dessous.
  changer.current=(text:string)=>{
   const c=configuration.current,b=before,e=dernierInput;before=undefined;dernierInput=undefined;
   let precedent=etat.current;if(b)precedent={...precedent,text:b.text,selectionStart:b.start,selectionEnd:b.end};
   const estEspace=e?.inputType==='insertText'&&e.data===' '&&!!b&&b.type==='insertText'&&b.data===' ';
   const ponctuation=!!estEspace&&!!precedent.geste&&text===precedent.text.replace(/ $/,'. ');
   const resultat=traiterModification(precedent,{id:zone+'|'+(++revisionEvenement),text,start:input.selectionStart??text.length,end:input.selectionEnd??text.length,time:performance.now(),type:composition||e?.isComposing?'composition':e?.inputType==='insertFromPaste'?'collage':estEspace?'espace':'autre',fiable:!!e&&!!b&&!composition,pointAutomatiqueProuve:ponctuation},c.options,suggestion.current,c.modeMontant);
   if(resultat.doublon)return;etat.current=resultat.etat;
   if(resultat.decision)noterChoixSuggestion(zone,resultat.decision.type,resultat.decision.candidat);
   const display=resultat.etat.text,genere=!!resultat.transforme||!!affichage.current?.genere&&!!b&&e?.inputType!=='insertFromPaste',model=c.modeMontant&&genere?display.replace(/[\s\u00a0\u202f]/g,''):display;affichage.current={model,display,genere};
   if(resultat.transforme){input.value=display;input.setSelectionRange(resultat.etat.selectionStart,resultat.etat.selectionEnd);}
   if(resultat.indication){annonce.textContent=resultat.indication;setInfo(resultat.indication);indication.textContent=resultat.indication;indication.style.display='block';indication.style.top=(input.getBoundingClientRect().bottom-parent.getBoundingClientRect().top-16)+'px';}else {setInfo('');indication.style.display='none';}
   callbacks.current.onChangeText?.(model);setVersion(v=>v+1);
   cancelAnimationFrame(raf.current);raf.current=requestAnimationFrame(()=>{if(resultat.transforme&&input.value===display)input.setSelectionRange(resultat.etat.selectionStart,resultat.etat.selectionEnd);mettreAJour();});
   clearTimeout(gesteTimer);if(resultat.etat.geste)gesteTimer=setTimeout(mettreAJour,c.options.delai+5);
  };
  mettreAJour();return()=>{cancelAnimationFrame(raf.current);clearTimeout(annonceTimer);clearTimeout(gesteTimer);redimensionnement.disconnect();input.removeEventListener('beforeinput',avantSaisie as EventListener);input.removeEventListener('input',memoriserInput as EventListener);input.removeEventListener('compositionstart',debutComposition);input.removeEventListener('compositionend',finComposition);input.removeEventListener('focus',mettreAJour);input.removeEventListener('blur',quitter);input.removeEventListener('scroll',mettreAJour);document.removeEventListener('selectionchange',selectionner);couche.remove();annonce.remove();indication.remove();if(description)input.setAttribute('aria-describedby',description);else input.removeAttribute('aria-describedby');oublierChoixSuggestions(zone);changer.current=v=>callbacks.current.onChangeText?.(v);};
 },[zone,modeMontant]);
 const changer=useRef<(s:string)=>void>(v=>callbacks.current.onChangeText?.(v));
 useLayoutEffect(()=>{actualiser.current();},[props.value,options.zero,options.filigrane,options.accepterEspace,options.delai,store.suggestionsSaisie,version]);
 const affiche=affichage.current,value=affiche&&affiche.model===props.value?affiche.display:props.value;
 return <TextInput {...props} ref={interne} value={value} accessibilityHint={info||props.accessibilityHint} onChangeText={v=>changer.current(v)} onSubmitEditing={e=>{if(etat.current.composing)return;props.onSubmitEditing?.(e);if(memoriserAuSubmit&&props.value?.trim())useAppStore.getState().memoriserSuggestion(zone,props.value);}}/>;
});
