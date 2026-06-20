/* Cake Day — local-first birthday tracker
   All data lives in localStorage. No network calls, no accounts. */

(() => {
  'use strict';

  const STORAGE_KEY = 'cakeday.blank.v1';

  const TODAY = new Date();
  TODAY.setHours(0, 0, 0, 0);

  const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  const MONTHS_SHORT = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const DOW = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  const DOW_LONG = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];

  const AVATARS = [
    "radial-gradient(circle at 30% 30%, #F4B8A6, #D28570)",
    "radial-gradient(circle at 30% 30%, #F9DDA4, #D4A15C)",
    "radial-gradient(circle at 30% 30%, #BCD8C1, #6E9B82)",
    "radial-gradient(circle at 30% 30%, #E5B8D1, #B37597)",
    "radial-gradient(circle at 30% 30%, #C89F82, #8A6048)",
    "radial-gradient(circle at 30% 30%, #A8C5D6, #6088A6)",
    "radial-gradient(circle at 30% 30%, #F4CBA6, #C08858)",
    "radial-gradient(circle at 30% 30%, #D8C0E5, #8B6CA0)",
    "radial-gradient(circle at 30% 30%, #E8A8A8, #B05858)",
    "radial-gradient(circle at 30% 30%, #B8D8B8, #6B9068)",
    "radial-gradient(circle at 30% 30%, #E8C890, #B8904A)",
    "radial-gradient(circle at 30% 30%, #C4A8D4, #7858A0)",
  ];

  const SEED_PEOPLE = [];

  // ——— Storage ———
  function loadPeople() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return null;
      return parsed;
    } catch { return null; }
  }
  function savePeople() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(PEOPLE)); } catch {}
  }

  let PEOPLE = loadPeople();
  if (!PEOPLE) {
    PEOPLE = JSON.parse(JSON.stringify(SEED_PEOPLE));
    savePeople();
  }

  // ——— Enrichment: next occurrence, days-until ———
  function enrich(people) {
    const todayMS = TODAY.getTime();
    const y = TODAY.getFullYear();
    return people.map(p => {
      let day = p.d;
      // leap-day clamp
      const candidate = new Date(y, p.m - 1, day);
      if (candidate.getMonth() !== p.m - 1) day = 28;
      let next = new Date(y, p.m - 1, day);
      next.setHours(0, 0, 0, 0);
      if (next.getTime() < todayMS) {
        const ny = y + 1;
        let day2 = p.d;
        const c2 = new Date(ny, p.m - 1, day2);
        if (c2.getMonth() !== p.m - 1) day2 = 28;
        next = new Date(ny, p.m - 1, day2);
        next.setHours(0, 0, 0, 0);
      }
      const days = Math.round((next - todayMS) / 86400000);
      return { ...p, next, days };
    });
  }
  let DATA = [];
  function refreshData() {
    DATA = enrich(PEOPLE).sort((a, b) => a.days - b.days);
  }
  refreshData();

  // ——— View switching ———
  const nav = document.getElementById('nav');
  nav.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    switchView(b.dataset.view);
  });

  function switchView(view) {
    document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('active', b.dataset.view === view));
    document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + view));
    document.querySelectorAll('#tw-view button').forEach(b => b.classList.toggle('active', b.dataset.view === view));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, s => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[s]));
  }

  // ——— Hero ———
  function renderHero() {
    const el = document.getElementById('hero');
    if (!DATA.length) {
      el.innerHTML = `
        <div>
          <div class="eyebrow"><span class="dot" style="background:var(--cherry)"></span>Welcome to Cake Day</div>
          <h1>Never miss a <em>birthday</em> again.</h1>
        </div>

        <svg class="candle-deco" width="220" height="220" viewBox="0 0 220 220" aria-hidden="true">
          <circle cx="160" cy="60" r="50" fill="#FFD866" opacity="0.5"></circle>
          <circle cx="180" cy="30" r="20" fill="#E8506E" opacity="0.4"></circle>
          <circle cx="130" cy="90" r="12" fill="#9BCFA4" opacity="0.5"></circle>
        </svg>

        <div class="who">
          <div class="meta">
            <div class="name-line" style="font-size: 22px;">Add your first person below.</div>
            <div class="sub">Track birthdays, save gift ideas, and keep a quiet record of the people you care about — all stored on your device.</div>
          </div>
        </div>

        <div class="cta-row">
          <button class="btn btn-primary" onclick="document.getElementById('qa-name').focus()">+ Add someone</button>
          <button class="btn btn-ghost" onclick="switchView('grid')">See the layout</button>
        </div>`;
      return;
    }
    const p = DATA[0];
    const daysText = p.days === 0 ? "today" : p.days === 1 ? "tomorrow" : "in " + p.days + " days";
    const dowWord = p.days === 0 ? "today" : p.days === 1 ? "tomorrow" : DOW_LONG[p.next.getDay()];
    const hours = Math.max(0, 23 - new Date().getHours());
    const minutes = Math.max(0, 59 - new Date().getMinutes());

    el.innerHTML = `
      <div>
        <div class="eyebrow">
          <span class="dot" style="background:var(--cherry)"></span>
          Next up · ${daysText}
        </div>
        <h1>${escapeHtml(p.name.split(' ')[0])}'s <em>birthday</em> is ${escapeHtml(dowWord)}.</h1>
      </div>

      <svg class="candle-deco" width="220" height="220" viewBox="0 0 220 220" aria-hidden="true">
        <circle cx="160" cy="60" r="50" fill="#FFD866" opacity="0.5"></circle>
        <circle cx="180" cy="30" r="20" fill="#E8506E" opacity="0.4"></circle>
        <circle cx="130" cy="90" r="12" fill="#9BCFA4" opacity="0.5"></circle>
      </svg>

      <div class="who">
        <div class="av" style="background: ${AVATARS[p.av % AVATARS.length]};"></div>
        <div class="meta">
          <div class="name-line">${escapeHtml(p.name)}</div>
          <div class="sub">${escapeHtml(DOW_LONG[p.next.getDay()])}, ${MONTHS[p.m-1]} ${p.d} · ${p.gifts.length} gift idea${p.gifts.length===1?'':'s'} saved</div>
        </div>
      </div>

      <div class="cta-row">
        <button class="btn btn-primary" onclick="openPerson(0)">Open ${escapeHtml(p.name.split(' ')[0])}'s page</button>
        <button class="btn btn-ghost" onclick="openPerson(0)">+ Add a gift idea</button>
      </div>

      <div class="countdown">
        <div class="unit"><b>${String(Math.max(0,p.days)).padStart(2,'0')}</b><span>days</span></div>
        <div class="unit"><b>${String(hours).padStart(2,'0')}</b><span>hrs</span></div>
        <div class="unit"><b>${String(minutes).padStart(2,'0')}</b><span>min</span></div>
      </div>
    `;
  }

  // ——— Stats ———
  function renderStats() {
    const el = document.getElementById('stats-wrap');
    const m = TODAY.getMonth() + 1;
    const thisMonthAll = PEOPLE.filter(p => p.m === m);
    const thisMonthTotal = thisMonthAll.length;
    const thisMonthPassed = DATA.filter(p => p.m === m && p.days < 0 || (p.m === m && p.days > 200)).length;
    const upcomingThisMonth = DATA.filter(p => p.m === m && p.days >= 0 && p.days <= 31).length;
    const wished = Math.max(0, thisMonthTotal - upcomingThisMonth);
    const toGo = upcomingThisMonth;

    let ideaCount = 0, peopleWithIdeas = 0;
    PEOPLE.forEach(p => {
      const active = (p.gifts || []).filter(g => !g.done).length;
      ideaCount += active;
      if (active > 0) peopleWithIdeas++;
    });

    const totalPeople = PEOPLE.length;
    const rels = new Set(PEOPLE.map(p => p.rel));

    const onTime = DATA.filter(p => p.gifts && p.gifts.some(g => g.done)).length;

    el.innerHTML = `
      <div class="stats" style="grid-template-columns: 1fr 1fr;">
        <div class="stat">
          <div class="label"><span class="dot" style="background:var(--strawberry)"></span>This month</div>
          <div class="val">${thisMonthTotal}<span class="unit">birthday${thisMonthTotal===1?'':'s'}</span></div>
          <div class="trend">${wished} already wished · ${toGo} to go</div>
        </div>
        <div class="stat">
          <div class="label"><span class="dot" style="background:var(--peach)"></span>Ideas saved</div>
          <div class="val">${ideaCount}<span class="unit">gift${ideaCount===1?'':'s'}</span></div>
          <div class="trend">Across ${peopleWithIdeas} ${peopleWithIdeas===1?'person':'people'}</div>
        </div>
      </div>
      <div class="stats" style="grid-template-columns: 1fr 1fr;">
        <div class="stat">
          <div class="label"><span class="dot" style="background:var(--butter)"></span>Tracked</div>
          <div class="val">${totalPeople}<span class="unit">people</span></div>
          <div class="trend">${Array.from(rels).slice(0,3).join(', ') || '—'}</div>
        </div>
        <div class="stat">
          <div class="label"><span class="dot" style="background:var(--mint-sprinkle)"></span>Streak</div>
          <div class="val">${onTime}<span class="unit">on-time</span></div>
          <div class="trend">Gifts wrapped / delivered</div>
        </div>
      </div>
    `;
  }

  // ——— Month strip ———
  function renderMonthStrip() {
    const el = document.getElementById('month-strip');
    const label = document.getElementById('month-label');
    if (label) label.textContent = MONTHS[TODAY.getMonth()];

    const y = TODAY.getFullYear(), m = TODAY.getMonth();
    const thisMonth = DATA.filter(p => p.m === m + 1 && (p.next.getFullYear() === y || p.days >= 0))
      .sort((a, b) => a.d - b.d);
    const upcoming = thisMonth.filter(p => p.days >= 0).slice(0, 4);
    // also surface already-passed this month
    const passed = PEOPLE.filter(p => p.m === m + 1).map(p => {
      const d = new Date(y, p.m - 1, p.d); d.setHours(0,0,0,0);
      const days = Math.round((d - TODAY) / 86400000);
      return { ...p, next: d, days };
    }).filter(p => p.days < 0).sort((a,b) => b.d - a.d);

    const cards = upcoming.length >= 4 ? upcoming : [...upcoming, ...passed].slice(0, 4);

    if (!cards.length) {
      el.innerHTML = `<div class="month-card" style="grid-column: 1 / -1; text-align:center; padding: 32px;">
        <div class="when">No birthdays</div>
        <div class="name">Nothing in ${MONTHS[m]}</div>
        <div class="age">Enjoy the quiet month.</div>
      </div>`;
      return;
    }

    el.innerHTML = cards.map(p => {
      const today = p.days === 0;
      const past = p.days < 0;
      const when = today ? "Today" : past ? MONTHS_SHORT[p.m-1] + " " + p.d + " · passed" : MONTHS_SHORT[p.m-1] + " " + p.d;
      const badge = today ? "🎂 Today" : past ? "Wished" : p.days + "d away";
      const idx = DATA.findIndex(x => x.name === p.name && x.m === p.m && x.d === p.d);
      return `
        <div class="month-card ${today ? 'today' : ''}" onclick="openPerson(${idx})">
          <div class="top">
            <div class="when">${escapeHtml(when)}</div>
            <div class="badge">${escapeHtml(badge)}</div>
          </div>
          <div class="av" style="background: ${AVATARS[p.av % AVATARS.length]}"></div>
          <div>
            <div class="name">${escapeHtml(p.name)}</div>
            <div class="age">${escapeHtml(p.rel)}</div>
          </div>
        </div>
      `;
    }).join('');
  }

  // ——— Upcoming list ———
  function renderUpcoming() {
    const el = document.getElementById('upcoming-list');
    const rows = DATA.filter(p => p.days >= 0).slice(0, 6);
    if (!rows.length) {
      el.innerHTML = `<div style="padding: 20px; text-align: center; color: var(--ink-faint);">No upcoming birthdays.</div>`;
      return;
    }
    el.innerHTML = rows.map(p => {
      const close = p.days <= 7;
      const daysText = p.days === 0 ? "Today" : p.days === 1 ? "Tomorrow" : "in " + p.days + " days";
      const giftCount = (p.gifts || []).length;
      const dots = Array.from({length: 3}, (_, i) => `<span class="gd ${i < giftCount ? '' : 'empty'}"></span>`).join('');
      const idx = DATA.indexOf(p);
      return `
        <div class="upcoming-row" onclick="openPerson(${idx})">
          <div class="date-tile">
            <div class="m">${MONTHS_SHORT[p.m-1]}</div>
            <div class="d">${p.d}</div>
            <div class="dow">${DOW[p.next.getDay()]}</div>
          </div>
          <div class="up-person">
            <div class="av" style="background: ${AVATARS[p.av % AVATARS.length]}"></div>
            <div>
              <div class="who-name">${escapeHtml(p.name)}</div>
              <div class="who-sub"><span class="tag">${escapeHtml(p.rel)}</span></div>
            </div>
          </div>
          <div class="gift-dots">${dots}<span class="count">${giftCount} idea${giftCount===1?'':'s'}</span></div>
          <div class="days-left ${close ? 'close' : ''}">${daysText}</div>
        </div>
      `;
    }).join('');
  }

  // ——— Next-up card (replaces milestone since we no longer track age) ———
  function renderMilestone() {
    const el = document.getElementById('milestone-card');
    const p = DATA.filter(p => p.days >= 0).sort((a,b) => a.days - b.days)[0];
    if (!p) { el.style.display = 'none'; el.innerHTML = ''; return; }
    el.style.display = '';
    el.innerHTML = `
      <h3>Coming up</h3>
      <div class="big">${p.days === 0 ? '🎂' : p.days}</div>
      <p>${escapeHtml(p.name.split(' ')[0])}'s birthday is ${p.days === 0 ? '<b style="color: var(--butter);">today</b>!' : p.days === 1 ? '<b style="color: var(--butter);">tomorrow</b>.' : `in <b style="color: var(--butter);">${p.days} days</b>.`} Might be time to start planning something special.</p>
      <div class="who-row">
        <div class="av" style="background: ${AVATARS[p.av % AVATARS.length]};"></div>
        <b>${escapeHtml(p.name)}</b>
      </div>
    `;
  }

  // ——— Gift drafts (4 most-recent non-done ideas across upcoming people) ———
  function renderGiftDrafts() {
    const el = document.getElementById('gift-drafts');
    const drafts = [];
    DATA.filter(p => p.days >= 0).forEach(p => {
      (p.gifts || []).forEach(g => {
        if (g.done) return;
        drafts.push({ p, g });
      });
    });
    const top = drafts.slice(0, 4);
    if (!top.length) {
      el.innerHTML = `<div style="font: 500 13px/1.4 var(--ui); color: var(--ink-faint);">No gift drafts yet. Open someone's page to jot one down.</div>`;
      return;
    }
    el.innerHTML = top.map(({ p, g }) => {
      const when = p.days === 0 ? 'Today' : p.days === 1 ? 'Tomorrow' : MONTHS_SHORT[p.m-1] + ' ' + p.d;
      return `
        <div class="gift-draft">
          <div class="tag-av" style="background: ${AVATARS[p.av % AVATARS.length]};"></div>
          <div class="idea">
            ${escapeHtml(g.text)}
            <span class="for">For ${escapeHtml(p.name.split(' ')[0])} · ${escapeHtml(when)}</span>
          </div>
          <span class="status ${g.status}">${escapeHtml(g.status.charAt(0).toUpperCase() + g.status.slice(1))}</span>
        </div>
      `;
    }).join('');
  }

  // ——— Year bars ———
  function renderYearBars() {
    const el = document.getElementById('year-bars');
    const sub = document.getElementById('year-sub');
    const counts = Array.from({length: 12}, (_, i) => PEOPLE.filter(p => p.m === i + 1).length);
    const max = Math.max(...counts, 1);
    const busiest = counts.indexOf(Math.max(...counts));
    if (sub) sub.textContent = `${PEOPLE.length} birthdays across ${counts.filter(c=>c>0).length} month${counts.filter(c=>c>0).length===1?'':'s'}. ${MONTHS[busiest]} is looking busy.`;
    el.innerHTML = counts.map((c, i) => {
      const h = Math.max(8, (c / max) * 60);
      const now = i === TODAY.getMonth();
      return `<div class="mb ${now ? 'now' : ''}" style="height: ${h}px" title="${c} birthdays in ${MONTHS[i]}"><span>${MONTHS_SHORT[i][0]}</span></div>`;
    }).join('');
  }

  // ——— Timeline view ———
  function renderTimeline() {
    const el = document.getElementById('timeline');
    const meta = document.getElementById('timeline-meta');
    const months = new Set(PEOPLE.map(p => p.m));
    if (meta) meta.textContent = `${PEOPLE.length} people · ${months.size} month${months.size===1?'':'s'}`;

    const byMonth = {};
    DATA.forEach(p => {
      const key = p.next.getFullYear() + '-' + p.m;
      if (!byMonth[key]) byMonth[key] = { year: p.next.getFullYear(), m: p.m, items: [] };
      byMonth[key].items.push(p);
    });
    const sorted = Object.values(byMonth).sort((a, b) => (a.year - b.year) || (a.m - b.m));
    if (!sorted.length) {
      el.innerHTML = `<div style="padding: 40px; text-align: center; color: var(--ink-faint);">No birthdays yet.</div>`;
      return;
    }
    el.innerHTML = sorted.map(grp => {
      grp.items.sort((a, b) => a.d - b.d);
      return `
        <div class="timeline-month">
          <div class="m-label">${MONTHS[grp.m-1]}<small>${grp.year}</small></div>
          ${grp.items.map(p => `
            <div class="timeline-item ${p.days < 0 ? 'past' : ''}" onclick="openPerson(${DATA.indexOf(p)})">
              <div class="dnum">${p.d}<small>${DOW[p.next.getDay()]}</small></div>
              <div class="up-person">
                <div class="av" style="background: ${AVATARS[p.av % AVATARS.length]}"></div>
                <div>
                  <div class="who-name">${escapeHtml(p.name)}</div>
                  <div class="who-sub"><span class="tag">${escapeHtml(p.rel)}</span> ${(p.gifts||[]).length} gift idea${(p.gifts||[]).length===1?'':'s'}</div>
                </div>
              </div>
              <div class="days-left ${p.days <= 7 && p.days >= 0 ? 'close' : ''}">
                ${p.days < 0 ? 'passed' : p.days === 0 ? 'Today' : 'in ' + p.days + 'd'}
              </div>
            </div>
          `).join('')}
        </div>
      `;
    }).join('');
  }

  // ——— Calendar view ———
  let CAL_Y = TODAY.getFullYear(), CAL_M = TODAY.getMonth();
  function renderCalendar() {
    const el = document.getElementById('cal-grid');
    const title = document.getElementById('cal-title');
    if (title) title.textContent = `${MONTHS[CAL_M]} ${CAL_Y}`;

    const first = new Date(CAL_Y, CAL_M, 1);
    const daysInMonth = new Date(CAL_Y, CAL_M + 1, 0).getDate();
    const startDow = first.getDay();
    const prevDays = new Date(CAL_Y, CAL_M, 0).getDate();

    let html = DOW.map(d => `<div class="cal-dow">${d}</div>`).join('');
    for (let i = startDow - 1; i >= 0; i--) {
      html += `<div class="cal-cell out"><div class="dnum">${prevDays - i}</div></div>`;
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const bds = PEOPLE.map((p, i) => ({ p, i })).filter(x => x.p.m === CAL_M + 1 && x.p.d === d);
      const today = (d === TODAY.getDate() && CAL_Y === TODAY.getFullYear() && CAL_M === TODAY.getMonth());
      const hasBd = bds.length > 0;
      const avs = bds.slice(0, 3).map(x => `<div class="av" style="background: ${AVATARS[x.p.av % AVATARS.length]}"></div>`).join('');
      const plus = bds.length > 3 ? `<span class="plus">+${bds.length - 3}</span>` : '';
      let onclick = '';
      if (hasBd) {
        const dataIdx = DATA.findIndex(x => x.name === bds[0].p.name && x.m === bds[0].p.m && x.d === bds[0].p.d);
        if (dataIdx >= 0) onclick = `onclick="openPerson(${dataIdx})"`;
      }
      html += `<div class="cal-cell ${today ? 'today' : ''} ${hasBd ? 'has-bd' : ''}" ${onclick}>
        <div class="dnum">${d}</div>
        ${hasBd ? `<div class="bd">${avs}${plus}</div>` : ''}
      </div>`;
    }
    const totalCells = startDow + daysInMonth;
    const trail = (7 - (totalCells % 7)) % 7;
    for (let i = 1; i <= trail; i++) {
      html += `<div class="cal-cell out"><div class="dnum">${i}</div></div>`;
    }
    el.innerHTML = html;
  }
  function calPrev() { CAL_M--; if (CAL_M < 0) { CAL_M = 11; CAL_Y--; } renderCalendar(); }
  function calNext() { CAL_M++; if (CAL_M > 11) { CAL_M = 0; CAL_Y++; } renderCalendar(); }

  // ——— People grid ———
  function renderGrid() {
    const el = document.getElementById('people-grid');
    if (!DATA.length) {
      el.innerHTML = `<div style="grid-column: 1 / -1; text-align: center; padding: 40px; color: var(--ink-faint);">No one yet. Add someone above.</div>`;
      return;
    }
    el.innerHTML = DATA.map(p => {
      const daysText = p.days === 0 ? "Today 🎂" : p.days === 1 ? "Tomorrow" : p.days <= 30 ? `in ${p.days} days` : `${MONTHS_SHORT[p.m-1]} ${p.d}`;
      return `
        <div class="person-card" onclick="openPerson(${DATA.indexOf(p)})">
          <div class="av" style="background: ${AVATARS[p.av % AVATARS.length]}"></div>
          <div>
            <div class="name">${escapeHtml(p.name)}</div>
            <div class="dob">${MONTHS_SHORT[p.m-1]} ${p.d}</div>
          </div>
          <div class="tags">
            <span class="tag">${escapeHtml(p.rel)}</span>
            <span class="tag">${(p.gifts||[]).length} gift${(p.gifts||[]).length===1?'':'s'}</span>
          </div>
          <div class="countdown-pill">${daysText}</div>
        </div>
      `;
    }).join('');
  }

  // ——— Person detail modal ———
  let CURRENT_PERSON = null;
  function openPerson(idx) {
    if (idx < 0 || idx >= DATA.length) return;
    CURRENT_PERSON = idx;
    renderPerson();
    document.getElementById('modal-scrim').classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function closePerson() {
    document.getElementById('modal-scrim').classList.remove('open');
    document.body.style.overflow = '';
    CURRENT_PERSON = null;
  }
  function renderPerson() {
    if (CURRENT_PERSON === null) return;
    const p = DATA[CURRENT_PERSON];
    const el = document.getElementById('person-detail');
    const coverVar = (p.av % 4) + 1;
    const daysLabel = p.days === 0 ? "🎂 it's today!" : p.days < 0 ? "days since" : "until cake";
    const activeGifts = (p.gifts || []).filter(g => !g.done).length;

    el.innerHTML = `
      <div class="pd-cover variant-${coverVar}">
        <svg width="100%" height="100%" viewBox="0 0 860 180" preserveAspectRatio="none" style="position: absolute; inset: 0;">
          <g opacity="0.4">
            <rect x="40" y="30" width="14" height="5" rx="2" fill="#FFF6EA" transform="rotate(25 40 30)"/>
            <rect x="140" y="90" width="14" height="5" rx="2" fill="#FFD866" transform="rotate(-40 140 90)"/>
            <circle cx="280" cy="50" r="4" fill="#FFF6EA"/>
            <rect x="420" y="120" width="10" height="4" rx="2" fill="#FFF6EA" transform="rotate(60 420 120)"/>
            <circle cx="560" cy="40" r="3" fill="#FFF6EA"/>
            <rect x="680" y="100" width="12" height="5" rx="2" fill="#FFD866" transform="rotate(-20 680 100)"/>
            <circle cx="800" cy="60" r="5" fill="#FFF6EA"/>
          </g>
        </svg>
      </div>
      <button class="pd-close" onclick="closePerson()">✕</button>
      <div class="pd-body">
        <div class="pd-av" style="background: ${AVATARS[p.av % AVATARS.length]}"></div>
        <div class="pd-head">
          <div>
            <h2 class="pd-name">${escapeHtml(p.name)}</h2>
            <div class="pd-sub">
              <span>${MONTHS[p.m-1]} ${p.d}</span>
              <span class="dot-sep">·</span>
              <span>${escapeHtml(p.rel)}</span>
              ${p.notes ? `<span class="dot-sep">·</span><span>${escapeHtml(p.notes)}</span>` : ''}
            </div>
          </div>
          <div class="pd-countdown">
            <b>${Math.abs(p.days)}</b>
            <span>${daysLabel}</span>
          </div>
        </div>
        <div class="pd-meta">
          <div>
            <label>Birthday</label>
            <p>${MONTHS[p.m-1]} ${p.d}</p>
          </div>
          <div>
            <label>Day of week</label>
            <p>${DOW_LONG[p.next.getDay()]}</p>
          </div>
          <div>
            <label>Reminder</label>
            <p>1 week before</p>
          </div>
        </div>

        <div class="pd-section-head">
          <h3>Gift ideas</h3>
          <span class="count">${activeGifts} active · ${(p.gifts||[]).length} total</span>
        </div>

        <div id="gifts-list">
          ${(p.gifts || []).map((g, i) => `
            <div class="gift-note ${g.done ? 'done' : ''}">
              <button class="gn-check" onclick="toggleGift(${i})">✓</button>
              <div class="gn-body">
                <div class="gn-text">${escapeHtml(g.text)}</div>
                <div class="gn-meta">
                  <span class="status ${g.status}">${escapeHtml(g.status)}</span>
                  <button class="gn-cycle" onclick="cycleStatus(${i})" style="background:transparent;border:0;color:var(--ink-faint);cursor:pointer;font:500 11px/1 var(--ui);">change</button>
                </div>
              </div>
              <button class="gn-del" onclick="deleteGift(${i})" aria-label="Delete">✕</button>
            </div>
          `).join('')}
        </div>

        <div class="add-gift">
          <span style="font-size: 18px;">💭</span>
          <input type="text" id="new-gift" placeholder="Jot down a gift idea…" onkeydown="if(event.key==='Enter') addGift()" />
          <button onclick="addGift()">Add idea</button>
        </div>
      </div>
    `;
  }
  function savePersonEdit() {
    // mirror DATA changes back into PEOPLE by matching name/m/d
    const p = DATA[CURRENT_PERSON];
    const srcIdx = PEOPLE.findIndex(x => x.name === p.name && x.m === p.m && x.d === p.d);
    if (srcIdx >= 0) {
      PEOPLE[srcIdx].gifts = p.gifts;
    }
    savePeople();
  }
  function toggleGift(i) {
    const p = DATA[CURRENT_PERSON];
    p.gifts[i].done = !p.gifts[i].done;
    savePersonEdit();
    renderPerson();
    // refresh dashboard widgets that depend on gifts
    renderGiftDrafts();
    renderUpcoming();
    renderStats();
  }
  function cycleStatus(i) {
    const p = DATA[CURRENT_PERSON];
    const order = ['idea', 'bought', 'wrapped'];
    const cur = p.gifts[i].status;
    p.gifts[i].status = order[(order.indexOf(cur) + 1) % order.length];
    savePersonEdit();
    renderPerson();
    renderGiftDrafts();
  }
  function deleteGift(i) {
    const p = DATA[CURRENT_PERSON];
    p.gifts.splice(i, 1);
    savePersonEdit();
    renderPerson();
    renderGiftDrafts();
    renderUpcoming();
    renderStats();
  }
  function addGift() {
    const input = document.getElementById('new-gift');
    const v = input.value.trim();
    if (!v) return;
    DATA[CURRENT_PERSON].gifts.push({ text: v, status: "idea", done: false });
    savePersonEdit();
    renderPerson();
    renderGiftDrafts();
    renderUpcoming();
    renderStats();
    setTimeout(() => {
      const ng = document.getElementById('new-gift');
      if (ng) ng.focus();
    }, 50);
  }

  // ——— MM/DD validation ———
  // Returns {m, d} on valid MM/DD input, or null with an error reason
  function parseMonthDay(input) {
    const s = (input || '').trim();
    if (!s) return { error: 'Please enter a birthday in MM/DD format.' };
    const m = s.match(/^(\d{1,2})[\/\-\.\s](\d{1,2})$/);
    if (!m) return { error: 'Use MM/DD format (e.g., 05/14).' };
    const month = parseInt(m[1], 10);
    const day = parseInt(m[2], 10);
    if (isNaN(month) || month < 1 || month > 12) return { error: 'Month must be between 01 and 12.' };
    if (isNaN(day) || day < 1 || day > 31) return { error: 'Day must be between 01 and 31.' };
    // per-month day cap (Feb max 29 to allow leap)
    const maxDays = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    if (day > maxDays[month - 1]) return { error: `${MONTHS[month - 1]} only has ${maxDays[month - 1]} days.` };
    return { m: month, d: day };
  }

  // Auto-format input as user types: 5 -> 05, 514 -> 05/14
  function formatDateInput(el) {
    let v = el.value.replace(/[^\d\/]/g, '');
    if (v.length >= 2 && !v.includes('/')) {
      v = v.slice(0, 2) + '/' + v.slice(2);
    }
    if (v.length > 5) v = v.slice(0, 5);
    el.value = v;
  }
  const dateInputEl = document.getElementById('qa-date');
  if (dateInputEl) {
    dateInputEl.addEventListener('input', () => {
      formatDateInput(dateInputEl);
      dateInputEl.classList.remove('input-error');
    });
  }

  // ——— Quick add ———
  function quickAdd() {
    const nameEl = document.getElementById('qa-name');
    const dateEl = document.getElementById('qa-date');
    const name = nameEl.value.trim();
    if (!name) { nameEl.focus(); return; }

    const parsed = parseMonthDay(dateEl.value);
    if (parsed.error) {
      dateEl.classList.add('input-error');
      dateEl.focus();
      // lightweight inline message via title + alert fallback
      dateEl.setAttribute('title', parsed.error);
      alert(parsed.error);
      return;
    }
    dateEl.classList.remove('input-error');
    dateEl.removeAttribute('title');

    const rel = document.getElementById('qa-relation').textContent.replace('▾','').trim();
    const newP = {
      name, m: parsed.m, d: parsed.d,
      rel, notes: "",
      av: Math.floor(Math.random() * AVATARS.length),
      gifts: []
    };
    PEOPLE.push(newP);
    savePeople();
    refreshData();
    nameEl.value = '';
    dateEl.value = '';
    renderAll();
    flashConfetti();
  }
  function flashConfetti() {
    const q = document.getElementById('quickadd');
    q.style.transition = 'background 0.3s ease';
    q.style.background = 'var(--butter)';
    setTimeout(() => { q.style.background = ''; }, 400);
  }

  // Relation cycle
  document.getElementById('qa-relation').addEventListener('click', function () {
    const cur = this.textContent.replace('▾','').trim();
    const next = { Friend: "Family", Family: "Coworker", Coworker: "Other", Other: "Friend" }[cur] || "Friend";
    this.textContent = next + ' ▾';
  });

  // ——— Tweaks ———
  function closeTweaks() {
    document.getElementById('tweaks').classList.remove('open');
  }
  function toggleTweaks() {
    document.getElementById('tweaks').classList.toggle('open');
  }
  document.getElementById('tw-view').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    switchView(b.dataset.view);
  });
  document.getElementById('tw-font').addEventListener('change', (e) => {
    document.body.dataset.font = e.target.value;
    try { localStorage.setItem('cakeday.font', e.target.value); } catch {}
  });

  // Restore font preference
  try {
    const savedFont = localStorage.getItem('cakeday.font');
    if (savedFont) {
      document.body.dataset.font = savedFont;
      const sel = document.getElementById('tw-font');
      if (sel) sel.value = savedFont;
    }
  } catch {}

  // ——— Render all ———
  function renderAll() {
    refreshData();
    renderHero();
    renderStats();
    renderMonthStrip();
    renderUpcoming();
    renderMilestone();
    renderGiftDrafts();
    renderYearBars();
    renderTimeline();
    renderCalendar();
    renderGrid();
  }
  renderAll();

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closePerson();
      closeTweaks();
    }
    if (e.key === 't' || e.key === 'T') {
      const tag = (document.activeElement && document.activeElement.tagName) || '';
      if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
        toggleTweaks();
      }
    }
  });

  // Expose for inline handlers
  window.switchView = switchView;
  window.openPerson = openPerson;
  window.closePerson = closePerson;
  window.toggleGift = toggleGift;
  window.cycleStatus = cycleStatus;
  window.deleteGift = deleteGift;
  window.addGift = addGift;
  window.quickAdd = quickAdd;
  window.closeTweaks = closeTweaks;
  window.calPrev = calPrev;
  window.calNext = calNext;
})();
