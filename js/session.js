// អ្នកប្រើដែលកំពុងចូល និងសិទ្ធិ
import { cfg } from './ui.js';
export const me = { uid: null, name: '', email: '', role: '' };
export const isOwner = () => me.role === 'owner';
export const isManager = () => me.role === 'owner' || me.role === 'manager';
export const canProfit = () => isManager() || !cfg().hideProfit;
let goFn = () => {};
export const setGo = f => { goFn = f; };
export const go = (page, param) => goFn(page, param);
