// Вся карта блюд: четыре региона по четыре позиции.

const arrow = '<svg class="icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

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
              ${d.photo ? `<img class="course__photo" src="${d.photo}" alt="${d.name}" loading="lazy" width="120" height="120">` : ''}
              <p class="course__serving">${d.serving}</p>
              <p class="course__kbju">${d.kbju.kcal} ккал · белки ${d.kbju.p} г · жиры ${d.kbju.f} г · углеводы ${d.kbju.c} г</p>
            </div>
            <p class="course__price"><b>${d.price.toLocaleString('ru-RU')} ₽</b><span>${d.weight}</span></p>
          </article>`).join('')}
      </div>
    </div>
  </section>`).join('');
