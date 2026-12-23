/* =========================================================
   AEGIS DEFENSE — Bảng tổng quan gói đầu tư
   Chèn bảng so sánh nhanh vào trang Đầu tư (#/dau-tu).
   Số liệu khớp với danh mục gói của ứng dụng.
   ========================================================= */
(function () {
  'use strict';

  var PLANS = [
    { name: 'Gói Khởi Đầu',        tag: 'Dễ bắt đầu', amount: 100000,   perDay: 17,   days: 15, dayProfit: 17000,     total: 255000 },
    { name: 'Gói Tăng Tốc',        tag: 'Phổ biến',   amount: 500000,   perDay: 17.5, days: 20, dayProfit: 87500,     total: 1750000 },
    { name: 'Gói Chuyên Nghiệp',   tag: 'Chuyên nghiệp', amount: 1000000, perDay: 18, days: 25, dayProfit: 180000,   total: 4500000 },
    { name: 'Gói Chiến Lược',      tag: 'Cao cấp',    amount: 5000000,  perDay: 18.5, days: 30, dayProfit: 925000,    total: 27750000 },
    { name: 'Gói VIP Doanh Nghiệp',tag: 'VIP',        amount: 20000000, perDay: 19,   days: 45, dayProfit: 3800000,   total: 171000000 }
  ];

  function money(n) {
    return n.toLocaleString('de-DE') + '₫';
  }

  function rate(n) {
    return (Number.isInteger(n) ? String(n) : String(n).replace('.', ',')) + '%/ngày';
  }

  function row(p, i) {
    var vip = /VIP/i.test(p.name);
    return '' +
      '<tr' + (vip ? ' class="is-vip"' : '') + '>' +
        '<td class="pname">' +
          '<button type="button" data-plan="' + i + '">' +
            '<span class="nm">' + p.name + '</span>' +
            '<span class="tg">' + p.tag + '</span>' +
          '</button>' +
        '</td>' +
        '<td class="num"><span class="dl">Vốn</span><span class="dv">' + money(p.amount) + '</span></td>' +
        '<td class="num gold"><span class="dl">Lãi/ngày</span><span class="dv">' + rate(p.perDay) + '</span></td>' +
        '<td class="num dim"><span class="dl">Kỳ hạn</span><span class="dv">' + p.days + ' ngày</span></td>' +
        '<td class="num r"><span class="dl">Tổng lãi</span><span class="dv">' + money(p.total) + '</span></td>' +
      '</tr>';
  }

  function build() {
    var wrap = document.createElement('section');
    wrap.className = 'aov';
    wrap.id = 'aov-overview';
    wrap.setAttribute('aria-labelledby', 'aov-title');

    var rows = '';
    for (var i = 0; i < PLANS.length; i++) rows += row(PLANS[i], i);

    wrap.innerHTML = '' +
      '<div class="aov-head">' +
        '<div>' +
          '<p class="aov-eyebrow">Tổng quan danh mục</p>' +
          '<h2 class="aov-title" id="aov-title">Bảng tổng quan gói đầu tư</h2>' +
          '<p class="aov-sub">So sánh nhanh vốn, lãi mỗi ngày, kỳ hạn và tổng lãi dự kiến của 5 gói đang mở.</p>' +
        '</div>' +
        '<span class="aov-mark">AEGIS · Danh mục 2026</span>' +
      '</div>' +
      '<div class="aov-shell">' +
        '<table>' +
          '<thead><tr>' +
            '<th scope="col">Gói đầu tư</th>' +
            '<th scope="col" class="r">Vốn đầu tư</th>' +
            '<th scope="col" class="r">Lãi mỗi ngày</th>' +
            '<th scope="col" class="r">Kỳ hạn</th>' +
            '<th scope="col" class="r">Tổng lãi dự kiến</th>' +
          '</tr></thead>' +
          '<tbody>' + rows + '</tbody>' +
        '</table>' +
        '<div class="aov-foot">' +
          '<span>Tổng lãi = vốn × lãi/ngày × kỳ hạn</span>' +
          '<span>Chạm tên gói để xem chi tiết</span>' +
        '</div>' +
      '</div>';

    wrap.addEventListener('click', function (ev) {
      var btn = ev.target.closest ? ev.target.closest('[data-plan]') : null;
      if (!btn) return;
      var idx = Number(btn.getAttribute('data-plan'));
      var plan = PLANS[idx];
      if (!plan) return;
      var arts = document.querySelectorAll('main article');
      for (var k = 0; k < arts.length; k++) {
        var h = arts[k].querySelector('h3');
        if (h && h.textContent.trim() === plan.name) {
          arts[k].scrollIntoView({ behavior: 'smooth', block: 'center' });
          break;
        }
      }
    });

    return wrap;
  }

  function isInvestPage() {
    var h = (location.hash || '').replace(/^#/, '');
    return h === '/dau-tu' || h.indexOf('/dau-tu') === 0;
  }

  function ensure() {
    if (!isInvestPage()) return;
    if (document.getElementById('aov-overview')) return;

    var main = document.querySelector('main');
    if (!main) return;

    var grid = main.querySelector('div.grid-auto');
    var node = build();

    if (grid && grid.parentNode) {
      grid.parentNode.insertBefore(node, grid.nextSibling);
    } else {
      var host = main.firstElementChild || main;
      host.appendChild(node);
    }
  }

  var timer;
  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(ensure, 140);
  }

  window.addEventListener('hashchange', function () {
    var old = document.getElementById('aov-overview');
    if (old && !isInvestPage()) old.remove();
    schedule();
  });

  function boot() {
    ensure();
    if (window.MutationObserver) {
      new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
    }
    schedule();
    setTimeout(schedule, 400);
    setTimeout(schedule, 1200);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
