/* VisualCS simulation — time series appearing, moving average, decomposition, forecast, differencing */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('time-series', function (kit) {
    const P = VCS.plot, f2 = x => VCS.fmt(x, 2);
    const C = P.canvas(kit.stage, 1060, 560, 'Monthly sales with trend, seasonal, residual and differenced panels');
    let seed = 21, y = [], d, fc;
    const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    function build() {
      y = VCS.ts.series(seed); d = VCS.ts.decompose(y, 12); fc = d.forecast(12);
      return [
        { s: 0, t: 'Observations arrive: year 1', x: 'Monthly sales are recorded in time order. With one year you cannot tell trend from season.', n: 12 },
        { s: 0, t: 'Years 1–2', x: 'A summer peak appears twice — the first hint of seasonality.', n: 24 },
        { s: 0, t: 'All four years', x: 'The whole series rises over time (trend) while repeating the same yearly shape (seasonality), plus jitter (noise).', n: 48 },
        { s: 1, t: 'Trend: 2×12 centred moving average', x: `Averaging over exactly one year cancels the seasonal pattern. The orange line is the trend; 6 months are lost at each end. Fitted slope ≈ <b>${f2(d.slope)}</b> units/month.`, n: 48, trend: true },
        { s: 2, t: 'Seasonal indices', x: `Average (yₜ − Tₜ) for each calendar month, centred to sum to 0. Peak: ${MON[d.S.indexOf(Math.max(...d.S))]} (+${f2(Math.max(...d.S))}); trough: ${MON[d.S.indexOf(Math.min(...d.S))]} (${f2(Math.min(...d.S))}).`, n: 48, trend: true, seas: true },
        { s: 3, t: 'Residual = y − T − S', x: 'What remains should look like random scatter around 0. No wave left → the decomposition captured the structure.', n: 48, trend: true, seas: true, res: true },
        { s: 4, t: 'Forecast next 12 months', x: `Extend the trend line and add each month’s seasonal index: ŷ = ${f2(d.icpt)} + ${f2(d.slope)}·t + Sₘ. The band widens to remind you uncertainty grows with the horizon.`, n: 48, trend: true, seas: true, res: true, fc: true },
        { s: 5, t: 'Stationarity: seasonal + first differencing', x: 'The raw series has a rising mean (non-stationary). Seasonal differencing (yₜ − yₜ₋₁₂) removes the yearly pattern; the result fluctuates around a constant ≈ 12 × slope. A further first difference would centre it on 0. ARIMA models work on such stationary series (the “d” in ARIMA).', n: 48, trend: true, seas: true, res: true, fc: true, diff: true }
      ];
    }
    function draw(i, f) {
      const th = P.theme(), ctx = C.ctx; C.clear();
      const N = 60, ymin = Math.min(...y, ...fc) - 8, ymax = Math.max(...y, ...fc) + 8;
      const ax = P.axes(ctx, { x: 56, y: 12, w: 980, h: 230 }, [0, N - 1], [ymin, ymax], { xticks: 10, yticks: 4, ylabel: 'sales', fmt: v => Math.round(v) + '' });
      // year separators
      for (let k = 12; k < N; k += 12) P.line(ctx, [[ax.X(k - 0.5), ax.box.y], [ax.X(k - 0.5), ax.box.y + ax.box.h]], th.grid, 1, [3, 3]);
      P.line(ctx, y.slice(0, f.n).map((v, t) => [ax.X(t), ax.Y(v)]), th.ts, 1.8);
      y.slice(0, f.n).forEach((v, t) => P.point(ctx, ax.X(t), ax.Y(v), 'circle', th.ts, t === f.n - 1 ? 5 : 3));
      if (f.trend) P.line(ctx, d.T.map((v, t) => (v == null ? null : [ax.X(t), ax.Y(v)])).filter(Boolean), '#ea580c', 3);
      if (f.fc) {
        const pts = fc.map((v, k) => [ax.X(48 + k), ax.Y(v)]);
        ctx.save(); ctx.fillStyle = 'rgba(124,58,237,.12)'; ctx.beginPath();
        fc.forEach((v, k) => { const w = 4 + k * 1.1; ctx.lineTo(ax.X(48 + k), ax.Y(v + w)); });
        for (let k = fc.length - 1; k >= 0; k--) { const w = 4 + k * 1.1; ctx.lineTo(ax.X(48 + k), ax.Y(fc[k] - w)); }
        ctx.closePath(); ctx.fill(); ctx.restore();
        P.line(ctx, pts, '#7c3aed', 3, [6, 4]);
        P.line(ctx, [[ax.X(d.T.findIndex(v => v != null)), ax.Y(d.icpt + d.slope * d.T.findIndex(v => v != null))], [ax.X(59), ax.Y(d.icpt + d.slope * 59)]], 'rgba(234,88,12,.5)', 1.5, [3, 3]);
        P.label(ctx, 'forecast', ax.X(52), ax.Y(fc[4]) - 14, { color: '#7c3aed', weight: 800, size: 12, bg: th.surface });
      }
      P.label(ctx, `● observed${f.trend ? '   — trend (2×12 MA)' : ''}${f.fc ? '   - - forecast' : ''}`, ax.box.x + 8, ax.box.y + 16, { size: 11, bg: th.surface });
      // panels
      const panel = (top, title, arr, col, fromZero) => {
        const vals = arr.filter(v => v != null); const m = Math.max(...vals.map(Math.abs), 1);
        const pa = P.axes(ctx, { x: 56, y: top, w: 980, h: 70 }, [0, N - 1], [fromZero ? 0 : -m * 1.1, m * 1.1], { xticks: 10, yticks: 2, fmt: v => Math.round(v) + '' });
        P.line(ctx, [[pa.box.x, pa.Y(0)], [pa.box.x + pa.box.w, pa.Y(0)]], th.axis, 1);
        P.line(ctx, arr.map((v, t) => (v == null ? null : [pa.X(t), pa.Y(v)])).filter(Boolean), col, 2);
        P.label(ctx, title, pa.box.x + 6, pa.box.y + 14, { size: 11, weight: 800, color: col, bg: th.surface });
      };
      if (f.seas) panel(270, 'Seasonal component Sₜ', y.map((_, t) => d.S[t % 12]).concat(f.fc ? fc.map((_, k) => d.S[(48 + k) % 12]) : []), '#16a34a');
      if (f.res) panel(366, 'Residual Rₜ', d.R, '#dc2626');
      if (f.diff) panel(462, 'Seasonally differenced yₜ − yₜ₋₁₂ (≈ stationary)', y.map((v, t) => (t >= 12 ? v - y[t - 12] : null)), '#d97706');
      if (!f.seas) P.label(ctx, 'Step forward to decompose the series into components ↓', 530, 380, { align: 'center', color: th.faint, size: 14 });
    }
    kit.button('🎲 New random data', () => { seed++; kit.setFrames(build(), true); }, 'btn-primary');
    const frames = build();
    return { frames, render: draw };
  });
})();
