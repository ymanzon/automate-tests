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
  {"val1":"1000","val2":"0000","val3":"0000","val4":"0253","email":"pruebauser18@yopmail.com"},
  {"val1":"1000","val2":"0000","val3":"0000","val4":"0254","email":"pruebaemail@yopmail.com"},
  {"val1":"1000","val2":"0000","val3":"0000","val4":"0255","email":"pruebaemail2@yopmail.com"},
  {"val1":"1000","val2":"0000","val3":"0102","val4":"4404","email":"3151521fa7@emailinbo.live"},
  {"val1":"1000","val2":"0000","val3":"0000","val4":"0090","email":"bae8b9102e@webxio.pro"},
  {"val1":"1000","val2":"0000","val3":"0000","val4":"0129","email":"5d3c51a3cb@webxio.pro"},
  {"val1":"1000","val2":"0000","val3":"0000","val4":"0130","email":"d5ddf77de7@webxio.pro"},
  {"val1":"1000","val2":"0000","val3":"0000","val4":"0208","email":"memomatos123@gmail.com"},
  {"val1":"1000","val2":"0000","val3":"0000","val4":"0224","email":"pruebauser12@yopmail.com"},
  {"val1":"1000","val2":"0000","val3":"0000","val4":"0225","email":"pruebauser13@yopmail.com"},
  {"val1":"1000","val2":"0000","val3":"0000","val4":"0228","email":"pruebauser15@yopmail.com"},
  {"val1":"1000","val2":"0000","val3":"0000","val4":"0249","email":"pruebauser16@yopmail.com"},
  {"val1":"1000","val2":"0000","val3":"0000","val4":"0252","email":"pruebauser17@yopmail.com"},
  {"val1":"1000","val2":"0000","val3":"0010","val4":"0363","email":"d14311cb-0fc4-45b4-a7fa-4a01702bb30f@simplelogin.com"},
  {"val1":"1000","val2":"0000","val3":"0010","val4":"0366","email":"memomatos1234@gmail.com"},
  {"val1":"1000","val2":"0000","val3":"0090","val4":"1222","email":"d14311cb-0fc4-45b4-a7fa-4a01702bb30@simplelogin.com"},
  {"val1":"1000","val2":"0000","val3":"0090","val4":"1223","email":"d14311cb-0fc4-45b4-a7fa-4a01702bb0@simplelogin.com"},
  {"val1":"1000","val2":"0000","val3":"0090","val4":"1224","email":"disband_skilled706@simplelogin.com"},
  {"val1":"1000","val2":"0000","val3":"0090","val4":"1225","email":"glove_superglue944@simplelogin.com"},
  {"val1":"1000","val2":"0000","val3":"0090","val4":"1226","email":"glove_superglue944.9@simplelogin.com"},
  {"val1":"1000","val2":"0000","val3":"0093","val4":"2293","email":"diagram_jelly653@simplelogin.com"},
  {"val1":"1000","val2":"0000","val3":"0093","val4":"2315","email":"2898533360@emailax.pro"},
  {"val1":"1000","val2":"0000","val3":"0000","val4":"0126","email":"a5695efafb@webxio.pro"},
  {"val1":"1000","val2":"0000","val3":"0070","val4":"1095","email":"c8a12948de@emailax.pro"},
  {"val1":"1000","val2":"0000","val3":"0094","val4":"4344","email":"luis.ronquillo4@mrptechnology.mx"},
  {"val1":"1000","val2":"0000","val3":"0102","val4":"4405","email":"0ff783b73c@emailinbo.live"},
  {"val1":"1000","val2":"0000","val3":"0102","val4":"4407","email":"test-t6wq1j5pk@srv1.mail-tester.com"},
  {"val1":"1000","val2":"0000","val3":"0102","val4":"4408","email":"ritec67771@robustq.com"},
  {"val1":"1000","val2":"0000","val3":"0102","val4":"4409","email":"wofid38463@robustq.com"},
  {"val1":"1000","val2":"0000","val3":"0104","val4":"1996","email":"taxob46988@digeros1.com"},
  {"val1":"1000","val2":"0000","val3":"0000","val4":"0127","email":"b18f1e9680@webxio.pro"},
  {"val1":"1000","val2":"0000","val3":"0000","val4":"0131","email":"santiago.huchin@mrptechnology.mx"},
  {"val1":"1000","val2":"0000","val3":"0000","val4":"0155","email":"bamcyuc00@gmail.com"},
  {"val1":"1000","val2":"0000","val3":"0000","val4":"0156","email":"anandr0522@gmail.com"},
  {"val1":"1000","val2":"0000","val3":"0000","val4":"0167","email":"mnltorres@gmail.com"},
  {"val1":"1000","val2":"0000","val3":"0000","val4":"0168","email":"644066e414@webxio.pro"},
  {"val1":"1000","val2":"0000","val3":"0000","val4":"0336","email":"ing.felipe.dzul@gmail.com"},
  {"val1":"1000","val2":"0000","val3":"0000","val4":"0214","email":"pruebauser2@yopmail.com"},
  {"val1":"1000","val2":"0000","val3":"0000","val4":"0215","email":"pruebauser3@yopmail.com"},
  {"val1":"1000","val2":"0000","val3":"0000","val4":"0216","email":"pruebauser4@yopmail.com"},
  {"val1":"1000","val2":"0000","val3":"0000","val4":"0217","email":"pruebauser5@yopmail.com"},
  {"val1":"1000","val2":"0000","val3":"0000","val4":"0218","email":"pruebauser6@yopmail.com"},
  {"val1":"1000","val2":"0000","val3":"0000","val4":"0219","email":"pruebauser7@yopmail.com"},
  {"val1":"1000","val2":"0000","val3":"0000","val4":"0220","email":"pruebauser8@yopmail.com"},
  {"val1":"1000","val2":"0000","val3":"0000","val4":"0221","email":"pruebauser9@yopmail.com"},
  {"val1":"1000","val2":"0000","val3":"0000","val4":"0222","email":"pruebauser10@yopmail.com"},
  {"val1":"1000","val2":"0000","val3":"0000","val4":"0223","email":"pruebauser11@yopmail.com"},
  {"val1":"1000","val2":"0000","val3":"0000","val4":"0337","email":"eduardo.argaez.mrp@gmail.com"},
  {"val1":"1000","val2":"0000","val3":"0093","val4":"2321","email":"william.cauich10@gmail.com"},
  {"val1":"1000","val2":"0000","val3":"0093","val4":"3341","email":"lugomartinm@gmail.com"},
  {"val1":"1000","val2":"0000","val3":"0094","val4":"4390","email":"chapas.isomeros.0p@icloud.com"},
  {"val1":"1000","val2":"0000","val3":"0102","val4":"4403","email":"ce2f65343c@emailinbo.live"},
  {"val1":"1000","val2":"0000","val3":"0104","val4":"1990","email":"perenganito.mrp38805@gmail.com"},
  {"val1":"1000","val2":"0000","val3":"0104","val4":"1995","email":"paving_verbally285@simplelogin.com"},
  {"val1":"1000","val2":"0000","val3":"0104","val4":"1997","email":"tester.app.lider@gmail.com"},
  {"val1":"1000","val2":"0000","val3":"0000","val4":"0117","email":"chebeomar@gmail.com"},
  {"val1":"1000","val2":"0000","val3":"0000","val4":"0279","email":"nxz6zrmhrp@privaterelay.appleid.com"},
  {"val1":"1000","val2":"0000","val3":"0094","val4":"4345","email":"59c6fe282e@emailinbo.live"},
  {"val1":"1000","val2":"0000","val3":"0094","val4":"4346","email":"davidrealpozodev@gmail.com"},
  {"val1":"1000","val2":"0000","val3":"0094","val4":"4347","email":"b2a64ee156@emailinbo.live"},
  {"val1":"1000","val2":"0000","val3":"0094","val4":"4348","email":"siglo.hombruna-0m@icloud.com"},
  {"val1":"1000","val2":"0000","val3":"0102","val4":"4400","email":"6304786cd0@emailinbo.live"},
  {"val1":"1000","val2":"0000","val3":"0102","val4":"4401","email":"bf2613516e@emailinbo.live"},
  {"val1":"1000","val2":"0000","val3":"0102","val4":"4402","email":"04ed6e890b@emailinbo.live"},
  {"val1":"1000","val2":"0000","val3":"0104","val4":"1988","email":"xefohog433@hiringview.com"},
];

for (const [i, rowVars] of rows.entries()) {
  test("GENERAR ORDEN TARJETA VIRTUAL" + ` · fila ${i + 1}`, async ({ page }) => {
    const vars: Record<string, any> = { ...rowVars, row: i + 1, rows: rows.length, seed: 0 };
    await page.goto("https://checkout-qroo-dev.transporte.mrptechnology.mx");
    await page.locator("#root > div:nth-of-type(1) > div > div > div > div > div > div > div:nth-of-type(2) > div > button").first().click();
    await page.waitForURL(new RegExp("/recargas"));
    await page.waitForTimeout(Math.round(Number(lib.random(1, 5)) * 1000));
    await page.locator("#root > div:nth-of-type(1) > div > div > div:nth-of-type(2) > div > div:nth-of-type(3) > div:nth-of-type(1) > div > div > input").first().fill(`${lib.str(vars.val1)}`);
    await page.locator("#root > div:nth-of-type(1) > div > div > div:nth-of-type(2) > div > div:nth-of-type(3) > div:nth-of-type(2) > div > div > input").first().fill(`${lib.str(vars.val2)}`);
    await page.locator("#root > div:nth-of-type(1) > div > div > div:nth-of-type(2) > div > div:nth-of-type(3) > div:nth-of-type(3) > div > div > input").first().fill(`${lib.str(vars.val3)}`);
    await page.locator("#root > div:nth-of-type(1) > div > div > div:nth-of-type(2) > div > div:nth-of-type(3) > div:nth-of-type(4) > div > div > input").first().fill(`${lib.str(vars.val4)}`);
    await page.locator("#root > div:nth-of-type(1) > div > div > div:nth-of-type(2) > div > div:nth-of-type(3) > div:nth-of-type(4) > div > div > input").first().press("Tab");
    await page.waitForTimeout(Math.round(Number(lib.random(1, 5)) * 1000));
    await page.locator("input[placeholder=\"Correo electrónico\"]").first().fill(`${lib.str(vars.email)}`);
    await page.locator("input[placeholder=\"Correo electrónico\"]").first().press("Tab");
    await page.waitForTimeout(Math.round(Number(lib.random(1, 5)) * 1000));
    await page.locator("#root > div:nth-of-type(1) > div > div > div:nth-of-type(2) > div > div:nth-of-type(4) > div:nth-of-type(2) > button").first().click();
    await page.waitForTimeout(Math.round(Number(lib.random(1, 5)) * 1000));
    await page.locator("#root > div:nth-of-type(1) > div > div > div:nth-of-type(2) > div > div:nth-of-type(7) > div > div:nth-of-type(3) > div > div > div > p").first().click();
    await page.locator("#root > div:nth-of-type(1) > div > div > div:nth-of-type(2) > div > div:nth-of-type(9) > div:nth-of-type(1) > div > div > img").first().click();
    await page.waitForTimeout(Math.round(Number(lib.random(1, 5)) * 1000));
    await page.locator("#root > div:nth-of-type(1) > div > div > div:nth-of-type(2) > div > div:nth-of-type(11) > div > button").first().click();
    await page.waitForTimeout(Math.round(Number(lib.random(1, 6)) * 1000));
    await page.waitForURL(new RegExp("/transporte_checkout/checkout"));
    await page.waitForTimeout(Math.round(Number(lib.random(1, 5)) * 1000));
    await page.locator("#root > div:nth-of-type(1) > div > div > div:nth-of-type(4) > div > button").first().click();
    await page.locator("body > div:nth-of-type(2) > div:nth-of-type(3) > div > h2 > button").first().click();
    await page.waitForTimeout(Math.round(Number(lib.random(1, 5)) * 1000));
    await page.locator("text='Sí, cancelar'").first().click();
    await page.waitForTimeout(Math.round(Number(lib.random(2, 6)) * 1000));
    await page.waitForURL(new RegExp("/transporte_checkout/error"));
    await page.locator("#root > div:nth-of-type(1) > div > div > div:nth-of-type(3) > div > div:nth-of-type(2) > div > div > button").first().click();
    await page.waitForTimeout(Math.round(Number(lib.random(1, 6)) * 1000));
    await page.waitForURL(new RegExp("/recargas"));
  });
}
