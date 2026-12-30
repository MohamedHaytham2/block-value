const T = {
  en: {
    tagline: 'what a California block is worth',
    eyebrow: 'California housing · 20,640 blocks',
    title: 'Move a slider. Watch the block reprice.',
    lede: 'No submit button. Every control on the left feeds the model straight away, so the estimate and its band redraw as you drag.',
    m1: 'average error', m2: 'R² on held-out blocks', m3: 'band covers',
    blocktitle: 'The block', blockhint: 'Five inputs, all live',
    reset: 'Reset',
    ocean: 'Where it is',
    income: 'Median household income', tenk: '× $10k', poor: 'low', rich: 'high',
    age: 'Median house age', years: 'yrs',
    rooms: 'Rooms per household',
    people: 'People per household',
    where: 'Coordinates',
    esteyebrow: 'Estimated value',
    live: 'live',
    bandnote: '80% band',
    moves: 'What moves it',
    fine: 'Gradient boosted trees over twelve features, trained on 16,512 blocks and tested on 4,128 it never saw.',
    footnote: 'Capped at $500,001 in the source file, 4.7% of rows. Those blocks read as ceiling, not estimate.',
    kband: '80% band width', kmiss: 'Typical miss',
    same: 'typical block would give',
    tags: { income_up: 'income +25%', rooms_up: 'rooms +20%', people_up: 'people +20%', age_up: 'age +10 years' },
    oceanNames: {
      '<1H OCEAN': '<1h to ocean', 'INLAND': 'inland', 'ISLAND': 'island',
      'NEAR BAY': 'near the bay', 'NEAR OCEAN': 'near ocean'
    },
    driverNames: {
      median_income: 'income', age: 'house age',
      rooms_per_household: 'rooms per household', people_per_household: 'people per household'
    }
  },
  ar: {
    tagline: 'قيمة البلوك في كاليفورنيا',
    eyebrow: 'إسكان كاليفورنيا · ٢٠٦٤٠ بلوك',
    title: 'حرّك الشريط، والسعر يتغير.',
    lede: 'مفيش زرار إرسال. كل عنصر تحكم على الشمال بيغذي الموديل على طول، فالتقدير ونطاقه بيتحركوا وانت بتسحب.',
    m1: 'متوسط الخطأ', m2: 'معامل التحديد على بلوكات مش شافها', m3: 'تغطية النطاق',
    blocktitle: 'البلوك', blockhint: 'خمسة مدخلات، كلها لايف',
    reset: 'من الأول',
    ocean: 'مكانه',
    income: 'متوسط دخل الأسرة', tenk: '× ١٠ آلاف', poor: 'قليل', rich: 'عالي',
    age: 'متوسط عمر البيت', years: 'سنة',
    rooms: 'أوضة لكل أسرة',
    people: 'أفراد لكل أسرة',
    where: 'الإحداثيات',
    esteyebrow: 'القيمة المتوقعة',
    live: 'لايف',
    bandnote: 'نطاق ٨٠٪',
    moves: 'إيه اللي بيحرّك السعر',
    fine: 'أشجار معززة على اتناشر خاصية، اتدربت على ١٦٥١٢ بلوك واتجربت على ٤١٢٨ مش شافتهم.',
    footnote: 'محدد عند ٥٠٠٠٠١ دولار في الملف الأصلي، ٤.٧٪ من الصفوف. البلوكات دي بتقرا كسقف، مش تقدير.',
    kband: 'عرض نطاق ٨٠٪', kmiss: 'الخطأ المعتاد',
    same: 'البلوك العادي كان هيدّي',
    tags: { income_up: 'الدخل +٢٥٪', rooms_up: 'الأوض +٢٠٪', people_up: 'الأفراد +٢٠٪', age_up: 'العمر +١٠ سنين' },
    oceanNames: {
      '<1H OCEAN': 'أقل من ساعة من البحر', 'INLAND': 'داخل البلد', 'ISLAND': 'جزيرة',
      'NEAR BAY': 'قريب من الخليج', 'NEAR OCEAN': 'قريب من البحر'
    },
    driverNames: {
      median_income: 'الدخل', age: 'عمر البيت',
      rooms_per_household: 'الأوض لكل أسرة', people_per_household: 'الأفراد لكل أسرة'
    }
  }
};

const state = {
  lang: 'en',
  ocean: 'INLAND',
  income: 3.9, age: 29, rooms: 5.4, people: 3.1, lat: 36.5, lon: -119.6,
  last: null,
  busy: false,
  timer: null
};

const d = () => T[state.lang];
const $ = (id) => document.getElementById(id);
const money = (n) => '$' + Math.round(n).toLocaleString('en-US');

let oceanList = ['<1H OCEAN', 'INLAND', 'ISLAND', 'NEAR BAY', 'NEAR OCEAN'];

function paintChrome() {
  document.documentElement.lang = state.lang;
  document.documentElement.dir = state.lang === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-i]').forEach((el) => {
    const k = el.dataset.i;
    if (d()[k]) el.textContent = d()[k];
  });
  $('en').classList.toggle('on', state.lang === 'en');
  $('ar').classList.toggle('on', state.lang === 'ar');
  paintOcean();
  paintOutputs();
  if (state.last) paintEstimate(state.last);
}

function paintOcean() {
  const box = $('ocean');
  box.innerHTML = oceanList.map((o) =>
    `<button type="button" data-o="${o}" class="${o === state.ocean ? 'on' : ''}">${d().oceanNames[o] || o}</button>`
  ).join('');
  box.querySelectorAll('button').forEach((b) => {
    b.addEventListener('click', () => {
      state.ocean = b.dataset.o;
      paintOcean();
      push();
    });
  });
}

function paintOutputs() {
  $('incomeOut').innerHTML = state.income.toFixed(1) + `<span data-i="tenk">${d().tenk}</span>`;
  $('ageOut').innerHTML = Math.round(state.age) + `<span data-i="years">${d().years}</span>`;
  $('roomsOut').textContent = state.rooms.toFixed(1);
  $('peopleOut').textContent = state.people.toFixed(1);
  const ns = state.lat >= 0 ? 'N' : 'S';
  const ew = state.lon >= 0 ? 'E' : 'W';
  $('geoOut').textContent = `${Math.abs(state.lat).toFixed(1)}°${ns} · ${Math.abs(state.lon).toFixed(1)}°${ew}`;
}

function paintEstimate(data) {
  $('price').textContent = money(data.value);

  const span = Math.max(1, data.high - data.low);
  const pad = span * 0.18;
  const lo = data.low - pad;
  const hi = data.high + pad;
  const toPct = (v) => Math.max(0, Math.min(100, ((v - lo) / (hi - lo)) * 100));

  $('bandRange').style.left = toPct(data.low) + '%';
  $('bandRange').style.width = Math.max(2, toPct(data.high) - toPct(data.low)) + '%';
  $('bandMid').style.left = 'calc(' + toPct(data.value) + '% - 1px)';
  $('lowLabel').textContent = money(data.low);
  $('highLabel').textContent = money(data.high);
  $('bandWidth').textContent = money(data.high - data.low);

  const movers = (data.drivers || []).map((x) => {
    const sign = x.delta > 0 ? 'up' : 'down';
    const label = (x.delta > 0 ? '+' : '\u2212') + money(Math.abs(x.delta));
    const tag = d().tags[x.tag] || '';
    return `<li><span>${d().driverNames[x.key] || x.key} <em>${tag}</em></span><b class="${sign}">${label}</b></li>`;
  }).join('');
  $('movers').innerHTML = movers;
}

async function fetchValue() {
  state.busy = true;
  $('live').classList.add('busy');
  $('price').classList.add('busy');
  try {
    const res = await fetch('/api/value', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ocean: state.ocean, income: state.income, age: state.age,
        rooms: state.rooms, people: state.people,
        latitude: state.lat, longitude: state.lon
      })
    });
    state.last = await res.json();
    paintEstimate(state.last);
  } finally {
    state.busy = false;
    $('live').classList.remove('busy');
    $('price').classList.remove('busy');
  }
}

function push() {
  clearTimeout(state.timer);
  state.timer = setTimeout(fetchValue, 90);
}

function bind(id, key, fmt) {
  const el = $(id);
  el.addEventListener('input', () => {
    state[key] = Number(el.value);
    paintOutputs();
    push();
  });
}

bind('income', 'income');
bind('age', 'age');
bind('rooms', 'rooms');
bind('people', 'people');

$('reset').addEventListener('click', () => {
  state.ocean = 'INLAND';
  state.income = 3.9; state.age = 29; state.rooms = 5.4; state.people = 3.1;
  state.lat = 36.5; state.lon = -119.6;
  $('income').value = 3.9; $('age').value = 29; $('rooms').value = 5.4;
  $('people').value = 3.1;
  paintChrome();
  push();
});

$('en').addEventListener('click', () => { state.lang = 'en'; paintChrome(); });
$('ar').addEventListener('click', () => { state.lang = 'ar'; paintChrome(); });

(async function boot() {
  paintChrome();
  try {
    const res = await fetch('/api/meta');
    const body = await res.json();
    if (body.ocean && body.ocean.length) oceanList = body.ocean;
  } catch (e) { /* keep the default list */ }
  paintChrome();
  fetchValue();
})();
