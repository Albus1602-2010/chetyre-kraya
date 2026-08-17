const id = currentZoneId();
const region = REGION_BY_ID[id];

document.title = region.name + ' — Четыре Края';
document.getElementById('rWhere').textContent = region.subtitle;
document.getElementById('rTitle').textContent = region.name;
document.getElementById('rLead').textContent = region.lead;
document.getElementById('rHall').textContent = region.hall;
document.getElementById('rStory').innerHTML = region.story.map((p) => `<p>${p}</p>`).join('');

// в КБЖУ дробная часть пишется через запятую
const num = (n) => n.toLocaleString('ru-RU');

document.getElementById('rCourses').innerHTML = region.dishes.map((d) => `
  <article class="course">
    <span class="course__kind">${d.kind}</span>
    <div>
      <h3 class="course__name">${d.name}</h3>
      <p class="course__en">${d.nameEn}</p>
      ${d.photo ? `<img class="course__photo" src="${d.photo}" alt="${d.name}" loading="lazy" width="120" height="120">` : ''}
      <p class="course__serving">${d.serving}</p>
      <p class="course__kbju">${num(d.kbju.kcal)} ккал · белки ${num(d.kbju.p)} г · жиры ${num(d.kbju.f)} г · углеводы ${num(d.kbju.c)} г</p>
    </div>
    <p class="course__price"><b>${num(d.price)} ₽</b><span>${d.weight}</span></p>
  </article>`).join('');

const switchHtml = REGIONS
  .map((r) => `<a href="region.html?r=${r.id}"${r.id === id ? ' aria-current="page"' : ''}>${r.name}</a>`)
  .join('');
document.getElementById('regionSwitch').innerHTML = switchHtml;
document.getElementById('rNext').innerHTML = REGIONS
  .filter((r) => r.id !== id)
  .map((r) => `<a href="region.html?r=${r.id}">${r.name}</a>`)
  .join('');

const map = buildRussiaMap(document.getElementById('regionMap'), {
  route: true,
  onEnter(zone) { if (zone !== id) map.setActive(zone); },
  onLeave() { map.setActive(null); },
  onSelect(zone) { goTo(zone); }
});
map.setSelected(id);
map.drawRouteTo(ROUTE.length - 1, 0);

// уход на соседний регион: текст плавно гаснет, карта остаётся на месте
const body = document.querySelector('.region__body');

function goTo(zone) {
  if (zone === id) return;
  const url = 'region.html?r=' + zone;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { location.href = url; return; }
  body.classList.add('is-leaving');
  map.setSelected(zone);
  setTimeout(() => { location.href = url; }, 220);
}

document.addEventListener('click', (e) => {
  const link = e.target.closest('a[href^="region.html?r="]');
  if (!link || e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  goTo(new URL(link.href).searchParams.get('r'));
});
