// ==================================================================
//  កញ្ចប់ទាំង ៣ (កន្លែងតែមួយសម្រាប់កំណត់មុខងារ)
//  កញ្ចប់របស់ហាងមកពី License Key (js/license.js) មិនមែនកែក្នុងកូដទេ។
//  Plans and features. The shop's plan comes from its license key.
// ==================================================================
import { L } from './ui.js';
import { tier } from './license.js';

// ព័ត៌មានទំនាក់ទំនងអ្នកលក់កម្មវិធី (បង្ហាញពេលអតិថិជនចង់ដំឡើងកញ្ចប់)
export const SELLER = {
  name: 'NR',
  phone: '',          // ឧ. '012 345 678'
  telegram: ''        // ឧ. 'https://t.me/your_username'
};

// ចំនួនឧបករណ៍ (devices) ត្រូវបានរាប់ និងកំណត់ដោយ License Server។ លេខនៅទីនេះសម្រាប់បង្ហាញប៉ុណ្ណោះ
const EXTRA = ['scan', 'suppliers', 'finance', 'reports', 'roles', 'backup', 'damaged'];
export const PLANS = {
  STD: { km: 'ស្តង់ដារ', en: 'Standard', devices: 1, users: 2, warehouses: 1, features: [] },
  BUS: { km: 'អាជីវកម្ម', en: 'Business', devices: 2, users: 5, warehouses: 3, features: EXTRA },
  PRO: { km: 'វិជ្ជាជីវៈ', en: 'Professional', devices: 5, users: Infinity, warehouses: Infinity, features: EXTRA }
};
export const FEATURE_NAMES = {
  scan: ['ស្កេនបាកូដ', 'Barcode scanning'],
  suppliers: ['អ្នកផ្គត់ផ្គង់', 'Suppliers'],
  finance: ['ហិរញ្ញវត្ថុ', 'Finance'],
  reports: ['របាយការណ៍ DOCX/PDF', 'Reports DOCX/PDF'],
  roles: ['តួនាទីអ្នកគ្រប់គ្រង', 'Manager role'],
  backup: ['ទាញយក Backup', 'Backup download'],
  damaged: ['ទំនិញខូច/បាត់ និងផ្ទេរឃ្លាំង', 'Damaged/lost & transfers']
};

export const planKey = PLANS[tier()] ? tier() : 'STD';
export const plan = PLANS[planKey];
export const has = f => plan.features.includes(f);
export const limit = k => plan[k];
export const planName = () => L(plan.km, plan.en);
// មុខងារដែលចាក់សោលើ STD មានក្នុង BUS ឡើងទៅ
export const nextPlan = () => { const p = PLANS[planKey === 'STD' ? 'BUS' : 'PRO']; return L(p.km, p.en); };

export function contactHTML() {
  const parts = [];
  if (SELLER.phone) parts.push(`📞 ${SELLER.phone}`);
  if (SELLER.telegram && /^https:\/\//.test(SELLER.telegram)) parts.push(`<a href="${SELLER.telegram}" target="_blank" rel="noopener">Telegram</a>`);
  return parts.length ? parts.join(' · ') : '';
}
export function lockedHTML(feature) {
  const n = FEATURE_NAMES[feature] || [feature, feature];
  const c = contactHTML();
  return `<div class="glass card stack" style="align-items:center;text-align:center;padding:36px 20px">
    <div style="font-size:40px">🔒</div>
    <h2>${L(n[0], n[1])}</h2>
    <p class="mut" style="margin:0;max-width:460px">${L(`មុខងារនេះមិនមានក្នុងកញ្ចប់ ${planName()} ទេ។ សូមដំឡើងទៅកញ្ចប់ ${nextPlan()} ដើម្បីប្រើវា។`, `This feature is not in the ${planName()} plan. Upgrade to ${nextPlan()} to use it.`)}</p>
    ${c ? `<p style="margin:0">${L('ទាក់ទង', 'Contact')} ${SELLER.name}: ${c}</p>` : ''}</div>`;
}
