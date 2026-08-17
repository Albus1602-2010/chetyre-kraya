// Общее для всех страниц.

// тень у шапки появляется, только когда страница ушла из-под неё
const header = document.getElementById('top');
if (header) {
  const sentinel = document.createElement('div');
  sentinel.style.cssText = 'position:absolute;top:0;height:1px;width:1px';
  document.body.prepend(sentinel);
  new IntersectionObserver(
    ([e]) => header.classList.toggle('is-stuck', !e.isIntersecting)
  ).observe(sentinel);
}

// список регионов в подвале — один источник правды на все страницы
const footZones = document.getElementById('footZones');
if (footZones) {
  footZones.innerHTML = REGIONS
    .map((r) => `<li><a href="region.html?r=${r.id}">${r.name}</a></li>`)
    .join('');
}
