'use strict';
const by = id => document.getElementById(id);
const form = by('form'), guest = by('guest'), attendance = by('attendance');
const food = by('food'), status = by('status'), start = by('start');
const replySubmit = by('reply-submit'), submit = by('submit'), menuBack = by('menu-back');
const API = 'https://wedding-rsvp-api.ryanhorsley6.workers.dev';
const fragment = location.hash.slice(1);
const tokenPattern = /^[A-Za-z0-9_-]{43}$/;
const token = tokenPattern.test(fragment) ? fragment : new URLSearchParams(fragment).get('invite') || '';
const tokenValid = tokenPattern.test(token);
by('dashboard-link').hidden = tokenValid;
if (/^https?:$/.test(location.protocol) && (location.search || location.hash !== (tokenValid ? '#'+token : ''))) {
  history.replaceState(null, '', location.pathname + (tokenValid ? '#'+token : ''));
}

let household, busy = false, view = 'welcome', bilingual = false;
const t = (en, hu) => bilingual ? en+' / '+hu : en;
const selectedGuest = () => household?.guests.find(g => String(g.id) === guest.value && !g.completed);
const mealIds = ['starter', 'course', 'dessert'];
const selectedMeal = id => by(id).querySelector('input:checked')?.value || '';
const setStatus = (en='', hu='') => { status.textContent = t(en, hu) === ' / ' ? '' : t(en, hu); };
const remaining = () => household?.guests.some(g => !g.completed);
const targetSites = ['welcome','rsvp','menu','thanks'];
function show(id) {
  view = id;
  targetSites.forEach(key => { by(key).hidden = key !== id; });
  const target = by(id);
  const slot = by(id === 'menu' ? 'menu-status' : 'reply-status');
  slot.append(status);
  status.hidden = id !== 'menu' && id !== 'rsvp';
  update();
  syncFilm();
  const heading = target.querySelector('h1,h2');
  heading.tabIndex = -1;
  heading.focus({preventScroll:true});
  window.scrollTo(0,0);
}

function update() {
  const accepts = attendance.value === 'yes';
  const pending = Boolean(accepts && selectedGuest()?.is_child && !household?.child_menu_ready);
  food.disabled = view !== 'menu';
  by('child-note').hidden = !pending;
  by('child-diet-fields').hidden = !pending;
  replySubmit.disabled = busy || !remaining();
  replySubmit.textContent = !attendance.value ? t('Continue →','Tovább →') : accepts && !pending
    ? t('Continue to menu →','Tovább az étlaphoz →') : t('Submit my RSVP','Visszajelzés elküldése');
  submit.disabled = busy || view !== 'menu' || !selectedGuest() || pending;
  menuBack.disabled = busy;
  by('back').disabled = busy;
}

function applyLanguage() {
  bilingual = household?.language === 'en-hu';
  if (!bilingual) return;
  ['heading-hu','reply-hu','menu-hu'].forEach(id => { by(id).hidden = false; });
  const translations = {
    '#welcome-date':['Monday, 12 July 2027','2027. július 12., hétfő'],
    '#start':['RSVP & Menu Selection →','Visszajelzés és menüválasztás →'],
    '#rsvp-desc':['Confirm your attendance and choose your wedding breakfast.','Jelezd, hogy részt veszel-e, és válaszd ki az esküvői menüdet.'],
    '#private-note':['Only guests listed on your private invitation can reply here.','Csak a meghívódon szereplő vendégek adhatnak visszajelzést.'],
    '#required-note':['Fields marked * are required.','A *-gal jelölt mezők kitöltése kötelező.'],
    'label[for="guest"]':['Your name','Neved'],
    'label[for="attendance"]':['Will you be joining us?','Velünk ünnepelsz?'],
    '#child-note':['Please confirm attendance now. We’ll contact you separately about the children’s food.','Most jelezd a részvételt. A gyermekmenüről külön egyeztetünk.'],
    '#starter-legend':['Starter','Előétel'],
    '#course-legend':['Main course','Főétel'],
    '#dessert-legend':['Dessert','Desszert'],
    '#details-heading':['The finer details','További tudnivalók'],
    'label[for="diet"]':['Dietary requirements or allergies (optional)','Étrendi igények vagy allergiák (nem kötelező)'],
    '#alcohol-question':['Will you be drinking alcohol at the wedding? *','Fogsz alkoholt inni az esküvőn? *'],
    '#alcohol-help':['This just helps us have the right drinks ready for you. Any answer is absolutely fine, and you’re welcome to change your mind on the day.','Ez csak abban segít, hogy megfelelő italokkal készüljünk neked. Bármelyik válasz teljesen rendben van, és aznap is nyugodtan meggondolhatod magad.'],
    '#alcohol-yes':['Yes','Igen'],
    '#alcohol-no':['No','Nem'],
    '#alcohol-undecided':['I’ll decide on the day','Aznap döntöm el'],
    '#diet-options-label':['Dietary requirements — select all that apply (optional)','Étrendi igények – több is választható (nem kötelező)'],
    '#diet-help':['Please describe any allergies or other needs below. Selecting a requirement does not confirm that a dish is suitable; we’ll discuss adjustments with the caterer.','Írd le az allergiákat és egyéb igényeket. Az étel megfelelőségét a vendéglátóval egyeztetjük.'],
    'label[for="child-diet"]':['Child’s dietary requirements or allergies (optional)','A gyermek étrendi igényei vagy allergiái (nem kötelező)'],
    '#back':['Return to welcome','Vissza a kezdőlapra'],
    '#menu-back':['← Back to RSVP','Vissza a visszajelzéshez'],
    '#submit':['Submit my RSVP','Visszajelzés elküldése'],
    '#thanks h2':['Thank you','Köszönjük'],
    '#thanks-desc':['Your RSVP has been received. Thank you for letting us know.','Megkaptuk a visszajelzésed. Köszönjük, hogy jelezted!'],
    '#again':['Reply for another guest','Másik vendég visszajelzése'],
    '#finish':['Return to welcome','Vissza a kezdőlapra']
  };
  for (const [selector, copy] of Object.entries(translations)) document.querySelector(selector).textContent = t(...copy);
  attendance.options[0].text = t('Please select','Kérjük, válassz');
  attendance.options[1].text = t('Joyfully accepts','Örömmel elfogadom');
  attendance.options[2].text = t('Regretfully declines','Sajnálattal nem tudok részt venni');
  by('diet').placeholder = t('Optional','Nem kötelező');
}

function options(id, items, translations) {
  const group = by(id);
  group.replaceChildren();
  items.forEach((item, i) => {
    const label = document.createElement('label');
    label.className = 'meal-option';
    const radio = document.createElement('input');
    Object.assign(radio, {type:'radio', name:id, value:item, required:true});
    const content = document.createElement('span');
    content.className = 'meal-content';
    const name = document.createElement('strong');
    const comma = item.indexOf(',');
    name.textContent = comma < 0 ? item : item.slice(0, comma);
    content.append(name);
    for (const [cls, value, lang] of [
      ['meal-description', comma < 0 ? '' : item.slice(comma + 1).trim()],
      ['meal-translation', translations?.[i], 'hu']
    ]) {
      if (!value) continue;
      const span = document.createElement('span');
      span.className = cls;
      span.textContent = value;
      if (lang) span.lang = lang;
      content.append(span);
    }
    label.append(radio, content);
    group.append(label);
  });
}
function displayHousehold() {
  form.reset();
  form.querySelectorAll('.incomplete').forEach(group => group.classList.remove('incomplete'));
  guest.replaceChildren(new Option(t('Please select','Kérjük, válassz'),''));
  household.guests.forEach(g => {
    const name = g.full_name + (g.is_child ? ' ('+t('Child','Gyermek')+')' : '') +
      (g.completed ? ' — '+t('already responded','már válaszolt') : '');
    const option = new Option(name, String(g.id));
    option.disabled = Boolean(g.completed);
    guest.add(option);
  });
  renderDietOptions();
  options('starter',household.menu.starter,household.menu_hu?.starter);
  options('course',household.menu.main_course,household.menu_hu?.main_course);
  options('dessert',household.menu.dessert,household.menu_hu?.dessert);
  if (remaining()) setStatus();
  else setStatus('Everyone on this invitation has already responded. Thank you!','A meghívó minden vendége válaszolt. Köszönjük!');
}
async function api(path,payload={}) {
  const res = await fetch(API+path,{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({token,...payload}),cache:'no-store',referrerPolicy:'no-referrer'});
  const data = await res.json();
  if (!res.ok) throw Object.assign(new Error('Request failed'),{status:res.status});
  return data;
}
async function openInvitation() {
  if (busy || !tokenValid) return;
  busy = true;
  start.disabled = by('again').disabled = true;
  by('welcome-status').textContent = t('Loading your invitation…','Meghívód betöltése…');
  try {
    household = await api('/api/household');
    applyLanguage();
    displayHousehold();
    show('rsvp');
    by('welcome-status').textContent = '';
  } catch (e) {
    show('welcome');
    by('welcome-status').textContent = e.status === 404
      ? t('This invitation is invalid. Please ask Bethany or Ryan for your link.','A meghívó érvénytelen. Kérj új linket Bethanytól vagy Ryantől.')
      : t('We could not load your invitation. Please try again.','Nem sikerült betölteni a meghívót. Próbáld újra.');
  } finally {
    busy = false;
    start.disabled = by('again').disabled = false;
    update();
  }
}
start.onclick = () => tokenValid ? openInvitation() :
  (by('welcome-status').textContent = 'Please scan the private QR code printed on your invitation to RSVP.');
by('back').onclick = by('finish').onclick = () => show('welcome');
by('again').onclick = openInvitation;
menuBack.onclick = () => { setStatus(); show('rsvp'); };
guest.addEventListener('change', () => {
  food.querySelectorAll('input:checked').forEach(input => { input.checked = false; });
  food.querySelectorAll('.incomplete').forEach(group => group.classList.remove('incomplete'));
  by('alcohol-options').querySelectorAll('input').forEach(el => el.checked = false);
  by('diet').value = '';
  by('child-diet').value = '';
  by('diet-options').querySelectorAll('input').forEach(el => el.checked = false);
  setStatus();
  update();
});
attendance.addEventListener('change', () => { setStatus(); update(); });
food.addEventListener('change', e => e.target.closest('.meal-group')?.classList.remove('incomplete'));
form.addEventListener('submit', async e => {
  e.preventDefault();
  if (busy || !household || !['rsvp','menu'].includes(view)) return;
  const member = selectedGuest();
  const yes = attendance.value === 'yes';
  if (!member || !attendance.value) {
    setStatus('Please choose your name and attendance.','Kérjük, válaszd ki a neved, és jelezd, hogy részt veszel-e.');
    if (view === 'rsvp') (member ? attendance : guest).reportValidity();
    return;
  }
  const childPending = Boolean(yes && member.is_child && !household.child_menu_ready);
  if (view === 'rsvp' && yes && !childPending) {
    by('menu-guest').textContent = t('Menu choices for '+member.full_name,'Menüválasztás – '+member.full_name);
    setStatus();
    show('menu');
    return;
  }
  if (yes && !childPending && mealIds.some(id => !selectedMeal(id))) {
    mealIds.forEach(id => by(id).closest('.meal-group')?.classList.toggle('incomplete',!selectedMeal(id)));
    setStatus('Please choose a starter, main course and dessert.','Kérjük, válassz előételt, főételt és desszertet.');
    form.reportValidity();
    return;
  }
  const alcohol = by('alcohol-options').querySelector('input:checked')?.value || '';
  if (yes && !member.is_child && !alcohol) {
    setStatus('Please choose a drinks preference — deciding on the day is absolutely fine.','Kérjük, válassz az italokkal kapcsolatos lehetőségek közül – az is rendben van, ha aznap döntesz.');
    by('alcohol-options').querySelector('input').reportValidity();
    return;
  }
  const dietary = childPending ? by('child-diet').value : [...by('diet-options').querySelectorAll('input:checked')].map(el => el.value).concat(by('diet').value.trim()).filter(Boolean).join('; ');
  if (yes && dietary.length > 1000) { setStatus('Please shorten your dietary details to 1,000 characters.','Kérjük, rövidítsd az étrendi adatokat 1000 karakterre.'); return; }
  const mealsNeeded = yes && !childPending;
  const payload = {guest_id:member.id,attending:yes,starter:mealsNeeded?selectedMeal('starter'):null,
    main_course:mealsNeeded?selectedMeal('course'):null,dessert:mealsNeeded?selectedMeal('dessert'):null,
    dietary_requirements:yes?dietary:'',alcohol_preference:yes&&!member.is_child?alcohol:null};
  busy = true;
  guest.disabled = attendance.disabled = true;
  update();
  setStatus('Saving your RSVP…','Visszajelzés mentése…');
  try {
    const result = await api('/api/rsvp',payload);
    if (result.saved !== true) throw new Error('Save not confirmed');
    member.completed = 1;
    by('again').hidden = !remaining();
    setStatus();
    by('thanks-desc').textContent = childPending
      ? t('Your child’s attendance has been confirmed. We’ll contact you separately about their food.','A gyermek részvételét rögzítettük. Az étkezésről külön egyeztetünk.')
      : t('Your RSVP has been received. Thank you for letting us know.','Megkaptuk a visszajelzésed. Köszönjük!');
    show('thanks');
  } catch (e) {
    if (e.status === 409) {
      try { household = await api('/api/household'); displayHousehold(); } catch {}
      show('rsvp');
      setStatus('This guest is unavailable or has already responded. Please select another guest if available.','Ez a vendég már válaszolt vagy nem elérhető. Ha lehetséges, válassz másik vendéget.');
    } else {
      setStatus('We could not confirm your RSVP. Please try again or contact Bethany and Ryan.','Nem sikerült megerősíteni a visszajelzést. Próbáld újra, vagy keresd Bethanyt és Ryant.');
    }
  } finally {
    busy = false;
    guest.disabled = attendance.disabled = false;
    update();
  }
});

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const narrow = matchMedia('(max-width: 600px)');
const mediaRoot = 'assets/editorial/';
const landingVideo = by('landing-video');
landingVideo.poster = mediaRoot + (narrow.matches ? 'landing-colour-mobile.jpg' : 'landing-colour.jpg');
landingVideo.dataset.source = mediaRoot + (narrow.matches ? 'landing-colour-mobile.mp4' : 'landing-colour.mp4');
const paused = new Set();
const films = ['welcome','rsvp','menu'].map(id => ({
  id, video:by(id).querySelector('video'), control:by(id).querySelector('.motion')
}));
function playFilm(film) {
  if (!film.video.hasAttribute('src')) film.video.src = film.video.dataset.source;
  film.video.play().catch(() => {});
}
function syncFilm() {
  for (const film of films) {
    const active = film.id === view;
    film.control.hidden = !active || reduced.matches;
    if (active && !paused.has(film.id) && !reduced.matches && !document.hidden) playFilm(film);
    else film.video.pause();
  }
}
for (const film of films) {
  const label = () => { film.control.textContent = film.video.paused ? t('Play film','Videó lejátszása') : t('Pause film','Videó szüneteltetése'); };
  film.control.onclick = () => {
    if (film.video.paused) { paused.delete(film.id); playFilm(film); }
    else { paused.add(film.id); film.video.pause(); }
  };
  film.video.addEventListener('play',label);
  film.video.addEventListener('pause',label);
}
reduced.addEventListener?.('change',syncFilm);
document.addEventListener('visibilitychange',syncFilm);
syncFilm();

function renderDietOptions() {
  const group = by('diet-options');
  group.querySelectorAll('label').forEach(el => el.remove());
  for (const [en,hu] of [['Vegetarian','Vegetáriánus'],['Vegan','Vegán'],['Halal','Halal'],['Gluten-free','Gluténmentes'],['Dairy-free','Tejmentes']]) {
    const label=document.createElement('label'), input=document.createElement('input');
    input.type='checkbox';input.value=en;
    label.append(input,document.createTextNode(t(en,hu)));group.append(label);
  }
}
