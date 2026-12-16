// ផ្ទៃក្រោយ និងកញ្ចក់ (រក្សាទុកក្នុងឧបករណ៍នីមួយៗ)
import { pref, L } from './ui.js';

export const BGS = {
  forest: [() => L('ព្រៃបៃតង', 'Forest'), 'radial-gradient(ellipse at 70% 10%, #4f8f3a 0%, transparent 45%), radial-gradient(ellipse at 15% 85%, #1f6b3a 0%, transparent 55%), radial-gradient(circle at 45% 50%, #2f7a43 0%, transparent 60%), linear-gradient(160deg, #1d4a2a, #0c2416)', '#14361f'],
  ocean: [() => L('សមុទ្រ', 'Ocean'), 'radial-gradient(ellipse at 80% 15%, #2a8fa8 0%, transparent 45%), radial-gradient(ellipse at 10% 90%, #0b4f8a 0%, transparent 55%), linear-gradient(160deg, #0f5e86, #082a4d)', '#0b3a5e'],
  sunset: [() => L('ថ្ងៃលិច', 'Sunset'), 'radial-gradient(ellipse at 75% 15%, #c96a3a 0%, transparent 45%), radial-gradient(ellipse at 15% 80%, #7b2d8f 0%, transparent 55%), linear-gradient(160deg, #a2405a, #3a1450)', '#5a1f4f'],
  night: [() => L('រាត្រី', 'Night'), 'radial-gradient(ellipse at 80% 10%, #4655c9 0%, transparent 45%), radial-gradient(ellipse at 10% 90%, #13235e 0%, transparent 55%), linear-gradient(160deg, #18204d, #070b1f)', '#101634'],
  coffee: [() => L('កាហ្វេ', 'Coffee'), 'radial-gradient(ellipse at 75% 12%, #a0703f 0%, transparent 45%), radial-gradient(ellipse at 12% 85%, #4a2c1a 0%, transparent 55%), linear-gradient(160deg, #5b3a24, #24150c)', '#3a2416'],
  slate: [() => L('ប្រផេះ', 'Slate'), 'radial-gradient(ellipse at 78% 12%, #5b6b82 0%, transparent 45%), radial-gradient(ellipse at 12% 88%, #1e293b 0%, transparent 55%), linear-gradient(160deg, #334155, #0f172a)', '#1e293b']
};
export const ACCENTS = ['#2f7bff', '#10b981', '#e0115f', '#f59e0b', '#8b5cf6', '#0ea5e9'];

export function look() {
  return {
    bg: pref.get('bg', 'forest'),
    img: pref.get('bgImg', ''),
    glass: parseFloat(pref.get('glass', '0.14')),
    blur: parseInt(pref.get('blur', '18'), 10),
    shade: parseFloat(pref.get('shade', '0.18')),
    acc: pref.get('acc', '#2f7bff')
  };
}
export function applyLook() {
  const l = look(), r = document.documentElement.style, bg = document.getElementById('bg');
  r.setProperty('--glass', l.glass); r.setProperty('--blur', l.blur + 'px'); r.setProperty('--acc', l.acc);
  r.setProperty('--acc2', l.acc); r.setProperty('--shade', l.bg === 'custom' ? Math.max(l.shade, 0.25) : l.shade);
  const preset = BGS[l.bg] || BGS.forest;
  if (l.bg === 'custom' && l.img) { bg.style.backgroundImage = `url("${l.img}")`; }
  else { bg.style.backgroundImage = preset[1]; }
  document.body.style.background = preset[2];
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = preset[2];
}
