/* ElectroRed AI — educational project catalogue (PREVIEW DATA, Phase 1).
   Static list shipped with the site. It is NOT a database: nothing is stored, published or moderated yet.
   Shape is ready for Phase 2 (user-submitted projects): { id, level, tags, title, desc, prompt, art, status }.
   "Explore" sends `prompt` to the chat as an ordinary question — it does not open a saved project. */
(function(){
  /* ---------- schematic symbol library (IEC/ANSI-style line symbols, drawn along any line) ---------- */
  const f = n => +n.toFixed(2);
  const local = (k, L) => { const m = L / 2;
    switch(k){
      case 'w': return `<path d="M0 0H${L}"/>`;
      case 'R': { const z = Math.min(24, L - 8), s0 = m - z / 2; return `<path d="M0 0H${f(s0)}l${f(z/8)} -5 ${f(z/4)} 10 ${f(z/4)} -10 ${f(z/4)} 10 ${f(z/8)} -5H${L}"/>`; }
      case 'D': return `<path d="M0 0H${m-7}M${m-7} -7V7L${m+7} 0ZM${m+7} -7V7M${m+7} 0H${L}"/>`;
      case 'Z': return `<path d="M0 0H${m-7}M${m-7} -7V7L${m+7} 0ZM${m+4} -10L${m+7} -7V7L${m+10} 10M${m+7} 0H${L}"/>`;
      case 'C': return `<path d="M0 0H${m-3}M${m-3} -8V8M${m+3} -8V8M${m+3} 0H${L}"/>`;
      case 'DC': return `<path d="M0 0H${m-3}M${m-3} -9V9M${m+3} -5V5M${m+3} 0H${L}"/>`;
      case 'AC': return `<path d="M0 0H${m-9}M${m+9} 0H${L}"/><circle cx="${m}" cy="0" r="9"/><path d="M${m-6} 0q3 -7 6 0t6 0"/>`;
      case 'SCR': return `<path d="M0 0H${m-7}M${m-7} -7V7L${m+7} 0ZM${m+7} -8V8M${m+7} 0H${L}"/><path class="gate" d="M${m+7} 8L${m+13} 16H${m+22}"/>`;
      case 'TRIAC': return `<path d="M0 0H${m-8}M${m-8} -10V10M${m+8} -10V10M${m+8} 0H${L}"/><path d="M${m-8} -9L${m-8} -1L${m+8} -5ZM${m+8} 1V9L${m-8} 5Z"/><path class="gate" d="M${m+8} 10L${m+14} 16H${m+23}"/>`;
    } return ''; };
  const P = (k, x1, y1, x2, y2, cls) => { const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), a = Math.atan2(dy, dx) * 180 / Math.PI;
    return `<g transform="translate(${x1} ${y1}) rotate(${f(a)})"${cls ? ` class="${cls}"` : ''}>${local(k, f(L))}</g>`; };
  const W = (...pts) => `<path d="M${pts.map(p => p.join(' ')).join('L')}"/>`;
  const dot = (x, y) => `<circle class="dot" cx="${x}" cy="${y}" r="2.6"/>`;
  const gnd = (x, y) => `<path d="M${x} ${y}v4M${x-8} ${y+4}h16M${x-5} ${y+7.5}h10M${x-2} ${y+11}h4"/>`;
  const T = (t, x, y, a) => `<text class="lb" x="${x}" y="${y}"${a ? ` text-anchor="${a}"` : ''}>${t}</text>`;
  const arrow = (x1, y1, x2, y2) => { const a = Math.atan2(y2 - y1, x2 - x1), h = 5, p = d => `${f(x2 - h * Math.cos(a + d))} ${f(y2 - h * Math.sin(a + d))}`;
    return `<path class="arw" d="M${x1} ${y1}L${x2} ${y2}M${p(0.5)}L${x2} ${y2}L${p(-0.5)}"/>`; };
  const bjt = (cx, cy) => { const a = Math.atan2(9, 12), ex = cx + 12, ey = cy + 13;
    return `<circle cx="${cx+6}" cy="${cy}" r="16"/><path d="M${cx-14} ${cy}H${cx}M${cx} ${cy-10}V${cy+10}M${cx} ${cy-4}L${ex} ${cy-13}V${cy-22}M${cx} ${cy+4}L${ex} ${ey}V${cy+22}"/><path class="arw" d="M${ex} ${ey}L${f(ex-7*Math.cos(a)-3*Math.sin(a))} ${f(ey-7*Math.sin(a)+3*Math.cos(a))}M${ex} ${ey}L${f(ex-7*Math.cos(a)+3*Math.sin(a))} ${f(ey-7*Math.sin(a)-3*Math.cos(a))}"/>`; };
  const svg = d => `<svg viewBox="0 0 160 106" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" role="img" aria-hidden="true">${d}</svg>`;
  const ART = {
    /* V = R·I : DC source, one resistor, current arrow */
    ohm: svg(W([20,16],[44,16]) + P('R',44,16,116,16,'hl') + W([116,16],[140,16],[140,86],[20,86]) + P('DC',20,86,20,16,'src') + arrow(66,10,94,10) + T('I',80,5,'middle') + T('R',80,34,'middle') + T('V',16,9,'middle') + T('V = R·I',80,102,'middle')),
    /* KVL / KCL : voltage divider with a labelled node */
    laws: svg(P('DC',16,90,16,16,'src') + W([16,16],[34,16]) + P('R',34,16,86,16,'hl') + W([86,16],[110,16]) + dot(110,16) + W([110,16],[146,16]) + P('R',110,16,110,80,'hl') + W([110,80],[110,90],[16,90]) + arrow(88,10,106,10) + arrow(118,30,118,48) + T('R1',60,32,'middle') + T('R2',126,50) + T('Vout',116,8,'start') + T('V',16,9,'middle') + T('ΣI = 0',54,60,'middle') + T('ΣV = 0',54,78,'middle')),
    /* Graetz bridge: 4 diodes, AC source on the outer loop, load inside the diamond */
    graetz: svg(W([34,57],[34,12],[71,12]) + P('AC',71,12,89,12,'src') + W([89,12],[126,12],[126,57]) + P('D',34,57,80,26) + P('D',126,57,80,26) + P('D',80,88,34,57) + P('D',80,88,126,57) + dot(80,26) + dot(80,88) + P('R',80,26,80,88,'hl') + T('+',90,22) + T('–',90,100) + T('RL',88,60) + T('D1',52,26,'end') + T('D2',108,26) + T('D3',52,96,'end') + T('D4',108,96)),
    /* Inverting op-amp */
    opamp: svg(`<path d="M72 24V74L116 49Z"/>` + W([14,38],[18,38]) + P('R',18,38,56,38,'hl') + W([56,38],[72,38]) + dot(60,38) + W([60,38],[60,14],[78,14]) + P('R',78,14,128,14,'hl') + W([128,14],[128,49]) + W([116,49],[150,49]) + dot(128,49) + W([72,60],[60,60]) + gnd(60,60) + T('–',77,41) + T('+',77,63) + T('Vin',8,32) + T('R1',37,31,'middle') + T('Rf',103,9,'middle') + T('Vout',137,43,'middle')),
    /* BJT NPN with voltage-divider bias */
    bjt: svg(W([40,5],[104,5]) + T('+Vcc',38,9,'end') + P('R',50,5,50,40,'hl') + dot(50,5) + W([50,40],[50,52]) + dot(50,52) + P('R',50,52,50,86,'hl') + W([50,86],[50,98],[104,98]) + W([50,52],[78,52]) + bjt(92,52) + P('R',104,5,104,30,'hl') + W([104,74],[104,76]) + P('R',104,76,104,98,'hl') + gnd(104,98) + T('R1',60,26) + T('R2',60,76) + T('RC',112,22) + T('RE',112,92) + T('B',70,46,'end') + T('C',124,30) + T('E',124,76)),
    /* TRIAC: AC source, load and a gated bidirectional switch */
    triac: svg(P('AC',16,92,16,18) + W([16,18],[34,18]) + P('R',34,18,86,18,'hl') + W([86,18],[112,18]) + P('TRIAC',112,18,112,92,'sw') + W([112,92],[16,92]) + T('MT2',120,36) + T('MT1',120,78) + T('G',90,84,'end') + T('Load',60,12,'middle') + T('AC',16,9,'middle')),
    /* Thyristor (SCR): DC source, load and a gated one-way switch */
    thyristor: svg(P('DC',16,92,16,18) + W([16,18],[34,18]) + P('R',34,18,86,18,'hl') + W([86,18],[112,18]) + P('SCR',112,18,112,92,'sw') + W([112,92],[16,92]) + T('A',120,36) + T('K',120,78) + T('G',90,84,'end') + T('Load',60,12,'middle') + T('Vdc',16,9,'middle')),
    /* Voltage & current control: zener shunt regulator with series resistor */
    'vi-control': svg(P('DC',16,92,16,18) + W([16,18],[30,18]) + P('R',30,18,78,18,'hl') + W([78,18],[142,18]) + dot(96,18) + P('Z',96,92,96,18,'sw') + dot(126,18) + P('R',126,18,126,92,'hl') + W([16,92],[142,92]) + dot(96,92) + arrow(34,10,62,10) + T('Is',48,4,'middle') + T('Rs',54,34,'middle') + T('Vz',104,60) + T('RL',134,60) + T('Vin',16,9,'middle')),
  };
  const D = (id, level, tags, tEn, tAr, dEn, dAr, pEn, pAr) => ({ id, level, tags, title:{en:tEn, ar:tAr}, desc:{en:dEn, ar:dAr}, prompt:{en:pEn, ar:pAr}, art:ART[id], status:'preview' });
  window.ER_PROJECTS = [
    D('ohm','beginner',['V = R·I','Series','Power'],"Ohm's Law",'قانون أوم','Voltage, current and resistance on a single loop, with sliders.','الجهد والتيار والمقاومة في حلقة واحدة مع منزلقات.',
      "Simulate Ohm's law: a voltage source and one resistor, with sliders for V and R, and explain V = R·I step by step.",'اشرح قانون أوم مع محاكاة بمنزلقات للجهد والمقاومة، خطوة بخطوة.'),
    D('laws','beginner',['KVL','KCL','Divider'],'Fundamental electronics laws','القوانين الأساسية في الإلكترونيك','Kirchhoff laws and the voltage divider on a worked circuit.','قوانين كيرشوف ومقسّم الجهد على دارة محلولة.',
      'Explain Kirchhoff voltage and current laws with a voltage divider example and an interactive simulation.','اشرح قانوني كيرشوف مع مثال مقسّم جهد ومحاكاة تفاعلية.'),
    D('graetz','intermediate',['Diodes','Rectifier','Ripple'],'Graetz bridge rectifier','مقوّم جسر غريتز','Full-wave rectification with four diodes and a smoothing capacitor.','تقويم كامل الموجة بأربع ثنائيات ومكثف تنعيم.',
      'Simulate a Graetz bridge rectifier with a smoothing capacitor and show the output ripple.','حاكِ مقوّم جسر غريتز مع مكثف تنعيم وأظهر تموّج الخرج.'),
    D('opamp','intermediate',['Gain','Feedback','Inverting'],'Operational amplifiers','مكبّرات العمليات','Inverting and non-inverting stages and how feedback sets the gain.','مرحلتا القلب وعدم القلب وكيف تحدد التغذية العكسية الكسب.',
      'Simulate an inverting op-amp amplifier with sliders for R1 and Rf and explain the gain.','حاكِ مكبّر عمليات قالباً مع منزلقات لـ R1 وRf واشرح الكسب.'),
    D('bjt','intermediate',['Bias','Q-point','Amplifier'],'BJT transistor operation','عمل الترانزستور BJT','Biasing, operating point and the three regions of a bipolar transistor.','الاستقطاب ونقطة العمل والمناطق الثلاث للترانزستور ثنائي القطب.',
      'Explain BJT biasing with a voltage-divider bias circuit and simulate the operating point.','اشرح استقطاب BJT بدارة مقسّم الجهد وحاكِ نقطة العمل.'),
    D('triac','advanced',['AC switch','Gate','Phase control'],'TRIAC operation','عمل التراياك','A gated AC switch: triggering on both half-cycles and phase-angle control.','مفتاح تيار متناوب بالبوابة: التفعيل في نصفي الموجة والتحكم بزاوية الطور.',
      'Explain how a TRIAC works in an AC load circuit, with gate triggering and phase-angle control.','اشرح عمل التراياك في دارة حمل متناوب مع التفعيل عبر البوابة والتحكم بزاوية الطور.'),
    D('thyristor','advanced',['SCR','Latching','Gate'],'Thyristor operation','عمل الثايرستور','A one-way gated switch: triggering, latching and turn-off conditions.','مفتاح أحادي الاتجاه بالبوابة: التفعيل والتثبيت وشروط الإطفاء.',
      'Explain how a thyristor (SCR) works: gate triggering, latching current and turn-off.','اشرح عمل الثايرستور (SCR): التفعيل بالبوابة وتيار التثبيت والإطفاء.'),
    D('vi-control','intermediate',['Zener','Regulation','Limiting'],'Voltage & current control','التحكم في الجهد والتيار','Zener regulation and resistor-based current limiting for a load.','التنظيم بثنائي زينر وتحديد التيار بمقاومة لحمل.',
      'Simulate a zener voltage regulator with a load and explain voltage and current limiting.','حاكِ منظّم جهد بثنائي زينر مع حمل واشرح تحديد الجهد والتيار.')
  ];
})();
