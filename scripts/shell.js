/* Only the shared chrome and the full-screen viewer live here. Each HTML
   document owns its main content. These are constant, local templates. */
(() => {
  'use strict';
  const main=document.querySelector('main');
  const home=document.documentElement.dataset.page==='home';
  main.insertAdjacentHTML('beforebegin',`
  <svg class="symbols" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
    <symbol id="mark" viewBox="0 0 2360 1980">
      <g fill="currentColor"><path d="M735.56 1035.57 C731.6 1031.58 719.64 1024.75 714.08 1023.77 C683.48 1018.37 526.97 1016.29 495.01 1020.54 C484.15 1021.98 479.75 1025.53 472.87 1033.89 L312.14 1463.28 C304 1490 321 1507 350 1512 C666 1566 1012 1796 1353 1811 Q1386 1812 1378 1792 L1253 1453 Q1240 1421 1259 1391 L1349 1253 Q1373 1217 1389 1259 L1574 1754 Q1582 1774 1606 1768 C1894 1696 2122 1474 2242 1218 L2360 1166 C2214 1595 1811 1980 1392 1980 C1014 1980 720 1758 392 1716 Q272 1701 194 1762 Q142 1804 126 1811 Q97 1825 58 1811 Q-12 1786 3 1746 L641.72 58.05 C667.63 -7.16 769.4 -15.2 804.48 46.01 L1162.74 1005.47 C1173.57 1027.65 1182.41 1029.54 1197.79 1008.99 C1341.07 776.65 1494.61 550.61 1639.55 319.38 C1652.21 299.18 1686.29 253.17 1692.96 235.28 C1697.03 224.36 1705.21 203.97 1689.15 203.97 L1006.4 199.03 C995.79 193.98 991.21 187.32 989.7 175.8 C985.89 146.66 985.91 49.22 989.73 20.08 C991.77 4.49 997.73 -0.54 1014.08 0.06 L1915.16 0.16 C1987.36 3.83 2030.2 78.66 1988.95 140.82 L1045.09 1592.82 C1026.98 1619.29 996.3 1627.71 969.86 1606.54 C951.16 1591.57 910.13 1477.99 897.87 1447.82 C847.89 1324.83 806.12 1193.97 753.66 1072.92 C748.95 1062.05 743.42 1043.53 735.54 1035.58 Z M727.92 355.43 L714.61 357.21 L541.84 814.33 C544.74 818.88 547.79 820.17 552.94 821.1 C592.69 828.25 797.6 819.79 812.83 831.85 C826.16 842.41 881.35 1004.66 893.45 1035.19 C922.34 1108.09 951.9 1188.35 984.74 1258.9 C991.2 1272.78 992.16 1287.58 1008.95 1281.68 C1018.91 1278.18 1055.5 1232.17 1056.45 1222.44 L727.92 355.44 Z"/></g>
    </symbol>
    <symbol id="lockup" viewBox="0 0 2385.87 2507.44">
      <use href="#mark" width="2360" height="1980"/>
      <g fill="currentColor">
        <path d="M226.71,2445.81H88.92l-24.65,59.87H0l129.86-299.34h55.91l129.42,299.34h-63.83l-24.65-59.87ZM204.7,2392.54l-47.1-114.45-47.1,114.45h94.2Z"/>
        <path d="M666.03,2206.33v299.34h-46.22l-162-187.97v187.97h-59.87v-299.34h44.46l163.76,193.25v-193.25h59.87Z"/>
        <path d="M1009.38,2451.09v54.59h-250.48v-28.17l160.68-216.58h-154.07v-54.59h241.67v28.17l-153.63,216.58h155.83Z"/>
        <path d="M1224.64,2410.59h-61.63v95.08h-59.87v-299.34h126.34c67.35,0,117.09,40.5,117.09,102.13,0,41.82-22.89,73.96-58.55,90.24l77.92,106.97h-72.63l-68.67-95.08ZM1163.01,2355.13h64.27c33.02,0,60.31-18.05,60.31-46.66s-27.29-46.66-60.31-46.66h-64.27v93.32Z"/>
        <path d="M1505.05,2261.8v68.67h142.63v55.47h-142.63v64.27h160.23v55.47h-220.1v-299.34h220.1v55.47h-160.23Z"/>
        <path d="M2322.48,2206.33l-65.15,206.9-70.87-206.9h-63.8l-65.15,206.9-70.87-206.9h-50.62l-70.87,206.9-65.15-206.9h-63.39l98.61,301.1h58.99l67.35-193.25,66.91,193.25h58.99l67.41-205.85c24.47,68.62,48.95,137.24,73.42,205.85h58.99l98.61-301.1h-63.39Z"/>
      </g>
    </symbol>
    <symbol id="tune" viewBox="0 0 24 24"><path d="M3 7h4m5 0h9M3 17h9m5 0h4"/><circle cx="9.5" cy="7" r="2.5"/><circle cx="14.5" cy="17" r="2.5"/></symbol>
    <symbol id="down" viewBox="0 0 24 24"><path d="M12 2v19M4 13l8 8 8-8"/></symbol>
    <symbol id="flare" viewBox="0 0 24 24"><path fill="currentColor" d="M12 0C13.2 9.4 14.6 10.8 24 12 14.6 13.2 13.2 14.6 12 24 10.8 14.6 9.4 13.2 0 12 9.4 10.8 10.8 9.4 12 0Z"/></symbol>
    <symbol id="sig-strata" viewBox="0 0 32 16"><path d="m1 13 7-5 3 2 8-9 5 7 2-1 5 6M15 14l6-9m-1 9 4-6m0 6 3-5"/></symbol>
    <symbol id="sig-nocturne" viewBox="0 0 32 16"><path d="M23 7a7 7 0 1 1-6-6M1 8h8M23 8h8M19 3a1 1 0 1 0 2 0 1 1 0 1 0-2 0"/></symbol>
    <symbol id="sig-print" viewBox="0 0 32 16"><path d="M1 13h5V3h7v10h7V3h7v10h4"/></symbol>
    <symbol id="sig-trace" viewBox="0 0 32 16"><path d="M1 9h5l3-6 4 11L18 1l5 13 3-5h5"/></symbol>
    <symbol id="star" viewBox="0 0 40 40">
      <path stroke="currentColor" stroke-width="5.7" d="M20 0v40M0 20h40M5.86 5.86l28.28 28.28M5.86 34.14L34.14 5.86"/>
    </symbol>
    <symbol id="find" viewBox="0 0 24 24"><circle cx="10.7" cy="10.7" r="7.35"/><path d="m16.2 16.2 5 5"/></symbol>
    <symbol id="expand" viewBox="0 0 24 24"><path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/></symbol>
    <symbol id="close" viewBox="0 0 24 24"><path d="M5.5 5.5l13 13m0-13-13 13"/></symbol>
    <symbol id="play" viewBox="0 0 24 24"><path d="M7.3 4.35 20 12 7.3 19.65Z" fill="currentColor" stroke-width="2.2"/></symbol>
    <symbol id="pause" viewBox="0 0 24 24"><path d="M8 5v14m8-14v14" stroke-width="3.3"/></symbol>
    <symbol id="plus" viewBox="0 0 24 24"><path d="M12 4v16M4 12h16"/></symbol>
    <symbol id="mouse" viewBox="0 0 20 30"><rect x="1.5" y="1.5" width="17" height="27" rx="8.5"/></symbol>
    <symbol id="restore" viewBox="0 0 24 24"><path d="M4 4v6h6M4 10a8.5 8.5 0 1 1 .6 6"/></symbol>
    <symbol id="orbit" viewBox="0 0 40 40">
      <path d="M31.6 10.5A15 15 0 1 1 24 5.55" stroke-width="1.8" stroke="currentColor" fill="none"/>
      <circle cx="28.16" cy="7.41" r="2.94" fill="currentColor" style="opacity:var(--orbit-dot,1)"/>
    </symbol>
    <symbol id="duplicate" viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="13" rx="1.5"/><path d="M15 5V3H3v13h2"/></symbol>
    <symbol id="copied" viewBox="0 0 24 24"><path d="m4 13 5 5L21 5"/></symbol>
    <symbol id="campus" viewBox="0 0 24 24"><path d="M3 9Q12 1 21 9M6 12.5q6-5.8 12 0M9 16q3-3 6 0"/><circle cx="12" cy="19.5" r=".8"/></symbol>
    <symbol id="arrow" viewBox="0 0 24 24"><path d="M2 12H21M13 4l8 8-8 8"/></symbol>
  </svg>

  <a class="skip" href="#main" data-t="skip">Skip to content</a>

  <header class="site-header" id="site-header">
    <a class="signature" href="index.html" data-label="home" aria-label="Home">
      <svg aria-hidden="true"><use href="#mark"/><use class="mark-sheen" href="#mark"/></svg>
    </a>
    <nav data-label="nav" aria-label="Site navigation" class="glass main-nav">
      <span class="nav-current" aria-hidden="true"></span>
      <a href="index.html" data-t="home" aria-keyshortcuts="1">Home</a>
      <a href="research.html" data-t="research" aria-keyshortcuts="2">Research</a>
      <a href="notes.html" data-t="notes" aria-keyshortcuts="3">Notes</a>
      <a href="work.html" data-t="works" aria-keyshortcuts="4">Work</a>
      <a href="about.html" data-t="about" aria-keyshortcuts="5">About</a>
      <a href="portal.html" data-t="portal" aria-keyshortcuts="6">Portal</a>
    </nav>
    <div class="utilities">
      <button class="round glass language" type="button" data-t="switchLabel" data-label="languageButton" data-tip="language" lang="zh-CN" aria-label="切换至中文">中</button>
      <button class="round glass open-search" type="button" data-label="search" aria-label="Search" aria-keyshortcuts="Control+k Meta+k /" aria-haspopup="dialog" data-tip="search" data-key="/">
        <svg class="icon" aria-hidden="true"><use href="#find"/></svg>
      </button>
      <button class="round glass open-palette" type="button" data-label="choose" aria-label="Change theme" aria-haspopup="dialog" data-tip="choose">
        <svg class="seal" aria-hidden="true"><use href="#orbit"/></svg>
      </button>
      <button class="round glass open-art" type="button" data-label="openArt" aria-label="Full view" aria-keyshortcuts="f" data-tip="openArt" data-key="F">
        <svg class="icon" aria-hidden="true"><use href="#expand"/></svg>
      </button>
    </div>
  </header>
  `);
  main.insertAdjacentHTML('afterbegin',`
    <section id="home" class="home">
      <div class="stage" id="stage">
        <div class="art static" id="art" aria-hidden="true">
          <canvas id="canvas"></canvas>
        </div>
        <div class="stage-head" hidden>
          <div class="art-info">
            <h2 class="cover-title"></h2>
            <p id="gesture"></p>
          </div>
          <div class="art-actions">
            <button class="round glass adjust-art" type="button" aria-expanded="false" aria-controls="adjustments" data-label="tune" aria-label="Adjust" data-tip="tune">
              <svg class="icon" aria-hidden="true"><use href="#tune"/></svg>
            </button>
            <button class="round glass reset-art" type="button" data-label="reset" aria-label="Reset" data-key="R" data-tip="reset">
              <svg class="icon" aria-hidden="true"><use href="#restore"/></svg>
            </button>
            <button class="round glass close-art" type="button" data-label="closeArt" aria-label="Exit full view" data-key="Esc" data-tip="closeArt">
              <svg class="icon" aria-hidden="true"><use href="#close"/></svg>
            </button>
          </div>
        </div>
        <section class="adjustments glass" id="adjustments" hidden data-label="tune" aria-label="Adjust">
          <div class="terrain-modes" role="group" data-label="terrain" aria-label="Terrain view" hidden>
            <button type="button" data-layer="-1" aria-pressed="false" data-t="image">Image</button>
            <button type="button" data-layer="0" aria-pressed="true" data-t="cut">Slice</button>
            <button type="button" data-layer="1" aria-pressed="false" data-t="cloud">Points</button>
          </div>
          <div class="wave-modes" role="group" data-label="wave" aria-label="Waveform">
            <button type="button" data-wave="0" aria-pressed="true" data-t="surface">Interference</button>
            <button type="button" data-wave="1" aria-pressed="false" data-t="curve">Lissajous</button>
          </div>
          <div class="slider"><label for="amount"></label><output for="amount"></output>
            <input id="amount" type="range" min="50" max="150" step="1" value="100">
          </div>
          <div class="slider"><label for="speed" data-t="speed">Speed</label><output for="speed"></output>
            <input id="speed" type="range" min="25" max="200" step="5" value="100">
          </div>
        </section>
        <div class="stage-foot">
          <a class="explore" href="notes.html">
            <svg class="icon downward" aria-hidden="true"><use href="#arrow"/></svg>
            <span data-t="explore">Read notes</span>
          </a>
          <div class="meter" aria-hidden="true">
            <svg viewBox="0 0 104 32" width="104" height="32"><path class="origin" d="M0 16H104M52 1v30"/><path class="signal"/></svg>
            <div><span>X <b class="meter-x">+0.00</b></span><span>Y <b class="meter-y">+0.30</b></span></div>
          </div>
          <div class="selector">
            <span class="caption" aria-hidden="true"><span class="edition-name"></span><i lang="en" class="edition-en"></i></span>
            <div class="dock glass">
              <div class="swatches" role="group" data-label="choose" aria-label="Change theme"></div>
              <button class="round motion" type="button" aria-label="Pause motion" data-hint="Pause motion">
                <svg class="icon playing" aria-hidden="true"><use href="#pause"/></svg>
                <svg class="icon paused" aria-hidden="true"><use href="#play"/></svg>
              </button>
            </div>
          </div>
        </div>
        <div class="touch-note" aria-hidden="true"></div>
        <div class="announce sr" aria-live="polite" aria-atomic="true"></div>
      </div>
    </section>
  `);
  function placePage(isHome){
    const header=document.querySelector('.site-header');
    header.classList.toggle('away',!isHome);
    header.classList.toggle('reading',!isHome);
    document.querySelector('.open-palette').hidden=isHome;
    document.querySelector('.open-art').hidden=!isHome;
    if(isHome){
      document.querySelector('.stage-head').before(main.querySelector('.intro'));
      document.querySelector('#home').setAttribute('aria-labelledby','name');
    } else {
      document.querySelector('#home').removeAttribute('aria-labelledby');
      main.querySelector('.pages').insertAdjacentHTML('beforeend',`
        <footer>
          <span><svg class="lockup" role="img" aria-label="AnZreww"><use href="#lockup"/></svg></span>
          <div class="footer-nav">
            <a href="feed.xml" type="application/rss+xml">RSS</a>
            <a href="studies.html" data-t="studies">Themes</a>
            <a href="index.html" data-t="home">Home</a>
          </div>
        </footer>
      `);
    }
  }
  window.placePortalPage=placePage;
  placePage(home);
  main.insertAdjacentHTML('afterend',`
  <dialog id="search" aria-labelledby="search-label">
    <div class="search-inner">
      <form class="search-line" method="dialog">
        <svg class="icon" aria-hidden="true"><use href="#find"/></svg>
        <label for="query" class="sr" id="search-label" data-t="find">Search the site</label>
        <input type="search" id="query" autocomplete="off" data-placeholder="find" placeholder="Search the site" autofocus>
        <button type="button" class="round dismiss" data-label="closeSearch" aria-label="Close search"><svg class="icon" aria-hidden="true"><use href="#close"/></svg></button>
      </form>
      <div class="search-list"></div>
      <span class="sr search-count" role="status"></span>
    </div>
  </dialog>
  <dialog id="palette" aria-labelledby="palette-title">
    <div class="palette-bar">
      <h2 data-t="choose" id="palette-title">Change theme</h2>
      <button type="button" class="round dismiss" data-label="closeThemes" aria-label="Close theme picker">
        <svg class="icon" aria-hidden="true"><use href="#close"/></svg>
      </button>
    </div>
    <div class="palette-options"></div>
    <button type="button" class="palette-motion">
      <svg class="icon" aria-hidden="true"><use href="#pause"/></svg><span></span>
    </button>
  </dialog>
  `);

})();
