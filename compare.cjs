'use strict';
const data = require('./scores.json');
function compare() {
  const rows = data.rows.map(([name, unit, a, b]) =>
    [name, unit, a, b, a == null || b == null ? null : Math.round(10*b - 10*a)/10]);
  return {...data, rows, columns: ['benchmark','delta_unit','baseline','preview','preview_minus_baseline']};
}
module.exports = compare;
if (require.main === module) console.log(JSON.stringify(compare(), null, 2));
