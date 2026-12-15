/* حصة — التطبيق */
(function () {
  const H = window.HISSA;
  const F = H.flags || { accounts: false, paywall: false };
  const $ = (sel, root) => (root || document).querySelector(sel);
  const view = $('#view');
  const KEY = 'hissa.v1';

  /* ---------------- index ---------------- */
  const LESSONS = {};   // lessonId -> {lesson, course, subject, index}
  const COURSES = {};
  const SUBJ = {};
  const EXAMS = {};
  const SEEN = new Set();

  Object.keys(H.subjects).forEach(sid => {
    const subj = H.subjects[sid];
    if (SEEN.has(sid)) return;
    SEEN.add(sid);
    SUBJ[sid] = subj;
    subj.courses.forEach(course => {
      const cpath = sid + '/' + course.id;
      course.path = cpath;
      course.subject = subj;
      COURSES[cpath] = course;
      course.lessons.forEach((lesson, li) => {
        lesson.path = cpath + '/' + li;
        lesson.course = course;
        lesson.subject = subj;
        lesson.index = li;
        LESSONS[lesson.path] = lesson;
        lesson.sections.forEach((sec, si) => {
          sec.path = lesson.path + '/' + si;
          sec.items.forEach((item, ii) => {
            item.path = sec.path + '/' + ii;
            item.lesson = lesson;
            item.section = sec;
            item.label = item.type === 'video' ? 'فيديو' : item.type === 'file' ? 'ملف' : 'امتحان';
            if (item.type === 'exam') {
              item.marks = item.questions.length;
              EXAMS[item.path] = item;
            }
          });
        });
      });
    });
  });

  /* ---------------- state ---------------- */
  const DEF = { theme: 'auto', done: {}, exams: {}, last: null, pos: {}, rate: 1, account: { active: false, plan: null } };
  let st = load();
  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
      return Object.assign({}, DEF, raw, { done: raw.done || {}, exams: raw.exams || {}, pos: raw.pos || {}, account: raw.account || { active: false, plan: null } });
    } catch (e) { return Object.assign({}, DEF); }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }

  /* ---------------- theme ---------------- */
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  function applyTheme() {
    const dark = st.theme === 'dark' || (st.theme === 'auto' && mq.matches);
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    $('#themeBtn').innerHTML = dark ? ico('sun') : ico('moon');
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#100E0C' : '#F5F2EA');
  }
  $('#themeBtn').addEventListener('click', () => {
    const dark = document.documentElement.getAttribute('data-theme') === 'dark';
    st.theme = dark ? 'light' : 'dark';
    save(); applyTheme();
  });
  mq.addEventListener && mq.addEventListener('change', () => { if (st.theme === 'auto') applyTheme(); });

  /* ---------------- icons (own set) ---------------- */
  function ico(name, size) {
    const s = size || 20;
    const p = {
      atom: '<circle cx="12" cy="12" r="2.6"/><ellipse cx="12" cy="12" rx="9" ry="3.6"/><ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(120 12 12)"/>',
      flask: '<path d="M9 3h6"/><path d="M10 3v5.2L5.6 17a2 2 0 0 0 1.8 3h9.2a2 2 0 0 0 1.8-3L14 8.2V3"/><path d="M7.5 14h9"/>',
      bolt: '<path d="M13.5 2.5 5 13.5h5.5L10 21.5 19 10.5h-5.5z"/>',
      leaf: '<path d="M4 20c0-8 5-14 16-15 1 10-4 16-11 16"/><path d="M4 20c3-5 6-8 11-10"/>',
      book: '<path d="M12 6.5C10.5 5 8.5 4.5 4 4.5v13c4.5 0 6.5.5 8 2 1.5-1.5 3.5-2 8-2v-13c-4.5 0-6.5.5-8 2z"/><path d="M12 6.5v13"/>',
      pen: '<path d="M16 3.5 20.5 8 8.5 20H4v-4.5z"/><path d="M13.5 6l4.5 4.5"/>',
      globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.6 2.6 2.6 15.4 0 18-2.6-2.6-2.6-15.4 0-18z"/>',
      flag: '<path d="M5 21V4"/><path d="M5 5h11l-1.6 4L16 13H5"/>',
      ruler: '<rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="M8 8h8M8 12h3M13 12h3M8 16h8"/>',
      chart: '<path d="M4 20V6"/><path d="M4 20h16"/><rect x="7" y="12" width="3" height="5"/><rect x="12" y="9" width="3" height="8"/><rect x="17" y="5" width="3" height="12"/>',
      play: '<path d="M8 5.5v13l11-6.5z"/>',
      file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><path d="M9 12h6M9 16h4"/>',
      exam: '<rect x="4" y="4" width="16" height="16" rx="2.5"/><path d="M8 11.5l2.5 2.5L16 8.5"/>',
      check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
      chev: '<path d="M6 9.5l6 6 6-6"/>',
      back: '<path d="M10 6l6 6-6 6"/>',
      fwd: '<path d="M14 6l-6 6 6 6"/>',
      sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.2 5.2l1.4 1.4M17.4 17.4l1.4 1.4M18.8 5.2l-1.4 1.4M6.6 17.4l-1.4 1.4"/>',
      moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/>',
      ext: '<path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/>',
      clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3 2"/>'
    }[name] || p.book || '';
    return '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s + '" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  }
  function icoFill(name, size) {
    if (name === 'play') return '<svg viewBox="0 0 24 24" width="' + size + '" height="' + size + '" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>';
    return ico(name, size);
  }

  /* ---------------- progress ---------------- */
  function isDone(item) { return !!st.done[item.path]; }
  function examResult(item) { return st.exams[item.path] || null; }
  function itemsOf(lesson) { return lesson.sections.flatMap(s => s.items); }
  function lessonStats(lesson) {
    const items = itemsOf(lesson);
    const done = items.filter(isDone).length;
    return { total: items.length, done, pct: items.length ? Math.round(done * 100 / items.length) : 0 };
  }
  function courseStats(course) {
    let total = 0, done = 0;
    course.lessons.forEach(l => { const s = lessonStats(l); total += s.total; done += s.done; });
    return { total, done, pct: total ? Math.round(done * 100 / total) : 0, lessons: course.lessons.length };
  }
  function subjectStats(subject) {
    let total = 0, done = 0, lessons = 0, minutes = 0;
    subject.courses.forEach(c => {
      c.lessons.forEach(l => {
        lessons++;
        l.sections.forEach(s => s.items.forEach(i => {
          total++; if (isDone(i)) done++;
          if (i.type === 'video') minutes += dur(i.d);
        }));
      });
    });
    return { total, done, lessons, courses: subject.courses.length, minutes, pct: total ? Math.round(done * 100 / total) : 0 };
  }
  function dur(str) {
    if (!str) return 0;
    const p = String(str).split(':').map(Number);
    return p.length === 3 ? p[0] * 60 + p[1] : (p.length === 2 ? p[0] : 0);
  }
  function minutesOf(lesson) {
    return lesson.sections.reduce((m, s) => m + s.items.reduce((n, i) => n + (i.type === 'video' ? dur(i.d) : 0), 0), 0);
  }
  function examsOf(lesson) { return lesson.sections.reduce((n, s) => n + s.items.filter(i => i.type === 'exam').length, 0); }
  function durText(m) {
    if (!m) return '';
    const h = Math.floor(m / 60), r = m % 60;
    if (!h) return ar(r) + ' دقيقة';
    return hourWord(h) + (r ? ' و' + ar(r) + ' دقيقة' : '');
  }
  function lessonMeta(l) {
    const ex = examsOf(l);
    return [partWord(itemsOf(l).length), durText(minutesOf(l)), ex ? N(ex, 'امتحان', 'امتحانين', 'امتحانات', 'امتحانًا') : '']
      .filter(Boolean).join(' · ');
  }
  function locked(item) { return !!F.paywall && !(st.account && st.account.active); }
  function showLocked(it) {
    openSheet('الحساب مش مفعّل', '<p>الجزء ده جوه الاشتراك. حسابك لسه مش مفعّل.</p>' +
      '<p class="note">الاشتراك لسه مش متوصل بأي طريقة دفع في النسخة دي، فكل الدروس مفتوحة. أول ما يبقى فيه تحصيل، هيتفتح من هنا.</p>');
  }
  function ar(n) { return String(n).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]); }
  function pl(n, one, two, few, many) { n = Math.abs(n); return n === 1 ? one : n === 2 ? two : (n >= 3 && n <= 10) ? few : many; }
  const N = (n, one, two, few, many) => ar(n) + ' ' + pl(n, one, two, few, many);
  const lessonWord = n => N(n, 'درس', 'درسان', 'دروس', 'درسًا');
  const courseWord = n => N(n, 'كورس', 'كورس', 'كورسات', 'كورس');
  const hourWord = n => N(n, 'ساعة', 'ساعتان', 'ساعات', 'ساعة');
  const partWord = n => N(n, 'جزء', 'جزءين', 'أجزاء', 'جزءًا');
  function mark(item, on) {
    if (on === false) delete st.done[item.path]; else st.done[item.path] = Date.now();
    save();
  }
  function bar(pct, cls) {
    return '<div class="bar ' + (cls || '') + '"><i style="width:' + pct + '%"></i></div>';
  }
  function meter(pct) {
    return '<div class="meter">' + bar(pct) + '<span class="pct">' + ar(pct) + '٪</span></div>';
  }

  /* ---------------- toast / sheet ---------------- */
  let toastT;
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg; el.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 2200);
  }
  function openSheet(title, html, onMount) {
    $('#sheetTitle').textContent = title;
    $('#sheetBody').innerHTML = html;
    $('#sheet').hidden = false;
    document.body.style.overflow = 'hidden';
    if (onMount) onMount($('#sheetBody'));
  }
  function closeSheet() {
    $('#sheet').hidden = true;
    document.body.style.overflow = '';
  }
  document.addEventListener('click', e => {
    if (e.target.closest('[data-close]')) closeSheet();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });

  /* ---------------- router ---------------- */
  function go(hash) { location.hash = hash; }
  function route() {
    const raw = decodeURIComponent((location.hash || '#/').slice(2));
    const [kind, rest] = raw.includes(':') ? [raw.split(':')[0], raw.split(':').slice(1).join(':')] : ['', raw];
    window.scrollTo(0, 0);
    closeSheet();
    if (!kind) return renderHome();
    if (kind === 't') return renderTrack(rest);
    if (kind === 's') return renderSubject(rest);
    if (kind === 'c') return renderCourse(rest);
    if (kind === 'l') return renderLesson(rest);
    if (kind === 'x') return renderExam(rest);
    renderHome();
  }
  function crumbs(parts) {
    const el = $('#crumbs');
    el.innerHTML = parts.map((p, i) => {
      if (i === parts.length - 1) return '<span class="here">' + p.label + '</span>';
      return '<a href="' + p.href + '">' + p.label + '</a><span class="sep">/</span>';
    }).join('');
  }
  function setProgressBar(pct) {
    const el = $('#topProgress');
    if (pct == null) { el.hidden = true; return; }
    el.hidden = false;
    el.firstElementChild.style.width = pct + '%';
  }

  /* ---------------- home ---------------- */
  function resumeCard() {
    const last = st.last && LESSONS[st.last.path];
    if (!last) return '';
    const s = lessonStats(last);
    const next = itemsOf(last).find(i => !isDone(i)) || itemsOf(last)[0];
    return '<a class="resume" href="#/l:' + last.path + '" data-open="' + (next ? next.path : '') + '">' +
      '<span class="lbl">كمّل من حيث وقفت</span>' +
      '<h3>' + last.title + '</h3>' +
      '<span class="meta">' + last.course.teacher + ' · ' + last.subject.name + '</span>' +
      '<div class="meter">' + bar(s.pct) + '<span class="pct">' + ar(s.done) + ' من ' + ar(s.total) + '</span></div>' +
      '<span class="btn sm" style="align-self:flex-start">' + (s.done ? 'افتح الدرس' : 'ابدأ الدرس') + '</span>' +
      '</a>';
  }

  function courseCard(c) {
    const cs = courseStats(c);
    return '<a class="card" href="#/c:' + c.path + '">' +
      '<div class="card-top"><span class="card-ico">' + ico('play', 18) + '</span>' +
      '<div style="min-width:0"><h3>' + c.title + '</h3>' +
      '<p class="sub" style="margin-top:2px">' + c.teacher + ' · ' + c.subject.name + '</p></div></div>' +
      '<p class="sub">' + lessonWord(cs.lessons) + ' · ' + partWord(cs.total) + '</p>' + bar(cs.pct) +
      '<div class="row"><span>مكتمل ' + ar(cs.done) + ' من ' + partWord(cs.total) + '</span><span class="go">افتح ' + ico('fwd', 15) + '</span></div></a>';
  }
  function renderHome() {
    crumbs([{ label: 'الرئيسية', href: '#/' }]);
    setProgressBar(null);
    const ready = Object.values(H.subjects).filter(x => x.courses.length);
    const tracks = H.tracks.map(t => {
      const subs = t.subjects.map(id => H.subjects[id]);
      const ready = subs.filter(s => s.courses.length).length;
      return '<a class="card" href="#/t:' + t.id + '">' +
        '<div class="card-top"><span class="card-ico">' + ico(t.icon, 18) + '</span>' +
        '<h3>' + t.name + '</h3></div>' +
        '<p class="sub">' + t.desc + '</p>' +
        '<div class="row"><span>' + ar(subs.length) + ' مواد' + (ready ? ' · منها ' + ar(ready) + ' فيها دروس' : ' · لسه مفيش دروس') + '</span>' +
        '<span class="go">افتح ' + ico('fwd', 15) + '</span></div></a>';
    }).join('');
    view.innerHTML =
      '<div class="page-head">' +
      '<span class="eyebrow">' + H.meta.year + '</span>' +
      '<h1>اختار شعبتك</h1>' +
      '<p class="lede">دروسك في مكان واحد: فيديو الشرح من قناة المدرس، ملخص مكتوب، وامتحان تقيس بيه نفسك.</p>' +
      '</div>' +
      (resumeCard() ? '<div style="margin-bottom:26px">' + resumeCard() + '</div>' : '') +
      (Object.keys(COURSES).length ? '<div class="sect"><div class="sect-head"><h2>كورسات مقترحة</h2><span class="count">' + ar(Object.keys(COURSES).length) + '</span></div>' +
        '<div class="grid">' + Object.keys(COURSES).map(k => courseCard(COURSES[k])).join('') + '</div></div>' : '') +
      '<div class="sect-head"><h2>الشعب</h2><span class="count">' + ar(H.tracks.length) + '</span></div>' +
      '<div class="grid">' + tracks + '</div>' +
      (ready.length ? '<div class="sect"><div class="sect-head"><h2>مواد فيها دروس جاهزة</h2><span class="count">' + ar(ready.length) + '</span></div>' +
        '<div class="grid">' + ready.map(subjectCard).join('') + '</div></div>' : '');
  }

  /* ---------------- track ---------------- */
  function subjectCard(subj) {
    const s = subjectStats(subj);
    if (!subj.courses.length) {
      return '<div class="card muted"><div class="card-top"><span class="card-ico">' + ico(subj.icon, 18) + '</span>' +
        '<h3>' + subj.name + '</h3></div><p class="sub">لسه فاضي — هنضيف دروسه أول ما نعرف المدرسين اللي بتتابعهم.</p>' +
        '<div class="row"><span class="tag plain">قريبًا</span></div></div>';
    }
    return '<a class="card" href="#/s:' + subj.id + '">' +
      '<div class="card-top"><span class="card-ico">' + ico(subj.icon, 18) + '</span><h3>' + subj.name + '</h3></div>' +
      '<p class="sub">' + courseWord(s.courses) + ' · ' + lessonWord(s.lessons) + ' · ' + hourWord(Math.round(s.minutes / 60)) + ' فيديو</p>' +
      bar(s.pct) +
      '<div class="row"><span>مكتمل ' + ar(s.done) + ' من ' + partWord(s.total) + '</span><span class="go">افتح ' + ico('fwd', 15) + '</span></div></a>';
  }
  function renderTrack(id) {
    const t = H.track(id);
    if (!t) return renderHome();
    crumbs([{ label: 'الرئيسية', href: '#/' }, { label: t.name }]);
    setProgressBar(null);
    const cards = t.subjects.map(sid => subjectCard(H.subjects[sid])).join('');
    view.innerHTML =
      '<a class="back" href="#/">' + ico('back', 16) + ' كل الشعب</a>' +
      '<div class="page-head"><span class="eyebrow">شعبة</span><h1>' + t.name + '</h1>' +
      '<p class="lede">' + t.desc + '</p></div>' +
      '<div class="sect-head"><h2>المواد</h2><span class="count">' + ar(t.subjects.length) + '</span></div>' +
      '<div class="grid">' + cards + '</div>';
  }

  /* ---------------- subject ---------------- */
  function renderSubject(sid) {
    const subj = H.subjects[sid];
    if (!subj) return renderHome();
    const t = H.trackOfSubject(sid);
    crumbs([{ label: 'الرئيسية', href: '#/' }, { label: t ? t.name : 'الشعبة', href: '#/t:' + (t ? t.id : 'sci') }, { label: subj.name }]);
    setProgressBar(null);
    const s = subjectStats(subj);
    let body;
    if (!subj.courses.length) {
      body = '<div class="empty">مفيش دروس في ' + subj.name + ' لحد الآن.<br>هنضيفها أول ما نعرف المدرسين اللي بتتابعهم.</div>';
    } else {
      body = '<div class="grid">' + subj.courses.map(c => {
        const cs = courseStats(c);
        return '<a class="card" href="#/c:' + c.path + '">' +
          '<div class="card-top"><span class="card-ico">' + ico('play', 18) + '</span>' +
          '<div style="min-width:0"><h3>' + c.title + '</h3>' +
          '<p class="sub" style="margin-top:2px">' + c.teacher + '</p></div></div>' +
          '<p class="sub">' + lessonWord(cs.lessons) + ' · ' + partWord(cs.total) + '</p>' +
          bar(cs.pct) +
          '<div class="row"><span>مكتمل ' + ar(cs.done) + ' من ' + partWord(cs.total) + '</span><span class="go">افتح ' + ico('fwd', 15) + '</span></div></a>';
      }).join('') + '</div>';
    }
    view.innerHTML =
      '<a class="back" href="#/t:' + (t ? t.id : 'sci') + '">' + ico('back', 16) + ' كل المواد</a>' +
      '<div class="page-head"><span class="eyebrow">مادة</span><h1>' + subj.name + '</h1>' +
      '<p class="lede">' + (subj.courses.length ? courseWord(s.courses) + ' · ' + lessonWord(s.lessons) + ' · ' + partWord(s.total) : 'المادة دي لسه فاضية.') + '</p></div>' +
      body;
  }

  /* ---------------- course ---------------- */
  function initials(name) {
    const w = name.trim().split(/\s+/);
    return (w[0] || '').slice(0, 1) + (w[1] ? w[1].slice(0, 1) : '');
  }
  function renderCourse(cpath) {
    const c = COURSES[cpath];
    if (!c) return renderHome();
    const cs = courseStats(c);
    crumbs([{ label: 'الرئيسية', href: '#/' }, { label: c.subject.name, href: '#/s:' + c.subject.id }, { label: c.title }]);
    setProgressBar(cs.pct);
    const accs = c.lessons.map((l, i) => {
      const s = lessonStats(l);
      const items = l.sections.map(sec =>
        '<details class="sec" open><summary class="sec-sum"><div class="sec-h"><span class="sec-t">' + sec.title + '</span> <span class="sec-n">' + partWord(sec.items.length) + '</span> <span class="sec-tg"></span></div></summary><div class="items' + (sec.items.length > 1 ? ' two' : '') + '">' +
        sec.items.map(it => {
          const r = it.type === 'exam' ? examResult(it) : null;
          const done = isDone(it);
          return '<a class="item' + (done ? ' done' : '') + '" href="#/l:' + l.path + '" data-open="' + it.path + '">' +
            '<span class="item-ico ' + it.type + '">' + ico(it.type === 'video' ? 'play' : it.type === 'file' ? 'file' : 'exam', 16) + '</span>' +
            '<span class="it"><b>' + it.title + '</b><span>' + it.label + (it.d ? ' · <span dir="ltr">' + it.d + '</span>' : '') + (it.yr ? ' · <span dir="ltr">' + it.yr + '</span>' : '') + (r ? ' · ' + ar(r.score) + ' من ' + ar(r.total) : '') + '</span></span>' +
            (done ? '<span class="st">' + ico('check', 15) + '</span>' : '') + '</a>';
        }).join('') + '</div></details>'
      ).join('');
      return '<details class="acc"' + (i === 0 && s.done === 0 && !st.last ? ' open' : '') + '>' +
        '<summary class="acc-btn"><span class="acc-num">' + ar(i + 1) + '</span>' +
        '<span class="acc-t"><span class="ttl">' + l.title + '</span>' +
        '<span class="sub">' + lessonMeta(l) + '</span>' +
        '<span class="sub2">خلّصت ' + ar(s.done) + ' من ' + ar(s.total) + ' · ' + ar(s.pct) + '٪</span></span>' +
        '<span class="acc-cv">' + ico('chev', 18) + '</span></summary>' +
        '<div class="acc-body">' + items + '</div></details>';
    }).join('');
    view.innerHTML =
      '<a class="back" href="#/s:' + c.subject.id + '">' + ico('back', 16) + ' ' + c.subject.name + '</a>' +
      '<div class="page-head"><span class="eyebrow">كورس</span><h1>' + c.title + '</h1>' +
      '<p class="lede">' + lessonWord(cs.lessons) + ' · ' + partWord(cs.total) + ' · خلّصت ' + ar(cs.done) + ' من ' + ar(cs.total) + '</p></div>' +
      '<div class="teacher"><span class="avatar">' + initials(c.teacher) + '</span>' +
      '<div><div class="who">' + c.teacher + '</div><div class="what">المدرس · الفيديوهات من قناته على يوتيوب</div></div>' +
      '<a class="yt" href="' + c.channel + '" target="_blank" rel="noopener" aria-label="قناة ' + c.teacher + ' على يوتيوب">' + ico('ext', 15) + ' <span dir="ltr">' + c.channelName + '</span></a></div>' +
      accs;
  }

  /* ---------------- lesson ---------------- */
  function videoCard(it) {
    const done = isDone(it);
    return '<div class="card vcard" id="i-' + it.path.replace(/\//g, '_') + '">' +
      '<button class="thumb" type="button" data-play="' + it.path + '" aria-label="شغّل: ' + it.title + '">' +
      (it.yt
        ? '<img src="https://i.ytimg.com/vi/' + it.yt + '/maxresdefault.jpg" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.src=\'https://i.ytimg.com/vi/' + it.yt + '/hqdefault.jpg\'">'
        : '<span class="hosted">' + ico('play', 30) + '<em>فيديو من حصة</em></span>') +
      '<span class="play"><span>' + icoFill('play', 22) + '</span></span>' +
      (it.d ? '<span class="dur" dir="ltr">' + it.d + '</span>' : '') + '</button>' +
      '<div class="vfoot"><div class="vmeta"><b>' + it.title + '</b>' +
      '<span class="vdesc">' + (it.desc || it.lesson.summary) + '</span>' +
      '<span class="vsrc">' + it.lesson.course.teacher + ' · ' + (it.yt ? 'يوتيوب' : 'فيديو من حصة') + (it.yr ? ' · <span dir="ltr">' + it.yr + '</span>' : '') + '</span></div>' +
      '<div class="vact"><button class="btn sm ' + (done ? '' : 'ghost') + '" type="button" data-mark="' + it.path + '">' +
      (done ? ico('check', 15) + ' تم' : 'علّم كمكتمل') + '</button></div></div></div>';
  }
  function renderLesson(lpath) {
    const l = LESSONS[lpath];
    if (!l) return renderHome();
    const s = lessonStats(l);
    st.last = { path: lpath, ts: Date.now() }; save();
    crumbs([{ label: 'الرئيسية', href: '#/' }, { label: l.subject.name, href: '#/s:' + l.subject.id },
      { label: l.course.title, href: '#/c:' + l.course.path }, { label: l.title }]);
    setProgressBar(s.pct);
    const sections = l.sections.map(sec => {
      const rows = sec.items.map(it => {
        if (it.type === 'video') return videoCard(it);
        const done = isDone(it);
        const r = it.type === 'exam' ? examResult(it) : null;
        if (it.type === 'exam') {
          return '<button class="item' + (done ? ' done' : '') + '" type="button" data-exam="' + it.path + '">' +
            '<span class="item-ico exam">' + ico('exam', 16) + '</span>' +
            '<span class="it"><b>' + it.title + '</b><span>' + ar(it.questions.length) + ' أسئلة' + (r ? ' · نتيجتك ' + ar(r.score) + ' من ' + ar(r.total) : '') + '</span></span>' +
            '<span class="st">' + (done ? ico('check', 15) : 'ابدأ') + '</span></button>';
        }
        return '<button class="item' + (done ? ' done' : '') + '" type="button" data-file="' + it.path + '">' +
          '<span class="item-ico file">' + ico('file', 16) + '</span>' +
          '<span class="it"><b>' + it.title + '</b><span>ملف من إعداد حصة</span></span>' +
          '<span class="st">' + (done ? ico('check', 15) : 'افتح') + '</span></button>';
      }).join('');
      return '<details class="sec" open><summary class="sec-sum"><div class="sec-h"><span class="sec-t">' + sec.title + '</span> <span class="sec-n">' + partWord(sec.items.length) + '</span> <span class="sec-tg"></span></div></summary><div class="items">' + rows + '</div></details>';
    }).join('');
    const prev = l.course.lessons[l.index - 1], next = l.course.lessons[l.index + 1];
    view.innerHTML = '<div class="narrow">' +
      '<a class="back" href="#/c:' + l.course.path + '">' + ico('back', 16) + ' ' + l.course.title + '</a>' +
      '<div class="page-head"><span class="eyebrow">' + l.subject.name + ' · الدرس ' + ar(l.index + 1) + '</span>' +
      '<h1>' + l.title + '</h1><p class="lede">' + l.summary + '</p>' +
      '<div class="meter" style="margin-top:16px;max-width:340px">' + bar(s.pct) +
      '<span class="pct">' + ar(s.done) + ' من ' + partWord(s.total) + '</span></div></div>' +
      '<div style="display:grid;gap:26px">' + sections + '</div>' +
      '<div style="display:flex;gap:10px;margin-top:34px;padding-top:20px;border-top:1px solid var(--line)">' +
      (prev ? '<a class="btn ghost" href="#/l:' + prev.path + '">الدرس السابق</a>' : '') +
      (next ? '<a class="btn" style="margin-inline-start:auto" href="#/l:' + next.path + '">الدرس اللي بعده</a>' : '') +
      '</div></div>';
    if (pendingOpen) {
      const it = itemsOf(l).find(i => i.path === pendingOpen);
      pendingOpen = null;
      if (it) setTimeout(() => openItem(it), 60);
    }
  }
  let pendingOpen = null;

  /* ---------------- item actions ---------------- */
  function openItem(it) {
    if (locked(it)) return showLocked(it);
    if (it.type === 'video') playVideo(it.path);
    else if (it.type === 'file') openFile(it);
    else go('#/x:' + it.path);
  }
  let posTimer = null, ytPlayer = null;
  function loadYT() {
    if (window.YT && window.YT.Player) return Promise.resolve();
    if (loadYT.p) return loadYT.p;
    loadYT.p = new Promise(res => {
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = function () { try { if (prev) prev(); } catch (e) {} res(); };
      const sc = document.createElement('script');
      sc.src = 'https://www.youtube.com/iframe_api'; sc.async = true;
      document.head.appendChild(sc);
    });
    return loadYT.p;
  }
  function fmt(s) { const m = Math.floor(s / 60), r = Math.floor(s % 60); return m + ':' + (r < 10 ? '0' : '') + r; }
  const RATES = [0.75, 1, 1.25, 1.5, 1.75, 2];
  function rateLabel(r) { return r === 1 ? 'عادي' : ar(r).replace('.', '٫') + '×'; }
  function playVideo(path) {
    const it = findItem(path);
    if (!it) return;
    if (locked(it)) return showLocked(it);
    const host = document.getElementById('i-' + path.replace(/\//g, '_'));
    if (!host) { go('#/x:' + path); return; }
    const start = Math.floor(st.pos[path] || 0);
    const rate = st.rate || 1;
    host.innerHTML = '<div class="player">' + (it.yt ? '<div id="ytp"></div>'
        : '<video id="vidp" controls playsinline preload="metadata" src="' + it.url + '"></video>') + '</div>' +
      '<div class="vbar"><span class="spd-l">السرعة</span>' +
      RATES.map(r => '<button class="spd' + (r === rate ? ' on' : '') + '" type="button" data-rate="' + r + '">' + rateLabel(r) + '</button>').join('') +
      (start > 5 ? '<span class="resume-n">هنكمل من ' + fmt(start) + '</span>' : '') + '</div>' +
      '<div class="vfoot"><div class="vmeta"><b>' + it.title + '</b>' +
      '<span class="vdesc">' + (it.desc || it.lesson.summary) + '</span>' +
      '<span class="vsrc">' + it.lesson.course.teacher + ' · يوتيوب' + (it.yr ? ' · <span dir="ltr">' + it.yr + '</span>' : '') + '</span></div>' +
      '<div class="vact">' + (it.yt ? '<a class="btn sm ghost" href="https://www.youtube.com/watch?v=' + it.yt + '" target="_blank" rel="noopener">' + ico('ext', 14) + ' على يوتيوب</a>' : '') +
      '<button class="btn sm" type="button" data-mark="' + it.path + '">' + ico('check', 15) + ' علّم كمكتمل</button></div></div>';
    clearInterval(posTimer); posTimer = null;
    if (!it.yt) return playFile(it, path, start, rate);
    const el = document.getElementById('ytp');
    loadYT().then(() => {
      ytPlayer = new window.YT.Player(el, {
        videoId: it.yt,
        playerVars: { rel: 0, hl: 'ar', start: start, playsinline: 1 },
        events: {
          onReady: e => { try { e.target.setPlaybackRate(st.rate || 1); } catch (x) {} },
          onStateChange: e => {
            if (e.data !== 1) { clearInterval(posTimer); posTimer = null; return; }
            if (posTimer) return;
            posTimer = setInterval(() => {
              try {
                const t = ytPlayer.getCurrentTime(), d = ytPlayer.getDuration();
                if (!d) return;
                st.pos[path] = Math.floor(t); save();
                if (!isDone(it) && t / d > 0.92) { mark(it, true); toast('اتحسب كمكتمل'); }
              } catch (x) {}
            }, 4000);
          }
        }
      });
    });
  }
  function playFile(it, path, start, rate) {
    const host = document.getElementById('i-' + path.replace(/\//g, '_'));
    if (!host) return;
    const v = document.getElementById('vidp');
    if (!v) return;
    v.playbackRate = rate;
    const seek = () => { if (start > 5 && (!v.duration || start < v.duration - 5)) { try { v.currentTime = start; } catch (e) {} } };
    if (v.readyState >= 1) seek(); else v.addEventListener('loadedmetadata', seek, { once: true });
    v.addEventListener('play', () => {
      clearInterval(posTimer);
      posTimer = setInterval(() => {
        const d = v.duration; if (!d) return;
        st.pos[path] = Math.floor(v.currentTime); save();
        if (!isDone(it) && v.currentTime / d > 0.92) { mark(it, true); toast('اتحسب كمكتمل'); }
      }, 4000);
    });
    v.addEventListener('pause', () => { clearInterval(posTimer); posTimer = null; st.pos[path] = Math.floor(v.currentTime); save(); });
  }
  function openFile(it) {
    const body = '<ul>' + it.body.map(b => '<li>' + b + '</li>').join('') + '</ul>' +
      '<p class="note">الملخص ده مكتوب عندنا في حصة، مش منقول من أي مصدر تاني.</p>';
    openSheet(it.title, body, panel => {
      const b = document.createElement('button');
      b.className = 'btn'; b.type = 'button'; b.textContent = isDone(it) ? 'تم' : 'علّمت على الملخص';
      b.style.marginTop = '4px';
      b.addEventListener('click', () => { mark(it, true); closeSheet(); toast('تم'); if (location.hash.startsWith('#/l:')) route(); });
      panel.appendChild(b);
    });
  }

  /* ---------------- exam ---------------- */
  function renderExam(xpath) {
    const it = EXAMS[xpath];
    if (!it) return renderHome();
    const l = it.lesson;
    const res = examResult(it);
    crumbs([{ label: l.subject.name, href: '#/s:' + l.subject.id }, { label: l.title, href: '#/l:' + l.path }, { label: 'امتحان' }]);
    setProgressBar(lessonStats(l).pct);
    let body;
    if (res) {
      body = '<div class="result"><span class="score">' + ar(res.score) + '<small> من ' + ar(res.total) + '</small></span>' +
        '<div style="flex:1"><b>' + (res.score === res.total ? 'كامل الدرجة' : res.score >= res.total / 2 ? 'عدّي' : 'محتاج مراجعة') + '</b>' +
        '<div class="sub" style="font-size:.82rem;color:var(--muted)">آخر محاولة ' + new Date(res.ts).toLocaleDateString('ar-EG') + '</div></div>' +
        '<button class="btn sm ghost" type="button" data-retry="' + it.path + '">أعد المحاولة</button></div>' +
        '<div class="exam">' + it.questions.map((q, qi) => {
          const picked = res.answers[qi];
          return '<div class="q"><div class="qn">سؤال ' + ar(qi + 1) + '</div><div class="qt">' + q.text + '</div><div class="opts">' +
            q.options.map((o, oi) => {
              const cls = oi === q.answer ? ' right' : (oi === picked ? ' wrong' : '');
              return '<div class="opt' + cls + '"><span class="k">' + (oi === q.answer ? ico('check', 13) : '') + '</span><span>' + o + '</span></div>';
            }).join('') + '</div></div>';
        }).join('') + '</div>';
    } else {
      body = '<form id="examForm" class="exam">' + it.questions.map((q, qi) =>
        '<div class="q" data-q="' + qi + '"><div class="qn">سؤال ' + ar(qi + 1) + ' من ' + ar(it.questions.length) + '</div>' +
        '<div class="qt">' + q.text + '</div><div class="opts">' +
        q.options.map((o, oi) => '<button class="opt" type="button" data-opt="' + qi + '" data-pick="' + oi + '"><span class="k">' + 'أبجد'[oi] + '</span><span>' + o + '</span></button>').join('') +
        '</div></div>').join('') +
        '<button class="btn" type="submit" data-submit="' + it.path + '">صحّح الامتحان</button></form>';
    }
    view.innerHTML = '<div class="narrow">' +
      '<a class="back" href="#/l:' + l.path + '">' + ico('back', 16) + ' ' + l.title + '</a>' +
      '<div class="page-head"><span class="eyebrow">امتحان</span><h1>' + it.title + '</h1>' +
      '<p class="lede">' + ar(it.questions.length) + ' أسئلة اختيار من متعدد، والتصحيح فوري. الأسئلة من إعداد حصة.</p></div>' + body + '</div>';
  }
  function submitExam(path, form) {
    const it = EXAMS[path];
    const answers = it.questions.map((q, qi) => {
      const sel = form.querySelector('[data-q="' + qi + '"] .opt.sel');
      return sel ? Number(sel.dataset.pick) : -1;
    });
    if (answers.some(a => a < 0)) { toast('جاوب على كل الأسئلة الأول'); return; }
    const score = answers.filter((a, i) => a === it.questions[i].answer).length;
    st.exams[path] = { score, total: it.questions.length, answers, ts: Date.now() };
    st.done[path] = Date.now();
    save();
    renderExam(path);
    toast('نتيجتك ' + ar(score) + ' من ' + ar(it.questions.length));
  }

  /* ---------------- events ---------------- */
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-play],[data-mark],[data-file],[data-exam],[data-retry],[data-opt],[data-open],[data-rate]');
    if (!t) return;
    if (t.dataset.rate) {
      e.preventDefault();
      const r = Number(t.dataset.rate);
      st.rate = r; save();
      t.parentNode.querySelectorAll('.spd').forEach(b => b.classList.toggle('on', Number(b.dataset.rate) === r));
      try { ytPlayer.setPlaybackRate(r); } catch (x) {}
      const nv = document.getElementById('vidp'); if (nv) nv.playbackRate = r;
    }
    else if (t.dataset.play) { e.preventDefault(); playVideo(t.dataset.play); }
    else if (t.dataset.mark) {
      e.preventDefault();
      const path = t.dataset.mark;
      let it = null;
      for (const k in LESSONS) { const f = itemsOf(LESSONS[k]).find(i => i.path === path); if (f) { it = f; break; } }
      if (!it) return;
      const on = !isDone(it);
      mark(it, on); toast(on ? 'تم' : 'اتشال');
      if (location.hash.startsWith('#/l:')) route(); else renderCourse(location.hash.slice(3));
    }
    else if (t.dataset.file) { e.preventDefault(); const it = findItem(t.dataset.file); if (it) openFile(it); }
    else if (t.dataset.exam) { e.preventDefault(); go('#/x:' + t.dataset.exam); }
    else if (t.dataset.retry) { e.preventDefault(); delete st.exams[t.dataset.retry]; save(); renderExam(t.dataset.retry); }
    else if (t.dataset.opt != null) {
      e.preventDefault();
      const group = t.closest('.q');
      group.querySelectorAll('.opt').forEach(o => o.classList.remove('sel'));
      t.classList.add('sel');
    }
    else if (t.dataset.open) { pendingOpen = t.dataset.open; }
  });
  document.addEventListener('submit', e => {
    if (e.target.id === 'examForm') {
      e.preventDefault();
      submitExam(e.target.querySelector('[data-submit]').dataset.submit, e.target);
    }
  });
  function findItem(path) {
    for (const k in LESSONS) { const f = itemsOf(LESSONS[k]).find(i => i.path === path); if (f) return f; }
    return EXAMS[path] || null;
  }

  /* ---------------- init ---------------- */
  try {
    const qp = new URLSearchParams(location.search).get('theme');
    if (qp === 'dark' || qp === 'light') { st.theme = qp; save(); }
  } catch (e) {}
  window.addEventListener('hashchange', route);
  applyTheme();
  route();

  // install prompt
  let deferred = null;
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault(); deferred = e;
    if (!matchMedia('(display-mode: standalone)').matches) $('#installBtn').hidden = false;
  });
  $('#installBtn').addEventListener('click', async () => {
    if (!deferred) return;
    deferred.prompt();
    const r = await deferred.userChoice;
    if (r.outcome === 'accepted') toast('اتثبّت على الشاشة');
    deferred = null; $('#installBtn').hidden = true;
  });
  if (matchMedia('(display-mode: standalone)').matches) $('#installBtn').hidden = true;

  // service worker
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
  }
})();
