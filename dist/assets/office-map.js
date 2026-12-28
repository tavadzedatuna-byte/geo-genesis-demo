// Interactive office map for the cargo manifest: satellite imagery (Sentinel-2 cloudless 2016, CC BY 4.0, EOX),
// OpenStreetMap roads and buildings (OpenFreeMap), gold routes from Tbilisi, hover names, click to fly into a city.
import * as maplibregl from './vendor/maplibre/maplibre-gl.mjs';

const ROOT = '/geo-genesis-demo/assets/';
// the page language decides the names: Georgian, English or Russian (the same names the page itself uses)
const LANG = (document.documentElement.lang || 'ka').slice(0, 2);
const NAMES = {
  en: {'თბილისი': 'Tbilisi', 'საქართველო': 'Georgia', 'ბაქო': 'Baku', 'აზერბაიჯანი': 'Azerbaijan', 'ერევანი': 'Yerevan', 'სომხეთი': 'Armenia', 'სტამბოლი': 'Istanbul', 'თურქეთი': 'Turkey', 'მოსკოვი': 'Moscow', 'რუსეთი': 'Russia', 'კიევი': 'Kyiv', 'უკრაინა': 'Ukraine', 'მინსკი': 'Minsk', 'ბელარუსი': 'Belarus', 'ალმათი': 'Almaty', 'ყაზახეთი': 'Kazakhstan', 'პეკინი': 'Beijing', 'ჩინეთი': 'China',
       'უკან': 'Back', '← ყველა ოფისი': '← All offices', 'win': 'Use Ctrl + scroll to zoom the map', 'mac': 'Use ⌘ + scroll to zoom the map', 'mob': 'Use two fingers to move the map'},
  ru: {'თბილისი': 'Тбилиси', 'საქართველო': 'Грузия', 'ბაქო': 'Баку', 'აზერბაიჯანი': 'Азербайджан', 'ერევანი': 'Ереван', 'სომხეთი': 'Армения', 'სტამბოლი': 'Стамбул', 'თურქეთი': 'Турция', 'მოსკოვი': 'Москва', 'რუსეთი': 'Россия', 'კიევი': 'Киев', 'უკრაინა': 'Украина', 'მინსკი': 'Минск', 'ბელარუსი': 'Беларусь', 'ალმათი': 'Алматы', 'ყაზახეთი': 'Казахстан', 'პეკინი': 'Пекин', 'ჩინეთი': 'Китай',
       'უკან': 'Назад', '← ყველა ოფისი': '← Все офисы', 'win': 'Используйте Ctrl + прокрутку для масштабирования карты', 'mac': 'Используйте ⌘ + прокрутку для масштабирования карты', 'mob': 'Используйте два пальца для перемещения карты'}
};
const T = s => (NAMES[LANG] && NAMES[LANG][s]) || s;

const HOME = {k: 'tbilisi', name: T('თბილისი'), country: T('საქართველო'), ll: [44.793, 41.715]};
const CITIES = [
  {k: 'baku', name: T('ბაქო'), country: T('აზერბაიჯანი'), ll: [49.867, 40.409]},
  {k: 'yerevan', name: T('ერევანი'), country: T('სომხეთი'), ll: [44.513, 40.177]},
  {k: 'istanbul', name: T('სტამბოლი'), country: T('თურქეთი'), ll: [28.979, 41.008]},
  {k: 'moscow', name: T('მოსკოვი'), country: T('რუსეთი'), ll: [37.618, 55.751]},
  {k: 'kyiv', name: T('კიევი'), country: T('უკრაინა'), ll: [30.524, 50.450]},
  {k: 'minsk', name: T('მინსკი'), country: T('ბელარუსი'), ll: [27.559, 53.900]},
  {k: 'almaty', name: T('ალმათი'), country: T('ყაზახეთი'), ll: [76.886, 43.238]},
  {k: 'beijing', name: T('პეკინი'), country: T('ჩინეთი'), ll: [116.407, 39.904]}
];
const BOUNDS = [[25, 37.5], [118, 57.5]];
const fitAll = (map, opts = {}) => map.fitBounds(BOUNDS, {padding: {top: 40, bottom: 30, left: 24, right: 24}, pitch: 0, bearing: 0, ...opts});

// great-circle arc between two points, as a list of [lon, lat]
function arc(a, b, n = 96) {
  const r = Math.PI / 180, [l1, p1] = [a[0] * r, a[1] * r], [l2, p2] = [b[0] * r, b[1] * r];
  const v1 = [Math.cos(p1) * Math.cos(l1), Math.cos(p1) * Math.sin(l1), Math.sin(p1)], v2 = [Math.cos(p2) * Math.cos(l2), Math.cos(p2) * Math.sin(l2), Math.sin(p2)];
  const d = Math.acos(Math.min(1, v1[0] * v2[0] + v1[1] * v2[1] + v1[2] * v2[2])), out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, A = Math.sin((1 - t) * d) / Math.sin(d), B = Math.sin(t * d) / Math.sin(d);
    const x = A * v1[0] + B * v2[0], y = A * v1[1] + B * v2[1], z = A * v1[2] + B * v2[2];
    out.push([Math.atan2(y, x) / r, Math.atan2(z, Math.hypot(x, y)) / r]);
  }
  return out;
}

export function mount(box, onSelect = () => {}) {
  box.innerHTML = `<div class="om-map"></div><div class="om-tip" hidden></div><button class="om-back" type="button" hidden aria-label="${T('უკან')}">${T('← ყველა ოფისი')}</button>`;
  const tip = box.querySelector('.om-tip'), back = box.querySelector('.om-back');
  const map = new maplibregl.Map({
    container: box.querySelector('.om-map'),
    style: {
      version: 8,
      glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
      sources: {
        sat: {type: 'raster', tileSize: 256, maxzoom: 15, tiles: ['https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg'],
              attribution: '<a href="https://s2maps.eu" target="_blank" rel="noopener">Sentinel-2 cloudless</a> by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016 &amp; 2017)'},
        osm: {type: 'vector', url: 'https://tiles.openfreemap.org/planet', attribution: '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'},
        countries: {type: 'geojson', data: ROOT + 'film/office-countries.geojson', promoteId: 'en'},
        routes: {type: 'geojson', data: {type: 'FeatureCollection', features: CITIES.map(c => ({type: 'Feature', properties: {k: c.k}, geometry: {type: 'LineString', coordinates: arc(HOME.ll, c.ll)}}))}}
      },
      layers: [
        {id: 'sat', type: 'raster', source: 'sat', paint: {'raster-saturation': -0.25, 'raster-contrast': 0.12, 'raster-brightness-max': 0.92}},
        {id: 'country-fill', type: 'fill', source: 'countries', paint: {'fill-color': '#ffd08a', 'fill-opacity': ['case', ['boolean', ['feature-state', 'hover'], false], 0.22, 0.0]}},
        {id: 'country-line', type: 'line', source: 'countries', paint: {'line-color': '#ffd08a', 'line-width': 1, 'line-opacity': ['case', ['boolean', ['feature-state', 'hover'], false], 0.9, 0.28]}},
        {id: 'water', type: 'fill', source: 'osm', 'source-layer': 'water', minzoom: 9, paint: {'fill-color': '#0e3550', 'fill-opacity': 0.25}},
        {id: 'roads-minor', type: 'line', source: 'osm', 'source-layer': 'transportation', minzoom: 11, filter: ['in', ['get', 'class'], ['literal', ['minor', 'service', 'tertiary']]],
         paint: {'line-color': '#f6f1e6', 'line-opacity': 0.55, 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 0.4, 16, 3]}},
        {id: 'roads-major', type: 'line', source: 'osm', 'source-layer': 'transportation', minzoom: 7, filter: ['in', ['get', 'class'], ['literal', ['motorway', 'trunk', 'primary', 'secondary']]],
         paint: {'line-color': '#ffe2b0', 'line-opacity': ['interpolate', ['linear'], ['zoom'], 7, 0.35, 12, 0.85], 'line-width': ['interpolate', ['linear'], ['zoom'], 7, 0.6, 16, 6]}},
        {id: 'rail', type: 'line', source: 'osm', 'source-layer': 'transportation', minzoom: 10, filter: ['==', ['get', 'class'], 'rail'],
         paint: {'line-color': '#c9d6e6', 'line-opacity': 0.7, 'line-width': 1.2, 'line-dasharray': [3, 2]}},
        {id: 'buildings', type: 'fill-extrusion', source: 'osm', 'source-layer': 'building', minzoom: 14,
         paint: {'fill-extrusion-color': '#e9e2d4', 'fill-extrusion-opacity': 0.85, 'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 8], 'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0]}},
        {id: 'place-labels', type: 'symbol', source: 'osm', 'source-layer': 'place', minzoom: 10, filter: ['in', ['get', 'class'], ['literal', ['suburb', 'quarter', 'neighbourhood']]],
         layout: {'text-field': ['coalesce', ['get', 'name:ka'], ['get', 'name:latin'], ['get', 'name']], 'text-font': ['Noto Sans Regular'], 'text-size': 12},
         paint: {'text-color': '#ffffff', 'text-halo-color': 'rgba(0,0,0,.6)', 'text-halo-width': 1.4}},
        {id: 'routes-glow', type: 'line', source: 'routes', paint: {'line-color': '#ffb44d', 'line-width': 6, 'line-blur': 6, 'line-opacity': 0.35}},
        {id: 'routes', type: 'line', source: 'routes', layout: {'line-cap': 'round'}, paint: {'line-color': '#ffd08a', 'line-width': 1.8, 'line-dasharray': [2, 1.6]}}
      ]
    },
    bounds: BOUNDS, fitBoundsOptions: {padding: 24}, attributionControl: {compact: true}, cooperativeGestures: false, maxPitch: 70,
    locale: {
      'CooperativeGesturesHandler.WindowsHelpText': LANG === 'ka' ? 'რუკის გასადიდებლად გამოიყენეთ Ctrl + სქროლი' : T('win'),
      'CooperativeGesturesHandler.MacHelpText': LANG === 'ka' ? 'რუკის გასადიდებლად გამოიყენეთ ⌘ + სქროლი' : T('mac'),
      'CooperativeGesturesHandler.MobileHelpText': LANG === 'ka' ? 'რუკის გადასაადგილებლად გამოიყენეთ ორი თითი' : T('mob')
    }
  });
  map.addControl(new maplibregl.NavigationControl({showCompass: true, visualizePitch: true}), 'top-right');
  // keep the credits folded into the small (i) button until someone opens them
  map.once('load', () => { const a = box.querySelector('.maplibregl-ctrl-attrib'); if (a) a.classList.remove('maplibregl-compact-show'); });

  // city markers: hover or tap shows "city · country", click flies into the streets
  const show = (txt, x, y) => { tip.textContent = txt; tip.hidden = false; tip.style.left = `${x}px`; tip.style.top = `${y}px`; };
  const hide = () => { tip.hidden = true; };
  let inCity = false;
  [HOME, ...CITIES].forEach(c => {
    const el = document.createElement('button'); el.type = 'button'; el.className = 'om-pin' + (c === HOME ? ' home' : '');
    el.innerHTML = `<i></i><span>${c.name}</span>`; el.setAttribute('aria-label', `${c.name}, ${c.country}`);
    const m = new maplibregl.Marker({element: el, anchor: 'bottom'}).setLngLat(c.ll).addTo(map);
    el.addEventListener('mouseenter', () => { const p = map.project(c.ll); show(`${c.name} · ${c.country}`, p.x, p.y - 36); });
    el.addEventListener('mouseleave', hide);
    el.addEventListener('click', e => { e.stopPropagation(); hide(); inCity = true; back.hidden = false; onSelect(c.name);
      box.classList.add('in-city');
      map.flyTo({center: c.ll, zoom: 14.6, pitch: 58, bearing: -20, speed: 0.9, curve: 1.5, essential: true}); });
    c.marker = m;
  });
  // around the Caucasus the names crowd together: show them only once zoomed in (the dots stay; hover shows names)
  const crowded = new Set(['yerevan', 'baku', 'minsk', 'kyiv']);
  const declutter = () => { const z = map.getZoom(); [HOME, ...CITIES].forEach(c => { if (crowded.has(c.k)) c.marker.getElement().classList.toggle('quiet', z < 4.6); }); };
  map.on('zoom', declutter); map.once('load', declutter);
  back.addEventListener('click', () => { inCity = false; back.hidden = true; box.classList.remove('in-city'); fitAll(map, {duration: 2200}); });

  // countries: soft gold highlight and name on hover
  let hovered = null;
  map.on('mousemove', 'country-fill', e => {
    const f = e.features && e.features[0]; if (!f) return;
    if (hovered !== f.id) { if (hovered !== null) map.setFeatureState({source: 'countries', id: hovered}, {hover: false}); hovered = f.id; map.setFeatureState({source: 'countries', id: hovered}, {hover: true}); }
    if (!inCity) show(T(f.properties.name), e.point.x, e.point.y - 18);
  });
  map.on('mouseleave', 'country-fill', () => { if (hovered !== null) map.setFeatureState({source: 'countries', id: hovered}, {hover: false}); hovered = null; hide(); });
  map.on('click', 'country-fill', e => { const f = e.features && e.features[0]; if (f && !inCity) show(T(f.properties.name), e.point.x, e.point.y - 18); });

  // the routes march gently outward from Tbilisi
  let t0 = performance.now();
  const dash = [[0, 2, 1.6], [0.5, 2, 1.1], [1, 2, 0.6], [1.5, 2, 0.1]];
  let last = -1;
  (function tick(now) { const s = Math.floor(((now - t0) / 140) % 4); if (s !== last && map.isStyleLoaded()) { last = s; map.setPaintProperty('routes', 'line-dasharray', dash[s].slice(1)); } requestAnimationFrame(tick); })(t0);
  return map;
}
