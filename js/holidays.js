// Штампы паспорта — по одному на округ, ведут на его страницу.
document.getElementById('stamps').innerHTML = REGIONS
  .map((r) => `<a class="stamp" href="region.html?r=${r.id}">${r.name}</a>`)
  .join('');
