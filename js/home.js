/*
 * Главная: карта-фон в первом экране и карта регионов.
 * Плашка появляется при наведении на регион или на строку списка и пропадает,
 * когда курсор уходит. Ничего не переключается само.
 */

const heroSvg = document.getElementById('heroMap');
if (heroSvg) buildRussiaMap(heroSvg, { pins: false });

const atlasSvg = document.getElementById('atlasMap');
if (atlasSvg) {
  const beacon = document.getElementById('beacon');
  const beaconName = beacon.querySelector('b');
  const beaconText = beacon.querySelector('p');
  const list = document.getElementById('zoneList');

  // список регионов рядом с картой
  const links = {};
  for (const region of REGIONS) {
    const a = document.createElement('a');
    a.className = 'zone-link';
    a.href = 'region.html?r=' + region.id;
    a.innerHTML = `<b>${region.name}</b><span>${region.dishes.length} блюда</span>`;
    list.appendChild(a);
    links[region.id] = a;
  }

  let fade = null;                 // отложенное скрытие, чтобы курсор успел вернуться
  const GRACE = 400;

  const map = buildRussiaMap(atlasSvg, {
    route: true,
    onEnter: show,
    onLeave: hideSoon,
    onSelect(zone) { location.href = 'region.html?r=' + zone; }
  });

  map.drawRouteTo(ROUTE.length - 1, 0);   // линия между регионами просто стоит на месте

  function hideSoon() {
    clearTimeout(fade);
    fade = setTimeout(hide, GRACE);
  }

  function show(zone) {
    clearTimeout(fade);
    const r = REGION_BY_ID[zone];
    beaconName.textContent = r.name;
    beaconText.textContent = r.lead;
    place(zone);
    beacon.classList.add('is-on');
    map.setActive(zone);
    for (const id in links) links[id].classList.toggle('is-active', id === zone);
  }

  function hide() {
    clearTimeout(fade);
    beacon.classList.remove('is-on');
    map.setActive(null);
    for (const id in links) links[id].classList.remove('is-active');
  }

  // плашка держится у точки, но не вылезает ни за экран, ни за поле карты
  function place(zone) {
    const p = map.pointOf(zone);
    if (!p) return;
    const half = beacon.offsetWidth / 2 || 110;
    const edge = 12;
    const field = atlasSvg.parentElement.getBoundingClientRect();
    const min = Math.max(half + edge, field.left + half);
    const max = Math.min(innerWidth - half - edge, field.right - half);
    const x = Math.min(Math.max(p.x, min), Math.max(min, max));
    // у южной точки плашка всегда снизу — сверху она накрывает пол-карты
    const below = zone === 'south' || p.y - beacon.offsetHeight < 90;
    beacon.classList.toggle('is-below', below);
    beacon.style.left = x + 'px';
    beacon.style.top = p.y + 'px';
    beacon.style.setProperty('--tail', (p.x - x) + 'px');
    beacon.dataset.zone = zone;
  }

  for (const id in links) {
    links[id].addEventListener('mouseenter', () => show(id));
    links[id].addEventListener('mouseleave', hideSoon);
    links[id].addEventListener('focus', () => show(id));
    links[id].addEventListener('blur', hideSoon);
  }

  // на телефоне наведения нет: касание мимо карты убирает плашку
  document.addEventListener('click', (e) => {
    if (atlasSvg.contains(e.target) || list.contains(e.target)) return;
    hide();
  });

  // плашка привязана к точке, а карта уезжает при скролле
  const follow = () => { if (beacon.classList.contains('is-on')) place(beacon.dataset.zone); };
  addEventListener('scroll', follow, { passive: true });
  addEventListener('resize', follow);
}
