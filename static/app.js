const T = {
  en: {
    tagline: 'what a California block is worth',
    h1: 'A block, priced from twelve numbers.',
    lede: 'Every dot below is a census block group from the 1990 California census. Move the marker and the sliders: the model prices that block and shows the band it expects the real price to fall in.',
    place: 'Where the block is', north: 'North to south', east: 'West to east', coast: 'Coast',
    income: 'Median income', age: 'Median house age', rooms: 'Rooms per household', people: 'People per household',
    estimate: 'The estimate', to: 'to', band: '80% band',
    moves: 'What moves it',
    fmae: 'mean error on 4,128 held-out blocks', fr2: 'R squared on those blocks', fcov: 'of real prices fell inside the band',
    flat: 'nothing here moves it more than a few hundred dollars',
    fine: 'Block-level medians, not a house. 4.7% of the records are capped at $500,001 in the source file, so the very top of the market is flattened here.',
    above: 'above', below: 'below', median: 'the state median block',
    names: { median_income: 'median income', age: 'house age', rooms_per_household: 'rooms per household', people_per_household: 'people per household' },
    dollars: (n) => '$' + n.toLocaleString('en-US')
  },
  ar: {
    tagline: 'قيمة بلوك في كاليفورنيا',
    h1: 'بلوك، بسعر من اثنا عشر رقمًا.',
    lede: 'كل نقطة تحت دي بلوك إحصائي من تعداد كاليفورنيا ١٩٩٠. حرّك العلامة والشرائط: الموديل يسعّر البلوك ويوريك النطاق اللي متوقع السعر الحقيقي يقع فيه.',
    place: 'مكان البلوك', north: 'من الشمال للجنوب', east: 'من الغرب للشرق', coast: 'الساحل',
    income: 'متوسط الدخل', age: 'متوسط عمر البيت', rooms: 'غرف لكل أسرة', people: 'أفراد لكل أسرة',
    estimate: 'التقدير', to: 'إلى', band: 'نطاق ٨٠٪',
    moves: 'إيه اللي بيحرّكه',
    fmae: 'متوسط الخطأ على ٤١٢٨ بلوك', fr2: 'معامل التحديد على نفس البلوكات', fcov: 'من الأسعار الحقيقية وقعت داخل النطاق',
    flat: 'مفيش حاجة هنا بتحرّكه بأكثر من كام مية دولار',
    fine: 'متوسطات على مستوى البلوك، مش بيت بعينه. ٤٫٧٪ من السجلات مسقوفة عند ٥٠٠٠٠١ دولار في الملف الأصلي، فقمة السوق مسطّحة هنا.',
    above: 'أعلى من', below: 'أقل من', median: 'متوسط الولاية',
    names: { median_income: 'متوسط الدخل', age: 'عمر البيت', rooms_per_household: 'غرف لكل أسرة', people_per_household: 'أفراد لكل أسرة' },
    dollars: (n) => '$' + n.toLocaleString('en-US')
  }
};

const state = { lang: 'en', lat: 36.5, lon: -119.6, ocean: 'INLAND', income: 3.9, age: 29, rooms: 5.4, people: 3.1, median: 179700 };
const $ = (s) => document.querySelector(s);

function paint() {
  const t = T[state.lang];
  document.documentElement.lang = state.lang;
  document.documentElement.dir = state.lang === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-i]').forEach((el) => { const v = t[el.dataset.i]; if (typeof v === 'string') el.textContent = v; });
  $('#en').classList.toggle('on', state.lang === 'en');
  $('#ar').classList.toggle('on', state.lang === 'ar');
  render(last);
}

function dot() {
  const x = ((state.lon + 124.4) / (114.3 + 124.4)) * 0;
  const px = 44 + ((state.lon + 124.4) / 10.1) * 218;
  const py = 20 + ((42.0 - state.lat) / 9.5) * 352;
  const g = document.getElementById('dot');
  g.setAttribute('transform', `translate(${px.toFixed(1)},${py.toFixed(1)})`);
}

let last = null;

function render(d) {
  const t = T[state.lang];
  if (!d) return;
  $('#value').textContent = d.value.toLocaleString('en-US');
  $('#low').textContent = t.dollars(d.low);
  $('#high').textContent = t.dollars(d.high);
  const scale = Math.max(250000, Math.round((d.high * 1.25) / 50000) * 50000);
  const pct = Math.min(100, Math.max(0, (100 * d.value) / scale));
  $('#tick').style.left = `calc(${pct}% - 1.5px)`;
  $('#fill').style.width = `${Math.min(100, (100 * (d.high - d.low)) / scale)}%`;
  $('#fill').style.left = `${Math.min(100, (100 * d.low) / scale)}%`;
  const diff = d.value - state.median;
  $('#vs').textContent = `${t.dollars(Math.abs(diff))} ${diff >= 0 ? t.above : t.below} ${t.median}`;
  $('#drivers').innerHTML = d.drivers.length
    ? d.drivers.map((x) => `<li><span>${t.names[x.key] || x.key}</span><b>${x.delta > 0 ? '+' : '−'}${t.dollars(Math.abs(x.delta))}</b></li>`).join('')
    : `<li class="flat"><span>${t.flat}</span><b>—</b></li>`;
}

async function price() {
  const res = await fetch('/api/value', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ latitude: state.lat, longitude: state.lon, ocean: state.ocean, income: state.income, age: state.age, rooms: state.rooms, people: state.people })
  });
  last = await res.json();
  render(last);
}

async function meta() {
  const res = await fetch('/api/meta');
  const { results } = await res.json();
  state.median = results.median_price;
  $('#fMae').textContent = '$' + results.mae.toLocaleString('en-US');
  $('#fR2').textContent = results.r2.toFixed(3);
  $('#fCov').textContent = results.interval_coverage.toFixed(1) + '%';
  price();
}

$('#en').addEventListener('click', () => { state.lang = 'en'; paint(); });
$('#ar').addEventListener('click', () => { state.lang = 'ar'; paint(); });
$('#lat').addEventListener('input', (e) => { state.lat = Number(e.target.value) / 100; $('#latOut').textContent = state.lat.toFixed(1); dot(); price(); });
$('#lon').addEventListener('input', (e) => { state.lon = Number(e.target.value) / 100; $('#lonOut').textContent = state.lon.toFixed(1); dot(); price(); });
$('#ocean').addEventListener('change', (e) => { state.ocean = e.target.value; price(); });
$('#income').addEventListener('input', (e) => { state.income = Number(e.target.value) / 10; $('#incomeOut').textContent = state.income.toFixed(1); price(); });
$('#age').addEventListener('input', (e) => { state.age = Number(e.target.value); $('#ageOut').textContent = state.age; price(); });
$('#rooms').addEventListener('input', (e) => { state.rooms = Number(e.target.value) / 10; $('#roomsOut').textContent = state.rooms.toFixed(1); price(); });
$('#people').addEventListener('input', (e) => { state.people = Number(e.target.value) / 10; $('#peopleOut').textContent = state.people.toFixed(1); price(); });

dot(); meta(); paint();
