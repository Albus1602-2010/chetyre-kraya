/*
 * Карта России: 85 субъектов, объединённых в четыре зоны зала.
 * Геометрия — data/ru-map.js, содержание — data/regions.js.
 *
 * buildRussiaMap(svgEl, options) -> controller
 *   options.route     рисовать маршрутную линию между зонами (по умолчанию false)
 *   options.onEnter / onLeave / onSelect   (zoneId)
 *
 * controller.setActive(zone|null)     подсветка
 * controller.setSelected(zone|null)   выбранная зона
 * controller.drawRouteTo(index, ms)   протянуть маршрут до i-й точки
 * controller.pointOf(zone)            экранные координаты точки, для HTML-плашек
 */
(function () {
  const SVG_NS = 'http://www.w3.org/2000/svg';

  function el(name, attrs) {
    const node = document.createElementNS(SVG_NS, name);
    for (const k in attrs) node.setAttribute(k, attrs[k]);
    return node;
  }

  // сглаженная кривая через точки маршрута (Catmull-Rom → кубические Безье)
  function routePath(points) {
    if (points.length < 2) return '';
    let d = `M${points[0][0]} ${points[0][1]}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i - 1] || points[i];
      const p1 = points[i];
      const p2 = points[i + 1];
      const p3 = points[i + 2] || p2;
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += `C${c1[0].toFixed(1)} ${c1[1].toFixed(1)},${c2[0].toFixed(1)} ${c2[1].toFixed(1)},${p2[0]} ${p2[1]}`;
    }
    return d;
  }

  window.buildRussiaMap = function (svg, options) {
    const opts = Object.assign({ route: false, pins: true }, options || {});
    const W = RU_MAP.width, H = RU_MAP.height;

    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    svg.classList.add('ru-map');
    svg.innerHTML = '';

    // ——— земля, сгруппированная по зонам
    const zones = {};
    const groups = {};
    for (const r of RU_MAP.regions) {
      const key = r.zone || 'none';
      if (!groups[key]) {
        const g = el('g', { class: 'zone' + (r.zone ? '' : ' zone--inert') });
        if (r.zone) g.setAttribute('data-zone', r.zone);
        svg.appendChild(g);
        groups[key] = g;
      }
      const p = el('path', { d: r.d, class: 'subject' });
      p.setAttribute('data-name', r.name);
      groups[key].appendChild(p);
    }
    for (const z in groups) if (z !== 'none') zones[z] = groups[z];

    // ——— маршрут «от края до края»
    let routeLine = null, routeLen = 0;
    const order = (window.ROUTE || Object.keys(zones)).filter((z) => RU_MAP.anchors[z]);
    if (opts.route && order.length > 1) {
      const pts = order.map((z) => RU_MAP.anchors[z]);
      routeLine = el('path', { class: 'route', d: routePath(pts) });
      svg.appendChild(routeLine);
      routeLen = routeLine.getTotalLength();
      routeLine.style.strokeDasharray = routeLen;
      routeLine.style.strokeDashoffset = routeLen;
    }

    // ——— точки
    const pinLayer = el('g', { class: 'pins' });
    svg.appendChild(pinLayer);
    const pins = {};
    for (const region of (opts.pins ? REGIONS : [])) {
      const a = RU_MAP.anchors[region.id];
      if (!a) continue;
      const g = el('g', { class: 'pin', transform: `translate(${a[0]} ${a[1]})` });
      g.setAttribute('data-zone', region.id);
      g.setAttribute('tabindex', '0');
      g.setAttribute('role', 'link');
      g.setAttribute('aria-label', region.name);
      g.appendChild(el('circle', { class: 'pin__hit', r: 44 }));
      g.appendChild(el('circle', { class: 'pin__halo', r: 26 }));
      g.appendChild(el('circle', { class: 'pin__ring', r: 13 }));
      g.appendChild(el('circle', { class: 'pin__dot', r: 5.5 }));
      pinLayer.appendChild(g);
      pins[region.id] = g;
    }

    // ——— события: зона целиком и её точка
    const fire = (name, zone, ev) => { if (opts[name]) opts[name](zone, ev); };
    const bind = (node, zone) => {
      node.addEventListener('mouseenter', (e) => fire('onEnter', zone, e));
      node.addEventListener('mouseleave', (e) => fire('onLeave', zone, e));
      node.addEventListener('click', (e) => { e.preventDefault(); fire('onSelect', zone, e); });
      node.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fire('onSelect', zone, e); }
      });
      node.addEventListener('focus', () => fire('onEnter', zone));
      node.addEventListener('blur', () => fire('onLeave', zone));
    };
    for (const z in zones) bind(zones[z], z);
    for (const z in pins) bind(pins[z], z);

    let active = null, selected = null;

    function apply() {
      for (const z in zones) {
        zones[z].classList.toggle('is-active', z === active);
        zones[z].classList.toggle('is-selected', z === selected);
        zones[z].classList.toggle('is-dimmed', !!(active || selected) && z !== active && z !== selected);
      }
      for (const z in pins) {
        pins[z].classList.toggle('is-active', z === active);
        pins[z].classList.toggle('is-selected', z === selected);
        pins[z].classList.toggle('is-dimmed', !!(active || selected) && z !== active && z !== selected);
      }
      svg.classList.toggle('has-active', !!(active || selected));
    }

    return {
      svg, zones, pins,
      setActive(zone) { active = zone; apply(); },
      setSelected(zone) { selected = zone; apply(); },

      // сколько маршрута показать: индекс точки в ROUTE, -1 — скрыть целиком
      drawRouteTo(index, ms) {
        if (!routeLine) return;
        const frac = index <= 0 ? 0 : Math.min(1, index / (order.length - 1));
        routeLine.style.transition = `stroke-dashoffset ${ms || 700}ms cubic-bezier(0.16, 1, 0.3, 1)`;
        routeLine.style.strokeDashoffset = routeLen * (1 - frac);
      },

      // положение точки зоны в координатах страницы — для HTML-плашки над картой
      pointOf(zone) {
        const pin = pins[zone];
        if (!pin) return null;
        const box = pin.getBoundingClientRect();
        return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
      },

      bbox(zone) { return zones[zone] ? zones[zone].getBBox() : null; }
    };
  };

  // ?r=<zone> для страницы региона
  window.currentZoneId = function () {
    const q = new URLSearchParams(location.search).get('r');
    return (q && REGION_BY_ID[q]) ? q : REGIONS[0].id;
  };
})();
