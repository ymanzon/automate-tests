import { test, expect } from '@playwright/test';

// Funciones integradas ({random(1,9)}, {date("+7d")}, {upper(x)}…) y operadores: mismo código que usa la extensión.
const lib = (function makeLib(R) {
    const NUM = /^-?(0|[1-9]\d*)(\.\d+)?$/;
    const isNum = (v) => (typeof v === 'number' && isFinite(v)) || (typeof v === 'string' && NUM.test(v.trim()));
    const str = (v) => {
      if (v == null) return '';
      if (typeof v === 'number') return Number.isInteger(v) ? String(v) : String(parseFloat(v.toPrecision(12)));
      return typeof v === 'object' ? JSON.stringify(v) : String(v);
    };
    const num = (v) => {
      if (!isNum(v)) throw new Error('"' + str(v) + '" no es un número');
      return Number(v);
    };
    const truthy = (v) => !(v == null || v === false || v === 0 || v === '' || v === '0' || v === 'false');
    const pad2 = (n) => String(n).padStart(2, '0');
    const intIn = (a, b) => { a = Math.ceil(num(a)); b = Math.floor(num(b)); if (b < a) throw new Error('random(min, max): min es mayor que max'); return a + Math.floor(R() * (b - a + 1)); };
    const hex = () => Math.floor(R() * 16).toString(16);
    const L = {
      // operadores
      add: (a, b) => (isNum(a) && isNum(b) ? Number(a) + Number(b) : str(a) + str(b)),
      sub: (a, b) => num(a) - num(b),
      mul: (a, b) => num(a) * num(b),
      div: (a, b) => { if (num(b) === 0) throw new Error('división entre cero'); return num(a) / num(b); },
      mod: (a, b) => { if (num(b) === 0) throw new Error('división entre cero'); return num(a) % num(b); },
      eq: (a, b) => (isNum(a) && isNum(b) ? Number(a) === Number(b) : str(a) === str(b)),
      ne: (a, b) => !L.eq(a, b),
      lt: (a, b) => (isNum(a) && isNum(b) ? Number(a) < Number(b) : str(a) < str(b)),
      le: (a, b) => (isNum(a) && isNum(b) ? Number(a) <= Number(b) : str(a) <= str(b)),
      gt: (a, b) => (isNum(a) && isNum(b) ? Number(a) > Number(b) : str(a) > str(b)),
      ge: (a, b) => (isNum(a) && isNum(b) ? Number(a) >= Number(b) : str(a) >= str(b)),
      truthy, num, str,
      and: async (a, b) => { const x = await a(); return truthy(x) ? b() : x; },
      or: async (a, b) => { const x = await a(); return truthy(x) ? x : b(); },
      // aleatorios
      random: (...a) => {
        if (a.length === 0) return R();
        if (a.length === 2) return intIn(a[0], a[1]);
        throw new Error('random() recibe 0 o 2 argumentos: random() o random(min, max)');
      },
      pick: (...a) => { const l = a.length === 1 && Array.isArray(a[0]) ? a[0] : a; if (!l.length) throw new Error('pick() necesita al menos un valor'); return l[Math.floor(R() * l.length)]; },
      uuid: () => { const t = '10000000-1000-4000-8000-100000000000'; return t.replace(/[018]/g, (c) => (c === '1' ? hex() : c === '0' ? hex() : (8 + Math.floor(R() * 4)).toString(16))); },
      // fechas: date("+7d", "yyyy-MM-dd")  ·  unidades: s m h d w M y  ·  now() = milisegundos
      now: () => Date.now(),
      date: (offset, fmt) => {
        const d = new Date();
        if (offset != null && offset !== '') {
          const m = String(offset).trim().match(/^([+-]?\d+)\s*([smhdwMy])$/);
          if (!m) throw new Error('date(): desfase no válido "' + offset + '" (ejemplos: "+7d", "-1M", "+2h")');
          const n = Number(m[1]);
          ({ s: () => d.setSeconds(d.getSeconds() + n), m: () => d.setMinutes(d.getMinutes() + n), h: () => d.setHours(d.getHours() + n), d: () => d.setDate(d.getDate() + n), w: () => d.setDate(d.getDate() + 7 * n), M: () => d.setMonth(d.getMonth() + n), y: () => d.setFullYear(d.getFullYear() + n) })[m[2]]();
        }
        return String(fmt || 'yyyy-MM-dd').replace(/yyyy|MM|dd|HH|mm|ss/g, (t) => ({ yyyy: d.getFullYear(), MM: pad2(d.getMonth() + 1), dd: pad2(d.getDate()), HH: pad2(d.getHours()), mm: pad2(d.getMinutes()), ss: pad2(d.getSeconds()) })[t]);
      },
      age: (birth) => {
        const b = new Date(String(birth)), n = new Date();
        if (isNaN(b)) throw new Error('age(): fecha no válida "' + birth + '" (usa yyyy-MM-dd)');
        let a = n.getFullYear() - b.getFullYear();
        if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) a--;
        return a;
      },
      // números
      round: (x, d) => { const k = Math.pow(10, d == null ? 0 : num(d)); return Math.round(num(x) * k) / k; },
      floor: (x) => Math.floor(num(x)), ceil: (x) => Math.ceil(num(x)), abs: (x) => Math.abs(num(x)),
      min: (...a) => Math.min(...a.map(num)), max: (...a) => Math.max(...a.map(num)),
      int: (x) => { const n = parseInt(str(x), 10); if (isNaN(n)) throw new Error('int(): "' + str(x) + '" no es un número'); return n; },
      // texto
      upper: (s) => str(s).toUpperCase(), lower: (s) => str(s).toLowerCase(), trim: (s) => str(s).trim(),
      len: (s) => (Array.isArray(s) ? s.length : str(s).length),
      pad: (s, n, ch) => str(s).padStart(num(n), ch == null ? ' ' : str(ch)),
      replace: (s, a, b) => str(s).split(str(a)).join(str(b)),
      slice: (s, a, b) => str(s).slice(num(a), b == null ? undefined : num(b)),
      contains: (s, sub) => str(s).includes(str(sub)),
      split: (s, sep) => str(s).split(str(sep)),
      join: (a, sep) => (Array.isArray(a) ? a : [a]).map(str).join(sep == null ? ',' : str(sep)),
    };
    return L;
  })(Math.random);

// Datos: se ejecuta el test una vez por fila. Edita este arreglo o cárgalo desde tu propio CSV.
const rows: Record<string, string>[] = [
  {"val1":"5000","val2":"0000","val3":"0000","val4":"0015","cvv":"933"},
  {"val1":"5000","val2":"0000","val3":"0000","val4":"0016","cvv":"589"},
  {"val1":"5000","val2":"0000","val3":"0000","val4":"0018","cvv":"510"},
  {"val1":"5000","val2":"0000","val3":"0000","val4":"0010","cvv":"193"},
  {"val1":"5000","val2":"0000","val3":"0000","val4":"0017","cvv":"956"},
  {"val1":"5000","val2":"0000","val3":"0000","val4":"0019","cvv":"580"},
  {"val1":"5000","val2":"0000","val3":"0000","val4":"0100","cvv":"681"},
  {"val1":"5000","val2":"0000","val3":"0000","val4":"0094","cvv":"401"},
  {"val1":"5000","val2":"0000","val3":"0000","val4":"0095","cvv":"356"},
  {"val1":"5000","val2":"0000","val3":"0000","val4":"0102","cvv":"160"},
  {"val1":"5000","val2":"0000","val3":"0000","val4":"0096","cvv":"575"},
  {"val1":"5000","val2":"0000","val3":"0000","val4":"0098","cvv":"598"},
  {"val1":"5000","val2":"0000","val3":"0000","val4":"0101","cvv":"806"},
  {"val1":"5000","val2":"0000","val3":"0000","val4":"0099","cvv":"210"},
  {"val1":"5000","val2":"0000","val3":"0000","val4":"0097","cvv":"607"},
  {"val1":"5000","val2":"0000","val3":"0000","val4":"0108","cvv":"110"},
  {"val1":"5000","val2":"0000","val3":"0000","val4":"0107","cvv":"314"},
  {"val1":"5000","val2":"0000","val3":"0000","val4":"0106","cvv":"255"},
  {"val1":"5000","val2":"0000","val3":"0000","val4":"0105","cvv":"934"},
  {"val1":"5000","val2":"0000","val3":"0000","val4":"0001","cvv":"358"},
  {"val1":"5000","val2":"0000","val3":"0000","val4":"0003","cvv":"715"},
  {"val1":"5000","val2":"0000","val3":"0000","val4":"0002","cvv":"688"},
  {"val1":"5000","val2":"0000","val3":"0000","val4":"0000","cvv":"754"},
  {"val1":"5000","val2":"0000","val3":"0000","val4":"0005","cvv":"405"},
  {"val1":"5000","val2":"0000","val3":"0000","val4":"0022","cvv":"667"},
  {"val1":"5000","val2":"0000","val3":"0000","val4":"0028","cvv":"798"},
  {"val1":"5000","val2":"0000","val3":"0000","val4":"0029","cvv":"470"},
  {"val1":"5000","val2":"0000","val3":"0000","val4":"0081","cvv":"283"},
  {"val1":"5000","val2":"0000","val3":"0000","val4":"0118","cvv":"452"},
  {"val1":"5000","val2":"0000","val3":"0000","val4":"0116","cvv":"265"},
  {"val1":"5000","val2":"0000","val3":"0000","val4":"0195","cvv":"649"},
  {"val1":"5000","val2":"0000","val3":"0000","val4":"0224","cvv":"602"},
  {"val1":"5000","val2":"0000","val3":"0000","val4":"0219","cvv":"151"},
  {"val1":"5000","val2":"0000","val3":"0000","val4":"0211","cvv":"472"},
  {"val1":"5000","val2":"0000","val3":"0000","val4":"0213","cvv":"583"},
  {"val1":"5000","val2":"0000","val3":"0000","val4":"0215","cvv":"569"},
  {"val1":"5000","val2":"0000","val3":"0000","val4":"0212","cvv":"855"},
  {"val1":"5000","val2":"0000","val3":"0000","val4":"0217","cvv":"461"},
  {"val1":"5000","val2":"0000","val3":"0000","val4":"0221","cvv":"535"},
  {"val1":"5000","val2":"0000","val3":"0000","val4":"0209","cvv":"805"},
  {"val1":"5000","val2":"0000","val3":"0000","val4":"0220","cvv":"831"},
  {"val1":"5000","val2":"0000","val3":"0000","val4":"0226","cvv":"974"},
  {"val1":"5000","val2":"0000","val3":"0000","val4":"0214","cvv":"185"},
  {"val1":"5000","val2":"0000","val3":"0000","val4":"0218","cvv":"424"},
  {"val1":"5000","val2":"0000","val3":"0000","val4":"0222","cvv":"782"},
  {"val1":"5000","val2":"0000","val3":"0000","val4":"0156","cvv":"440"},
  {"val1":"5000","val2":"0000","val3":"0000","val4":"0223","cvv":"749"},
  {"val1":"5000","val2":"0000","val3":"0000","val4":"0216","cvv":"665"},
  {"val1":"5000","val2":"0000","val3":"0000","val4":"0225","cvv":"409"},
  {"val1":"5000","val2":"0000","val3":"0000","val4":"0227","cvv":"371"},
  {"val1":"5000","val2":"0000","val3":"0000","val4":"0210","cvv":"407"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2185","cvv":"979"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2122","cvv":"653"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2123","cvv":"992"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2124","cvv":"782"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2125","cvv":"544"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2126","cvv":"869"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2127","cvv":"433"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2128","cvv":"672"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2129","cvv":"213"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2130","cvv":"948"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2131","cvv":"997"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2132","cvv":"311"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2133","cvv":"262"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2134","cvv":"521"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2135","cvv":"998"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2136","cvv":"668"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2137","cvv":"998"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2113","cvv":"803"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2044","cvv":"666"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2098","cvv":"940"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2099","cvv":"624"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2100","cvv":"272"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2101","cvv":"237"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2102","cvv":"615"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2104","cvv":"190"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2105","cvv":"114"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2111","cvv":"943"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2112","cvv":"240"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2114","cvv":"521"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2115","cvv":"596"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2116","cvv":"505"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2117","cvv":"334"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2118","cvv":"405"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2119","cvv":"676"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2120","cvv":"885"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2121","cvv":"324"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"1211","cvv":"544"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"1121","cvv":"212"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"1118","cvv":"801"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"1119","cvv":"281"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"1120","cvv":"963"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"1122","cvv":"668"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"1123","cvv":"356"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"1124","cvv":"912"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"1125","cvv":"871"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"1126","cvv":"773"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"1127","cvv":"775"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"1128","cvv":"696"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"1129","cvv":"285"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"1130","cvv":"325"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"1131","cvv":"523"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"1132","cvv":"613"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"1133","cvv":"894"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"1134","cvv":"778"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"1137","cvv":"782"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2053","cvv":"290"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2050","cvv":"460"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2051","cvv":"705"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2052","cvv":"681"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2055","cvv":"949"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2056","cvv":"736"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2057","cvv":"754"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2058","cvv":"279"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2059","cvv":"547"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2060","cvv":"314"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2061","cvv":"563"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2062","cvv":"489"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2063","cvv":"375"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2064","cvv":"858"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2068","cvv":"347"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2065","cvv":"144"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2066","cvv":"155"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2067","cvv":"876"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2069","cvv":"385"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2070","cvv":"379"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2071","cvv":"853"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2072","cvv":"786"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2073","cvv":"184"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2074","cvv":"511"},
  {"val1":"5000","val2":"0000","val3":"0074","val4":"1826","cvv":"655"},
  {"val1":"5000","val2":"0000","val3":"0074","val4":"1829","cvv":"839"},
  {"val1":"5000","val2":"0000","val3":"0074","val4":"1831","cvv":"243"},
  {"val1":"5000","val2":"0000","val3":"0060","val4":"1095","cvv":"703"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2075","cvv":"143"},
  {"val1":"5000","val2":"0000","val3":"0063","val4":"2076","cvv":"824"},
  {"val1":"5000","val2":"0000","val3":"0060","val4":"1090","cvv":"735"},
  {"val1":"5000","val2":"0000","val3":"0060","val4":"1091","cvv":"111"},
  {"val1":"5000","val2":"0000","val3":"0060","val4":"1092","cvv":"492"},
  {"val1":"5000","val2":"0000","val3":"0060","val4":"1097","cvv":"451"},
  {"val1":"5000","val2":"0000","val3":"0060","val4":"1098","cvv":"114"},
  {"val1":"5000","val2":"0000","val3":"0060","val4":"1099","cvv":"465"},
  {"val1":"5000","val2":"0000","val3":"0060","val4":"1100","cvv":"385"},
  {"val1":"5000","val2":"0000","val3":"0060","val4":"1101","cvv":"363"},
  {"val1":"5000","val2":"0000","val3":"0060","val4":"1102","cvv":"355"},
  {"val1":"5000","val2":"0000","val3":"0060","val4":"1103","cvv":"331"},
  {"val1":"5000","val2":"0000","val3":"0060","val4":"1104","cvv":"667"},
  {"val1":"5000","val2":"0000","val3":"0060","val4":"1105","cvv":"614"},
  {"val1":"5000","val2":"0000","val3":"0060","val4":"1106","cvv":"154"},
  {"val1":"5000","val2":"0000","val3":"0064","val4":"4183","cvv":"704"},
  {"val1":"5000","val2":"0000","val3":"0064","val4":"4184","cvv":"796"},
  {"val1":"5000","val2":"0000","val3":"0064","val4":"4185","cvv":"930"},
  {"val1":"5000","val2":"0000","val3":"0064","val4":"4186","cvv":"491"},
  {"val1":"5000","val2":"0000","val3":"0064","val4":"4187","cvv":"434"},
  {"val1":"5000","val2":"0000","val3":"0064","val4":"4188","cvv":"214"},
  {"val1":"5000","val2":"0000","val3":"0064","val4":"4189","cvv":"416"},
  {"val1":"5000","val2":"0000","val3":"0064","val4":"4190","cvv":"900"},
  {"val1":"5000","val2":"0000","val3":"0064","val4":"4191","cvv":"445"},
  {"val1":"5000","val2":"0000","val3":"0064","val4":"4192","cvv":"412"},
  {"val1":"5000","val2":"0000","val3":"0064","val4":"4199","cvv":"773"},
  {"val1":"5000","val2":"0000","val3":"0064","val4":"4200","cvv":"766"},
  {"val1":"5000","val2":"0000","val3":"0064","val4":"4201","cvv":"748"},
  {"val1":"5000","val2":"0000","val3":"0064","val4":"4202","cvv":"705"},
  {"val1":"5000","val2":"0000","val3":"0064","val4":"4203","cvv":"860"},
  {"val1":"5000","val2":"0000","val3":"0064","val4":"4207","cvv":"418"},
  {"val1":"5000","val2":"0000","val3":"0064","val4":"4209","cvv":"486"},
  {"val1":"5000","val2":"0000","val3":"0064","val4":"4212","cvv":"780"},
  {"val1":"5000","val2":"0000","val3":"0064","val4":"4213","cvv":"887"},
  {"val1":"5000","val2":"0000","val3":"0010","val4":"0755","cvv":"583"},
  {"val1":"5000","val2":"0000","val3":"0064","val4":"4197","cvv":"921"},
  {"val1":"5000","val2":"0000","val3":"0064","val4":"4198","cvv":"628"},
  {"val1":"5000","val2":"0000","val3":"0010","val4":"0753","cvv":"109"},
  {"val1":"5000","val2":"0000","val3":"0010","val4":"0756","cvv":"312"},
  {"val1":"5000","val2":"0000","val3":"0010","val4":"0759","cvv":"462"},
  {"val1":"5000","val2":"0000","val3":"0010","val4":"0757","cvv":"810"},
  {"val1":"5000","val2":"0000","val3":"0010","val4":"0763","cvv":"725"},
  {"val1":"5000","val2":"0000","val3":"0010","val4":"0761","cvv":"612"},
];

for (const [i, rowVars] of rows.entries()) {
  test("TARJETAS_FISICAS" + ` · fila ${i + 1}`, async ({ page }) => {
    const vars: Record<string, any> = { ...rowVars, row: i + 1, rows: rows.length, seed: 0 };
    await page.goto("https://checkout-qroo-dev.transporte.mrptechnology.mx/");
    await page.locator("#root > div:nth-of-type(1) > div > div > div > div > div > div > div:nth-of-type(2) > div > button").first().click();
    await page.waitForTimeout(Math.round(Number(lib.random(1, 5)) * 1000));
    await page.waitForURL(new RegExp("/recargas"));
    await page.waitForTimeout(Math.round(Number(lib.random(1, 5)) * 1000));
    await page.locator("#root > div:nth-of-type(1) > div > div > div:nth-of-type(2) > div > div:nth-of-type(3) > div:nth-of-type(1) > div > div > input").first().fill(`${lib.str(vars.val1)}`);
    await page.locator("#root > div:nth-of-type(1) > div > div > div:nth-of-type(2) > div > div:nth-of-type(3) > div:nth-of-type(2) > div > div > input").first().fill(`${lib.str(vars.val2)}`);
    await page.locator("#root > div:nth-of-type(1) > div > div > div:nth-of-type(2) > div > div:nth-of-type(3) > div:nth-of-type(3) > div > div > input").first().fill(`${lib.str(vars.val3)}`);
    await page.locator("#root > div:nth-of-type(1) > div > div > div:nth-of-type(2) > div > div:nth-of-type(3) > div:nth-of-type(4) > div > div > input").first().fill(`${lib.str(vars.val4)}`);
    await page.locator("#root > div:nth-of-type(1) > div > div > div:nth-of-type(2) > div > div:nth-of-type(3) > div:nth-of-type(4) > div > div > input").first().press("Tab");
    await page.waitForTimeout(Math.round(Number(lib.random(1, 5)) * 1000));
    await page.locator("input[placeholder=\"CVV\"]").first().fill(`${lib.str(vars.cvv)}`);
    await page.waitForTimeout(Math.round(Number(lib.random(1, 5)) * 1000));
    await page.locator("input[placeholder=\"CVV\"]").first().press("Tab");
    await page.waitForTimeout(Math.round(Number(lib.random(1, 5)) * 1000));
    await page.locator("#root > div:nth-of-type(1) > div > div > div:nth-of-type(2) > div > div:nth-of-type(4) > div:nth-of-type(2) > button").first().click();
    await page.locator("#root > div:nth-of-type(1) > div > div > div:nth-of-type(2) > div > div:nth-of-type(7) > div > div:nth-of-type(2) > div > div > div > p").first().click();
    await page.waitForTimeout(Math.round(Number(lib.random(1, 5)) * 1000));
    await page.locator("#root > div:nth-of-type(1) > div > div > div:nth-of-type(2) > div > div:nth-of-type(9) > div:nth-of-type(1) > div > div > img").first().click();
    await page.locator("#root > div:nth-of-type(1) > div > div > div:nth-of-type(2) > div > div:nth-of-type(11) > div > button").first().click();
    await page.waitForTimeout(Math.round(Number(lib.random(1, 5)) * 1000));
    await page.waitForURL(new RegExp("/transporte_checkout/checkout"));
    await page.waitForTimeout(Math.round(Number(lib.random(1, 5)) * 1000));
    await page.locator("#root > div:nth-of-type(1) > div > div > div:nth-of-type(4) > div > button").first().click();
    await page.waitForTimeout(Math.round(Number(lib.random(1, 5)) * 1000));
    await page.locator("body > div:nth-of-type(2) > div:nth-of-type(3) > div > h2 > button").first().click();
    await page.locator("text='Sí, cancelar'").first().click();
    await page.waitForTimeout(Math.round(Number(lib.random(1, 5)) * 1000));
    await page.waitForURL(new RegExp("/transporte_checkout/error"));
    await page.waitForTimeout(Math.round(Number(lib.random(1, 5)) * 1000));
    await page.locator("#root > div:nth-of-type(1) > div > div > div:nth-of-type(3) > div > div:nth-of-type(2) > div > div > button").first().click();
    await page.waitForURL(new RegExp("/recargas"));
  });
}
