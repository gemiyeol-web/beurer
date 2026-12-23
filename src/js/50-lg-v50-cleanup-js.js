
(function () {
  'use strict';

  // v3.3의 구 버튼 정규화가 클릭마다 data-z-lg-primary를 다시 붙여 깜빡이는 현상 차단

  function stripStaleLegacyAttrs() {
    document.querySelectorAll('.v48-droplet-pill > button, .v41-seg-pill > button, .v41-nd-seg-capsule > button, .v43-vendor-cat-row > button, #z-lg-rail-nav > button').forEach((btn) => {
      if (btn.hasAttribute('data-z-lg-primary')) btn.removeAttribute('data-z-lg-primary');
    });
    document.querySelectorAll('#main-content [data-v37-role="neutral"], #main-content [data-v37-role="io-upload"], #main-content [data-v37-role="io-download"]').forEach((el) => {
      if (el.hasAttribute('data-z-lg-primary')) el.removeAttribute('data-z-lg-primary');
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(stripStaleLegacyAttrs, 180));
  else setTimeout(stripStaleLegacyAttrs, 180);
  window.addEventListener('load', () => setTimeout(stripStaleLegacyAttrs, 450));
})();
