// Вся карта: четыре региона по четыре позиции, затем авторские напитки.

const arrow = '<svg class="icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

// в КБЖУ дробная часть пишется через запятую
const num = (n) => n.toLocaleString('ru-RU');
const kbju = (k) => `${num(k.kcal)} ккал · белки ${num(k.p)} г · жиры ${num(k.f)} г · углеводы ${num(k.c)} г`;
const photo = (src, alt) => src
  ? `<img class="course__photo" src="${src}" alt="${alt}" loading="lazy" width="120" height="120">`
  : '';

document.getElementById('menuZones').innerHTML = REGIONS.map((r) => `
  <section class="menu-zone" id="${r.id}">
    <div class="rail">
      <div class="menu-zone__head">
        <h2>${r.name}</h2>
        <a href="region.html?r=${r.id}">О кухне региона ${arrow}</a>
      </div>
      <p class="menu-zone__note">${r.lead}</p>
      <div class="courses">
        ${r.dishes.map((d) => `
          <article class="course">
            <span class="course__kind">${d.kind}</span>
            <div>
              <h3 class="course__name">${d.name}</h3>
              <p class="course__en">${d.nameEn}</p>
              ${photo(d.photo, d.name)}
              <p class="course__serving">${d.serving}</p>
              <p class="course__kbju">${kbju(d.kbju)}</p>
            </div>
            <p class="course__price"><b>${num(d.price)} ₽</b><span>${d.weight}</span></p>
          </article>`).join('')}
      </div>
    </div>
  </section>`).join('');

// карта напитков — общая для зала, у каждой позиции своя зона
document.getElementById('menuDrinks').innerHTML = `
  <section class="menu-zone" id="drinks">
    <div class="rail">
      <div class="menu-zone__head">
        <h2>Карта авторских напитков</h2>
      </div>
      <p class="menu-zone__note">Взвары, морсы и сбитни на дикой ягоде и травах. Заказываются к любому столу, независимо от выбранного региона.</p>
      <div class="courses">
        ${DRINKS.map((d) => `
          <article class="course">
            <span class="course__kind">${d.zone}</span>
            <div>
              <h3 class="course__name">${d.name}</h3>
              <p class="course__en">${d.nameEn}</p>
              ${photo(d.photo, d.name)}
              <p class="course__serving">${d.serving}</p>
              <p class="course__kbju">${kbju(d.kbju)}</p>
            </div>
            <p class="course__price"><b>${num(d.price)} ₽</b><span>${d.volume}</span></p>
          </article>`).join('')}
      </div>
    </div>
  </section>`;
