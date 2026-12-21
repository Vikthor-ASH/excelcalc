// ROUND, ROUNDUP, ROUNDDOWN ca in Excel. HyperFormula rotunjeste direct valoarea binara, asa ca 963.5*0.21
// (202.33499999999998 in memorie) iese 202.33; Excel lucreaza cu 15 cifre semnificative si da 202.34.
(() => {
  if (typeof HyperFormula === 'undefined' || !HyperFormula.FunctionPlugin) return;
  const { FunctionPlugin, FunctionArgumentType: T } = HyperFormula;
  const c15 = x => Number(Number(x).toPrecision(15));
  const fa = (x, p, mod) => {
    const f = Math.pow(10, Math.trunc(p)), y = c15(Math.abs(c15(x)) * f);
    const r = mod === 'sus' ? Math.ceil(y) : mod === 'jos' ? Math.floor(y) : Math.round(y);
    return Math.sign(x) * c15(r / f) || 0;
  };
  class RotunjireExcel extends FunctionPlugin {
    round(ast, st) { return this.runFunction(ast.args, st, this.metadata('ROUND'), (x, p) => fa(x, p)); }
    roundup(ast, st) { return this.runFunction(ast.args, st, this.metadata('ROUNDUP'), (x, p) => fa(x, p, 'sus')); }
    rounddown(ast, st) { return this.runFunction(ast.args, st, this.metadata('ROUNDDOWN'), (x, p) => fa(x, p, 'jos')); }
  }
  const P = [{ argumentType: T.NUMBER }, { argumentType: T.NUMBER, defaultValue: 0 }];
  RotunjireExcel.implementedFunctions = { ROUND: { method: 'round', parameters: P }, ROUNDUP: { method: 'roundup', parameters: P }, ROUNDDOWN: { method: 'rounddown', parameters: P } };
  try {
    for (const n of ['ROUND', 'ROUNDUP', 'ROUNDDOWN']) HyperFormula.unregisterFunction(n);
    HyperFormula.registerFunctionPlugin(RotunjireExcel, { enGB: { ROUND: 'ROUND', ROUNDUP: 'ROUNDUP', ROUNDDOWN: 'ROUNDDOWN' } });
  } catch (e) { console.warn('ExcelCalc: rotunjirea Excel nu s-a putut activa', e); }
})();
