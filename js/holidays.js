// Штампы паспорта — по одному на регион, ведут на его страницу.
document.getElementById('stamps').innerHTML = REGIONS
  .map((r) => `<a class="stamp" href="region.html?r=${r.id}">${r.name}</a>`)
  .join('');
