import React, { Children, isValidElement, cloneElement, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Pressable, StyleSheet, type ModalProps } from 'react-native';
import ReadingDialog from './ReadingDialog.web';

// The original JYO dialog supplies focus trapping, Escape, focus restoration,
// backdrop dismissal and its touch handle. F4 children retain their own actions.
export default function FinancialModal({ visible = true, children, onRequestClose, onShow, transparent, ...props }: ModalProps) {
 useEffect(() => { if (visible) onShow?.({} as never); }, [visible]);
 if (!visible) return null;
 function hasNativeClose(node: React.ReactNode): boolean {
  return Children.toArray(node).some(child => {
   if (typeof child === 'string') return ['✕','×','Fermer','Annuler'].includes(child.trim());
   return isValidElement(child) && ((child.props as any).accessibilityLabel === 'Fermer la fiche' || hasNativeClose((child.props as any).children));
  });
 }
 const nativeClose = hasNativeClose(children);
 const dismiss = () => { if (onRequestClose) onRequestClose({} as never); else {
   const child = Children.toArray(children).find(c => isValidElement(c) && c.type === Pressable);
   if (isValidElement(child)) (child.props as any).onPress?.();
 }};
 function normalize(child: React.ReactNode): React.ReactNode {
  if (!isValidElement(child)) return child;
  const p = child.props as any, style = StyleSheet.flatten(p.style) || {};
  if (child.type === Pressable && !p.children) return null;
  if (p.pointerEvents === 'box-none') return normalize(Children.only(p.children));
  // Remove the old modal backdrop / absolute anchoring inside JYO's dialog.
  return cloneElement(child as React.ReactElement<any>, { style: [p.style, {
   position: 'relative', top: undefined, bottom: undefined, left: undefined, right: undefined,
   flex: undefined, width: '100%', maxWidth: '100%', maxHeight: undefined,
   ...(typeof style.backgroundColor === 'string' && style.backgroundColor.startsWith('rgba') ? { backgroundColor: 'transparent' } : {}),
  }] });
 }
 return createPortal(<div className={'f4-modal-host jyo' + (nativeClose ? ' f4-native-close' : '') + (!transparent ? ' f4-modal-full' : '')}>
  <ReadingDialog compact title="Détails F4" onDismiss={dismiss}><div className="f4-dialog-body">{Children.map(children, normalize)}</div></ReadingDialog>
 </div>, document.body);
}
