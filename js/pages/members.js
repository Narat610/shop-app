// បុគ្គលិក: អនុម័ត កំណត់តួនាទី បិទគណនី
import * as st from '../store.js';
import { S } from '../store.js';
import { $, $$, esc, L, cfg, icon, toast, confirmBox, copyText, dd, initials, avatarHTML } from '../ui.js';
import { me } from '../session.js';
import { roleName } from '../main.js';
import { has, limit, planName } from '../plan.js';

let el;

export default {
  needFull: ['orders'],
  mount(root) {
    el = root;
    el.innerHTML = `<div class="page-h"><div><h1>${L('បុគ្គលិក', 'Members')}</h1><p>${L('គ្រប់គ្រងអ្នកដែលអាចប្រើកម្មវិធី', 'Manage who can use the app')}</p></div></div>
      <div class="glass card stack"><h2>${L('របៀបបន្ថែមបុគ្គលិក', 'How to add staff')}</h2>
        <ol style="margin:0;padding-left:20px;line-height:1.9">
          <li>${L('ផ្ញើតំណកម្មវិធីនេះទៅបុគ្គលិក', 'Send this app link to your staff')}</li>
          <li>${L('បុគ្គលិកចុច «បង្កើតគណនីថ្មី» ហើយចុះឈ្មោះដោយអ៊ីមែល', 'They tap “Create account” and sign up with email')}</li>
          <li>${L('ឈ្មោះរបស់ពួកគេនឹងលេចនៅខាងក្រោម ក្នុងស្ថានភាព «រង់ចាំអនុម័ត» — ចុចអនុម័ត', 'They appear below as “Pending” — tap Approve')}</li></ol>
        <div class="row"><input class="in grow" readonly value="${esc(location.origin + location.pathname)}" id="mLink"><button class="btn" id="mCopy">${icon('copy')}${L('ចម្លងតំណ', 'Copy link')}</button></div></div>
      <div class="glass card"><div class="card-h"><h2>${L('អ្នកប្រើទាំងអស់', 'All users')}</h2><span class="plan-badge" id="mCount"></span></div><div id="mList"></div></div>
      <div class="glass card"><h2>${L('តួនាទី', 'Roles')}</h2><div class="sm" style="line-height:1.9">
        <b>${L('ម្ចាស់ហាង', 'Owner')}</b> — ${L('សិទ្ធិពេញលេញ ការកំណត់ និងបុគ្គលិក', 'full access, settings and members')}<br>
        <b>${L('អ្នកគ្រប់គ្រង', 'Manager')}</b> — ${L('ធ្វើបានគ្រប់យ៉ាង លើកលែងការកំណត់ និងបុគ្គលិក អាចលុបទិន្នន័យ', 'everything except settings and members; can delete')}<br>
        <b>${L('បុគ្គលិក', 'Staff')}</b> — ${L('បញ្ចូលកុម្មង់ ស្តុក អតិថិជន មិនអាចលុប', 'enter orders, stock, customers; cannot delete')}${cfg().hideProfit ? ' · ' + L('មើលមិនឃើញថ្លៃដើម និងប្រាក់ចំណេញ', 'cannot see cost and profit') : ''}</div>
        <p class="xs mut" style="margin:8px 0 0">${L('ចំណាំ៖ ការលាក់ថ្លៃដើមពីបុគ្គលិក គ្រាន់តែលាក់លើអេក្រង់ប៉ុណ្ណោះ។ ប៊ូតុង 🗑 លុបបុគ្គលិកចេញពីកម្មវិធី។ ដើម្បីលុបអ៊ីមែលចូលគណនីទាំងស្រុង សូមចូល Firebase › Authentication › Users។', 'Note: hiding cost from staff only hides it on screen. The 🗑 button removes a member from the app; to delete their sign-in completely use Firebase › Authentication › Users.')}</p></div>`;
    $('#mCopy').onclick = () => copyText($('#mLink').value);
    draw();
  },
  update(ch) { if (ch.has('users') || ch.has('orders')) draw(); }
};

function draw() {
  const box = $('#mList'); if (!box) return;
  const us = Object.values(S.users).sort((a, b) => ({ pending: 0, owner: 1, manager: 2, staff: 3, disabled: 4 }[a.role] ?? 5) - ({ pending: 0, owner: 1, manager: 2, staff: 3, disabled: 4 }[b.role] ?? 5));
  const act = Object.values(S.users).filter(x => ['owner', 'manager', 'staff'].includes(x.role)).length;
  const mc = $('#mCount'); if (mc) mc.textContent = `${act} / ${limit('users') === Infinity ? '∞' : limit('users')} ${L('នាក់', 'users')}`;
  const sales = {}; Object.values(S.orders).forEach(o => { sales[o.by] = (sales[o.by] || 0) + 1; });
  box.innerHTML = us.length ? us.map(u => {
    const self = u.id === me.uid, owner = u.role === 'owner';
    return `<div class="list-item" style="flex-wrap:wrap"><span class="avatar">${avatarHTML(u)}</span>
      <div class="grow" style="flex:1 1 200px"><b>${esc(u.name || '—')}</b>${self ? ` <span class="badge">${L('អ្នក', 'You')}</span>` : ''}<div class="xs mut">${esc(u.email || '')} · ${L('ចូលរួម', 'joined')} ${dd(u.at)} · ${sales[u.name] || 0} ${L('កុម្មង់', 'orders')}</div></div>
      ${u.role === 'pending' ? `<span class="badge b-orange">${roleName('pending')}</span><button class="btn sm pri" data-ok="${esc(u.id)}">${icon('check')}${L('អនុម័ត', 'Approve')}</button><button class="btn sm" data-no="${esc(u.id)}">${L('បដិសេធ', 'Reject')}</button>`
        : owner || self ? `<span class="badge b-green">${roleName(u.role)}</span>`
        : `<select class="in" data-role="${esc(u.id)}" style="width:auto;min-height:38px">${(has('roles') ? ['manager', 'staff', 'disabled'] : ['staff', 'disabled']).map(r => `<option value="${r}"${r === u.role ? ' selected' : ''}>${roleName(r)}</option>`).join('')}</select>`}
      ${!owner && !self ? `<button class="icon-btn sm" data-del="${esc(u.id)}" aria-label="${L('លុបគណនី', 'Delete account')}" title="${L('លុបគណនី', 'Delete account')}">${icon('trash')}</button>` : ''}
    </div>`;
  }).join('') : `<div class="empty">—</div>`;
  const active = () => Object.values(S.users).filter(x => ['owner', 'manager', 'staff'].includes(x.role)).length;
  $$('[data-ok]', box).forEach(b => b.onclick = () => {
    if (active() >= limit('users')) return toast(L(`កញ្ចប់ ${planName()} ប្រើបានត្រឹម ${limit('users')} នាក់។ សូមបិទ ឬលុបគណនីណាមួយ ឬដំឡើងកញ្ចប់។`, `The ${planName()} plan allows ${limit('users')} users. Disable or remove someone, or upgrade.`), 'err');
    st.update('users', b.dataset.ok, { role: 'staff' }); toast(L('បានអនុម័ត ✓', 'Approved ✓'), 'ok');
  });
  $$('[data-no]', box).forEach(b => b.onclick = async () => { if (await confirmBox(L('បដិសេធអ្នកនេះ?', 'Reject this person?'))) st.update('users', b.dataset.no, { role: 'disabled' }); });
  $$('[data-del]', box).forEach(b => b.onclick = async () => {
    const u = S.users[b.dataset.del]; if (!u) return;
    const ok = await confirmBox(L(`លុប «${esc(u.name || u.email)}» ចេញពីបញ្ជីបុគ្គលិក?<br><br><small>អ្នកនេះនឹងប្រើកម្មវិធីលែងបាន។ កុម្មង់ដែលគាត់ធ្លាប់បញ្ចូល នៅដដែល។ បើគាត់ចូលគណនីម្តងទៀត គាត់នឹងលេចជា «រង់ចាំអនុម័ត» ហើយអ្នកអាចបដិសេធបាន។</small>`, `Remove “${esc(u.name || u.email)}” from members?<br><br><small>They can no longer use the app. Their orders stay. If they sign in again they appear as Pending and you can reject them.</small>`), L('លុប', 'Delete'));
    if (ok) { st.del('users', u.id); toast(L('បានលុបគណនី ✓', 'Account removed ✓'), 'ok'); }
  });
  $$('[data-role]', box).forEach(s => s.onchange = () => {
    const u = S.users[s.dataset.role];
    if (u && u.role === 'disabled' && s.value !== 'disabled' && active() >= limit('users')) { s.value = 'disabled'; return toast(L(`កញ្ចប់ ${planName()} ប្រើបានត្រឹម ${limit('users')} នាក់`, `The ${planName()} plan allows ${limit('users')} users`), 'err'); } st.update('users', s.dataset.role, { role: s.value }); toast(L('បានប្តូរតួនាទី', 'Role changed'), 'ok'); });
}
