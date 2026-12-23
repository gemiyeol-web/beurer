
(function () {
  'use strict';
  const RULES = [
    [/전체\b/, '#f97316'],
    [/전기요\s*싱글/, '#ef4444'],
    [/전기요\s*더블/, '#3b82f6'],
    [/전기담요/, '#f43f5e'],
    [/히팅패드|찜질/, '#f59e0b'],
    [/전동칫솔|구강/, '#0ea5e9'],
    [/메디컬|혈압|체온|체중|의료|건강/, '#10b981'],
    [/풋워머|발난로/, '#8b5cf6'],
    [/가습기|공기/, '#22c55e'],
    [/마사지|안마|릴랙스/, '#ec4899'],
    [/뷰티|스킨|제모|케어/, '#a855f7']
  ];
  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  window.getSigCatDotColor = function (label) {
    const clean = String(label || '').replace(/^[●•⬤◆▪\s]+/, '').replace(/\s*\(\d+\)\s*$/, '').trim();
    for (let i = 0; i < RULES.length; i++) {
      if (RULES[i][0].test(clean)) return RULES[i][1];
    }
    return '#64748b';
  };
  window.renderSigCatBadge = function (cat, variant) {
    const clean = String(cat || '').trim();
    if (!clean) return '';
    const color = window.getSigCatDotColor(clean);
    const cls = variant === 'chip' ? 'v3-cat-badge v3-cat-chip' : 'v3-cat-badge';
    return '<span class="' + cls + '"><span class="v3-cat-dot" style="background-color:' + color + '"></span><span>' + escHtml(clean) + '</span></span>';
  };
})();
