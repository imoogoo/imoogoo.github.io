(() => {
  'use strict';

  const byId = id => document.getElementById(id);
  const form = byId('inputs');
  const { width, height, how, rope, other, pieces, extra, units } = form.elements;
  const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });
  let previousUnit = units.value;
  let previousMode = how.value;
  let diameterMm = 0;
  let wrapMm = 0;

  const factor = unit => unit === 'in' ? 25.4 : 10;
  const divider = method => method === 'around' ? Math.PI : 1;
  const fmt = value => String(+value.toFixed(6));
  const length = (mm, unit) => {
    const n = mm / (unit === 'ft' ? 304.8 : 1000);
    return (n > 0 && n < 0.05 ? '<0.1' : number.format(n)) + ' ' + unit;
  };

  function measure() {
    const selected = units.value;
    const circumference = how.value === 'around';
    const custom = rope.value === 'other';
    const current = factor(selected);
    if (selected !== previousUnit || previousMode !== how.value) {
      if (Number.isFinite(diameterMm) && diameterMm > 0) {
        width.value = fmt(diameterMm * divider(how.value) / current);
      }
      if (Number.isFinite(wrapMm) && wrapMm > 0) {
        height.value = fmt(wrapMm / current);
      }
    }
    previousUnit = selected;
    previousMode = how.value;
    byId('unit-height').textContent = byId('unit-width').textContent = selected;
    byId('width-label').textContent = circumference ? 'Around the post' : 'Bare diameter';
    byId('width-tip').textContent = circumference
      ? 'Run a soft tape once around the bare post at a level angle.'
      : 'Measure straight across the center with the old rope removed.';
    byId('symbol').textContent = circumference ? 'C' : 'D';
    byId('cross').setAttribute('opacity', circumference ? '0' : '1');
    byId('around').setAttribute('opacity', circumference ? '1' : '0');
    other.disabled = !custom;
    other.required = custom;
    byId('other-wrap').hidden = !custom;
  }

  function update(event) {
    // Keep the measurements in mm, independent of display rounding on unit changes.
    if (!event || event.target === width) {
      diameterMm = width.valueAsNumber * factor(units.value) / divider(how.value);
    }
    if (!event || event.target === height) {
      wrapMm = height.valueAsNumber * factor(units.value);
    }
    measure();

    const invalid = [];
    for (const field of [width, height, other, pieces]) {
      const ok = field.disabled || (field.validity.valid && Number.isFinite(field.valueAsNumber));
      if (!ok) invalid.push(field);
      field.setAttribute('aria-invalid', String(!ok));
    }
    const thickness = other.disabled ? Number(rope.value) : other.valueAsNumber;
    const count = pieces.valueAsNumber;
    const ratio = wrapMm / thickness;
    // Ignore only the floating-point noise at exact whole-turn boundaries.
    const turns = Math.max(1, Math.ceil(ratio - 8 * Number.EPSILON * ratio));
    const single = Math.PI * (diameterMm + thickness) * turns;
    const allowance = count * single * Number(extra.value) / 100;
    const total = count * single + allowance;
    const message = invalid.length
      ? invalid[0] === pieces ? 'Enter a whole number of posts from 1 to 100.'
        : invalid[0] === other ? 'Enter a rope thickness from 0.1 to 100 mm.'
        : 'Enter positive numbers for both post measurements.'
      : !Number.isSafeInteger(turns) || !Number.isFinite(total) || total > 1e12 || total <= 0
        ? 'Check your measurements and units. This size is outside the calculator’s range.' : '';

    byId('error').textContent = message;
    byId('error').hidden = !message;
    for (const key of ['numbers', 'breakdown', 'print']) byId(key).hidden = !!message;
    if (message) return false;
    const [first, second] = units.value === 'in' ? ['ft', 'm'] : ['m', 'ft'];
    byId('main-value').textContent = length(total, first);
    byId('alt-value').textContent = length(total, second);
    byId('turns').textContent = number.format(turns);
    byId('base').textContent = length(single, first);
    byId('added').textContent = length(allowance, first);
    byId('post-count').textContent = count + (count === 1 ? ' post' : ' posts') + ' · ' +
      (extra.value === '0' ? 'no extra' : extra.value + '% extra');
    return true;
  }

  form.addEventListener('input', update);
  form.addEventListener('change', update);
  form.querySelector('button[type="reset"]').addEventListener('click', event => {
    event.preventDefault();
    form.reset();
    previousUnit = units.value;
    previousMode = how.value;
    update();
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (update()) byId('estimate').focus();
    else (form.querySelector('[aria-invalid="true"]') || width).focus();
  });
  byId('print').addEventListener('click', () => window.print());
  update();
  byId('calculator').hidden = false;
})();
