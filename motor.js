/* Motor de valor presente neto.
   Reproduce, en el navegador, la funcion vpn_escenario() del R Markdown:
   mover un control en pantalla equivale a volver a correr el modelo. */
(function (g) {
  const P = () => g.D.params;

  function vpn(o) {
    const p = P();
    const tasa = o.tsd, tm = Math.pow(1 + tasa, 1 / 12) - 1;
    const filas = g.D.proy[String(o.hz)] || [];
    let pros = 0;
    for (const [t, dias, comBC, comChu] of filas) {
      const i = t - p.T_ULT;
      let f = 0;
      if (o.conIT) {
        const caudal = comChu / 1000 / dias;
        const we = Math.min(o.w, Math.min(1, p.CAP_TGI / Math.max(caudal, 1e-9)));
        f += comChu * we * p.TAR_TGI * o.tau * o.km / p.KM_TGI;
        f += comChu * (1 - we) * p.TAR_PRO * o.tau * o.km / p.KM_PRO;
      }
      if (o.conIP) f += o.nivelIP / 24 * comBC / p.Q_REF;
      pros += f / Math.pow(1 + tm, i);
    }
    let retro = 0;
    if (o.conIT) {
      for (const [a, m, man20] of g.D.hist) {
        if (a > 2016 || (a === 2016 && m >= 2)) {
          retro += man20 * (o.km / 20) * (o.tau / 0.02) *
                   Math.pow(1 + tm, (2026 - a) * 12 + (11 - m));
        }
      }
    }
    return { pros: pros, retro: retro, total: pros + retro };
  }

  /* Kilometraje en que el impuesto iguala, en valor presente, al incentivo. */
  function equilibrio(o) {
    const porKm = vpn(Object.assign({}, o, { conIT: true, conIP: false, km: 1 })).total;
    const inc = vpn(Object.assign({}, o, { conIT: false, conIP: true })).total;
    return porKm > 0 ? inc / porKm : Infinity;
  }

  g.MOTOR = { vpn: vpn, equilibrio: equilibrio };
})(window);
