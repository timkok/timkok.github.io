/* 中国数据地图 探索器：读取版本固定的 records.json，筛选、作图、分享链接、导出 CSV。 */
(function () {
  'use strict';
  var root = document.getElementById('ex');
  if (!root) return;
  root.hidden = false;
  var status = document.getElementById('status');
  var out = document.getElementById('ex-out');
  var pageVersion = root.getAttribute('data-version');
  var DATA = null, META = null, IND_IDX = {}, REG = {};

  function qs() {
    var o = {};
    location.search.replace(/^\?/, '').split('&').forEach(function (kv) {
      if (!kv) return;
      var p = kv.split('=');
      o[decodeURIComponent(p[0])] = decodeURIComponent((p[1] || '').replace(/\+/g, ' '));
    });
    return o;
  }
  function el(tag, attrs, text) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    return e;
  }
  function checked(name) {
    return Array.prototype.slice.call(document.querySelectorAll('input[name="' + name + '"]:checked')).map(function (x) { return x.value; });
  }
  function csvField(v) {
    v = v == null ? '' : String(v);
    return /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  }

  var params = qs();
  var src = root.getAttribute('data-src');
  if (params.v && params.v !== pageVersion) {
    src = src.replace(pageVersion, params.v);
  }
  status.textContent = '正在读取数据版本 ' + (params.v || pageVersion) + ' …';
  fetch(src).then(function (r) {
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }).then(function (j) {
    DATA = j.records.filter(function (r) { return r.cur; });
    META = j.meta;
    META.indicators.forEach(function (i, k) { IND_IDX[i.id] = k; });
    META.regions.forEach(function (r) { REG[r.code] = r.name; });
    setup();
  }).catch(function (e) {
    status.textContent = '数据版本 ' + (params.v || pageVersion) + ' 读取失败（' + e.message + '）。请改用指标页或 CSV 下载。';
  });

  function setup() {
    var fi = document.getElementById('f-ind'), fr = document.getElementById('f-reg');
    var selInd = (params.ind || 'pop').split(',');
    var selReg = (params.reg || '320000,330000,440000').split(',');
    META.indicators.forEach(function (i) {
      var lab = el('label'); var cb = el('input', { type: 'checkbox', name: 'ind', value: i.id });
      if (selInd.indexOf(i.id) >= 0) cb.checked = true;
      lab.appendChild(cb); lab.appendChild(document.createTextNode(' ' + i.name + '（' + i.unit + '）'));
      fi.appendChild(lab);
    });
    META.regions.forEach(function (r) {
      var lab = el('label'); var cb = el('input', { type: 'checkbox', name: 'reg', value: r.code });
      if (selReg.indexOf(r.code) >= 0) cb.checked = true;
      lab.appendChild(cb); lab.appendChild(document.createTextNode(' ' + r.name));
      fr.appendChild(lab);
    });
    var y0 = document.getElementById('y0'), y1 = document.getElementById('y1');
    for (var y = 2015; y <= 2025; y++) { y0.appendChild(el('option', { value: y }, y)); y1.appendChild(el('option', { value: y }, y)); }
    y0.value = params.y0 || '2015'; y1.value = params.y1 || '2025';
    if (params.view === 'table') document.querySelector('input[name="view"][value="table"]').checked = true;
    root.addEventListener('change', render);
    document.getElementById('q').addEventListener('input', search);
    document.getElementById('share').addEventListener('click', function () {
      var u = document.getElementById('share-url'); u.value = shareUrl(); u.select();
    });
    document.getElementById('export').addEventListener('click', exportCsv);
    render();
  }

  function search() {
    var q = document.getElementById('q').value.trim();
    var n = 0;
    Array.prototype.forEach.call(document.querySelectorAll('#f-ind label, #f-reg label'), function (lab) {
      var hit = !q || lab.textContent.indexOf(q) >= 0;
      lab.style.display = hit ? '' : 'none';
      if (hit && q) n++;
    });
    document.getElementById('q-hint').textContent = q ? ('匹配 ' + n + ' 项（勾选后生效）') : '';
  }

  function state() {
    var y0 = +document.getElementById('y0').value, y1 = +document.getElementById('y1').value;
    if (y0 > y1) { var t = y0; y0 = y1; y1 = t; }
    return { ind: checked('ind'), reg: checked('reg'), y0: y0, y1: y1, view: checked('view')[0] || 'chart' };
  }
  function shareUrl() {
    var s = state();
    var q = 'v=' + encodeURIComponent(META.version) + '&ind=' + s.ind.join(',') + '&reg=' + s.reg.slice().sort().join(',') +
      '&y0=' + s.y0 + '&y1=' + s.y1 + '&view=' + s.view;
    return location.origin + location.pathname + '?' + q;
  }
  function filtered() {
    var s = state();
    return DATA.filter(function (r) {
      return s.ind.indexOf(r.i) >= 0 && s.reg.indexOf(r.c) >= 0 && r.y >= s.y0 && r.y <= s.y1;
    }).sort(function (a, b) {
      return (IND_IDX[a.i] - IND_IDX[b.i]) || (a.c < b.c ? -1 : a.c > b.c ? 1 : 0) || (a.y - b.y);
    });
  }

  function render() {
    var s = state();
    history.replaceState(null, '', shareUrl());
    var rows = filtered();
    status.textContent = '数据版本 ' + META.version + ' · 选中 ' + s.ind.length + ' 个指标、' + s.reg.length + ' 个地区、' + s.y0 + '—' + s.y1 + ' 年 · 有值 ' + rows.length + ' 条（缺失值不显示为 0）';
    out.innerHTML = '';
    s.ind.forEach(function (iid) {
      var ind = META.indicators[IND_IDX[iid]];
      var rs = rows.filter(function (r) { return r.i === iid; });
      out.appendChild(el('h2', null, ind.name + '（' + ind.unit + '）'));
      if (!rs.length) { out.appendChild(el('p', { 'class': 'note' }, '所选范围内本版没有官方值。')); return; }
      if (s.view === 'table') out.appendChild(table(rs, s)); else out.appendChild(chart(rs, s, ind));
    });
  }

  function table(rs, s) {
    var wrap = el('div', { 'class': 'scroll' });
    var t = el('table', { 'class': 'data' });
    var head = el('tr'); head.appendChild(el('th', null, '地区'));
    for (var y = s.y0; y <= s.y1; y++) head.appendChild(el('th', null, y));
    var th = el('thead'); th.appendChild(head); t.appendChild(th);
    var tb = el('tbody');
    s.reg.slice().sort().forEach(function (c) {
      var tr = el('tr'); tr.appendChild(el('th', null, REG[c]));
      for (var y = s.y0; y <= s.y1; y++) {
        var r = rs.filter(function (x) { return x.c === c && x.y === y; })[0];
        var td = el('td', { 'class': r ? 'num' : 'empty' });
        if (r) { var a = el('a', { 'class': 'v', href: 'r/' + META.version + '/' + r.id + '.html', title: r.e + ' · ' + r.l }, r.d); td.appendChild(a); }
        else td.textContent = '—';
        tr.appendChild(td);
      }
      tb.appendChild(tr);
    });
    t.appendChild(tb); wrap.appendChild(t); return wrap;
  }

  function chart(rs, s, ind) {
    var NS = 'http://www.w3.org/2000/svg', W = 720, H = 300, L = 70, R = 110, T = 16, B = 34;
    var vals = rs.map(function (r) { return +r.v; });
    var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals);
    if (lo === hi) { lo -= 1; hi += 1; }
    var pad = (hi - lo) * 0.08; lo -= pad; hi += pad;
    var years = []; for (var y = s.y0; y <= s.y1; y++) years.push(y);
    function X(y) { return L + (years.indexOf(y)) * (W - L - R) / Math.max(1, years.length - 1); }
    function Y(v) { return T + (hi - v) * (H - T - B) / (hi - lo); }
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.setAttribute('class', 'chart');
    function add(tag, at, txt) { var e = document.createElementNS(NS, tag); for (var k in at) e.setAttribute(k, at[k]); if (txt != null) e.textContent = txt; svg.appendChild(e); return e; }
    for (var k = 0; k < 5; k++) { var v = lo + (hi - lo) * k / 4; add('line', { x1: L, x2: W - R, y1: Y(v), y2: Y(v), 'class': 'grid' }); add('text', { x: L - 6, y: Y(v) + 4, 'text-anchor': 'end', 'class': 'ax' }, v.toLocaleString('zh-CN', { maximumFractionDigits: 1 })); }
    years.forEach(function (y) { add('text', { x: X(y), y: H - 12, 'text-anchor': 'middle', 'class': 'ax' }, y); });
    add('text', { x: 4, y: 12, 'class': 'ax' }, '单位：' + ind.unit);
    var colors = ['#2a6fdb', '#d9480f', '#2b8a3e', '#7048e8', '#e8590c', '#0c8599', '#c2255c', '#5f3dc4'];
    s.reg.slice().sort().forEach(function (c, i) {
      var pts = rs.filter(function (r) { return r.c === c; });
      if (!pts.length) return;
      var col = colors[i % colors.length];
      if (pts.length > 1) add('polyline', { fill: 'none', stroke: col, 'stroke-width': 2.2, points: pts.map(function (r) { return X(r.y) + ',' + Y(+r.v); }).join(' ') });
      pts.forEach(function (r) { var ci = add('circle', { cx: X(r.y), cy: Y(+r.v), r: 3.5, fill: col }); var t = document.createElementNS(NS, 'title'); t.textContent = REG[c] + ' ' + r.y + '：' + r.d + ' ' + r.u; ci.appendChild(t); });
      var last = pts[pts.length - 1];
      add('text', { x: X(last.y) + 6, y: Y(+last.v) + 4, fill: col, 'class': 'lb' }, REG[c]);
    });
    return svg;
  }

  function exportCsv() {
    var lines = [META.csv_header.map(csvField).join(',')];
    filtered().forEach(function (r) {
      var src = META.sources[r.s];
      var ind = META.indicators[IND_IDX[r.i]];
      lines.push([r.id, REG[r.c], r.c, r.y, ind.name, r.v, r.u, r.e,
        src.org + '《' + src.title + '》 ' + src.url, r.l, r.st,
        META.base + 'r/' + META.version + '/' + r.id + '.html', r.n].map(csvField).join(','));
    });
    var blob = new Blob(['﻿' + lines.join('\r\n') + '\r\n'], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'china-data-map_' + META.version + '_filtered.csv';
    document.body.appendChild(a); a.click(); a.remove();
  }
})();
