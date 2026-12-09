/* ElectroRed AI — educational project catalogue (Phase 2.1: functional Projects Library).
   Static list shipped with the site. It is NOT a database: nothing is stored, published or moderated.
   Pure DATA (no UI code). Each project: { id, level, tags, title, desc, prompt, art, status, sim?, info }.
     status  'interactive' = opens in the Projects Library with a real schematic, editable values and a simulation
                             that runs in the browser WITHOUT any AI request;
             'preview'     = explanation only (the AI can be asked; nothing is simulated);
             'unsupported' = the engine has no model for the device yet — illustration only, NOT simulated.
     sim     { template, params? }  template id of assets/simui.js (ERSimUI.templates); params = optional per-project
             defaults/ranges in the same shape that a ~~~electrored-sim block uses: { Vin: { value, min, max } }.
     info    explanation shown by the library: about, how (paragraphs), eq (formulas), tips, model, missing, see.
   The library UI lives in assets/projects-lib.js; the simulation engine in assets/sim.js + assets/simui.js. */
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
    /* Circuit laws: R1 in series with R2 || R3 (the circuit of the 'series_parallel' template) */
    laws: svg(P('DC',16,90,16,16,'src') + W([16,16],[30,16]) + P('R',30,16,84,16,'hl') + W([84,16],[104,16],[140,16]) + dot(104,16) + P('R',104,16,104,80,'hl') + P('R',140,16,140,80,'hl') + W([104,80],[104,90],[16,90]) + W([140,80],[140,90],[104,90]) + dot(104,90) + T('R1',57,32,'middle') + T('R2',112,50) + T('R3',148,50) + T('ΣI = 0',104,9,'middle') + T('ΣV = 0',58,70,'middle') + T('V',16,9,'middle')),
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
    /* RC low-pass: series R, shunt C */
    'rc-lowpass': svg(P('AC',16,90,16,16,'src') + W([16,16],[30,16]) + P('R',30,16,84,16,'hl') + W([84,16],[110,16]) + dot(110,16) + W([110,16],[146,16]) + P('C',110,16,110,80,'hl') + W([110,80],[110,90],[16,90]) + T('R',57,32,'middle') + T('C',122,52) + T('Vin',16,9,'middle') + T('Vout',146,10,'end')),
    /* RC high-pass: series C, shunt R */
    'rc-highpass': svg(P('AC',16,90,16,16,'src') + W([16,16],[30,16]) + P('C',30,16,84,16,'hl') + W([84,16],[110,16]) + dot(110,16) + W([110,16],[146,16]) + P('R',110,16,110,80,'hl') + W([110,80],[110,90],[16,90]) + T('C',57,32,'middle') + T('R',122,52) + T('Vin',16,9,'middle') + T('Vout',146,10,'end')),
  };
  const D = (id, level, tags, tEn, tAr, dEn, dAr, pEn, pAr) => ({ id, level, tags, title:{en:tEn, ar:tAr}, desc:{en:dEn, ar:dAr}, prompt:{en:pEn, ar:pAr}, art:ART[id], status:'preview' });
  window.ER_PROJECTS = [
    D('ohm','beginner',['V = R·I','Series','Divider'],"Ohm's Law / Voltage Divider",'قانون أوم / مقسّم الجهد','Voltage, current and resistance in a series loop, and the divided output voltage.','الجهد والتيار والمقاومة في حلقة تسلسلية، والجهد المقسَّم عند الخرج.',
      "Simulate Ohm's law: a voltage source and one resistor, with sliders for V and R, and explain V = R·I step by step.",'اشرح قانون أوم مع محاكاة بمنزلقات للجهد والمقاومة، خطوة بخطوة.'),
    D('laws','beginner',['Ohm','KVL','KCL','Power'],'Fundamental electronics laws','القوانين الأساسية في الإلكترونيك',"Ohm's law, KVL, KCL, power and series/parallel resistance on one circuit, calculated step by step.",'قانون أوم وKVL وKCL والاستطاعة والمقاومات على التوالي والتوازي على دارة واحدة، بحساب خطوة بخطوة.',
      "Explain Ohm's law, KVL, KCL and power with a series-parallel circuit, step by step, with an interactive simulation.",'اشرح قانون أوم وKVL وKCL والاستطاعة بدارة توالٍ وتوازٍ خطوة بخطوة مع محاكاة تفاعلية.'),
    D('rc-lowpass','beginner',['Filter','fc','Bode'],'RC low-pass filter','مرشح تمرير منخفض RC','A resistor and a capacitor that pass low frequencies and attenuate high ones.','مقاومة ومكثف يمرّران الترددات المنخفضة ويُضعفان العالية.',
      'Explain an RC low-pass filter: cutoff frequency, gain and phase, with a simulation.','اشرح مرشح التمرير المنخفض RC: تردد القطع والربح والطور مع محاكاة.'),
    D('rc-highpass','beginner',['Filter','fc','Bode'],'RC high-pass filter','مرشح تمرير عالٍ RC','A capacitor and a resistor that block low frequencies and pass high ones.','مكثف ومقاومة يحجبان الترددات المنخفضة ويمرّران العالية.',
      'Explain an RC high-pass filter: cutoff frequency, gain and phase, with a simulation.','اشرح مرشح التمرير العالي RC: تردد القطع والربح والطور مع محاكاة.'),
    D('graetz','intermediate',['Diodes','Rectifier','Ripple'],'Graetz bridge rectifier','مقوّم جسر غريتز','Full-wave rectification with four diodes and a smoothing capacitor.','تقويم كامل الموجة بأربع ثنائيات ومكثف تنعيم.',
      'Simulate a Graetz bridge rectifier with a smoothing capacitor and show the output ripple.','حاكِ مقوّم جسر غريتز مع مكثف تنعيم وأظهر تموّج الخرج.'),
    D('opamp','intermediate',['Gain','Feedback','Inverting'],'Inverting op-amp amplifier','مكبّر العمليات العاكس','Feedback sets the gain of an inverting stage; watch clipping and bandwidth.','تحدد التغذية العكسية ربح المرحلة العاكسة؛ راقب الاقتطاع وعرض الحزمة.',
      'Simulate an inverting op-amp amplifier with sliders for R1 and Rf and explain the gain.','حاكِ مكبّر عمليات قالباً مع منزلقات لـ R1 وRf واشرح الكسب.'),
    D('bjt','intermediate',['Bias','Q-point','Load line'],'NPN transistor bias','استقطاب الترانزستور NPN','Voltage-divider bias: operating point, load line and region of operation.','استقطاب مقسّم الجهد: نقطة التشغيل وخط الحِمل ومنطقة العمل.',
      'Explain BJT biasing with a voltage-divider bias circuit and simulate the operating point.','اشرح استقطاب BJT بدارة مقسّم الجهد وحاكِ نقطة العمل.'),
    D('triac','advanced',['AC switch','Gate','Phase control'],'TRIAC operation','عمل التراياك','A gated AC switch: triggering on both half-cycles and phase-angle control.','مفتاح تيار متناوب بالبوابة: التفعيل في نصفي الموجة والتحكم بزاوية الطور.',
      'Explain how a TRIAC works in an AC load circuit, with gate triggering and phase-angle control.','اشرح عمل التراياك في دارة حمل متناوب مع التفعيل عبر البوابة والتحكم بزاوية الطور.'),
    D('thyristor','advanced',['SCR','Latching','Gate'],'Thyristor operation','عمل الثايرستور','A one-way gated switch: triggering, latching and turn-off conditions.','مفتاح أحادي الاتجاه بالبوابة: التفعيل والتثبيت وشروط الإطفاء.',
      'Explain how a thyristor (SCR) works: gate triggering, latching current and turn-off.','اشرح عمل الثايرستور (SCR): التفعيل بالبوابة وتيار التثبيت والإطفاء.'),
    D('vi-control','intermediate',['Zener','Regulation','Limiting'],'Zener voltage regulator','منظّم الجهد بثنائي زينر','A series resistor and a zener diode hold the load voltage steady; see when regulation fails.','مقاومة تسلسلية وثنائي زينر يثبّتان جهد الحِمل؛ وتعرف متى يفشل التنظيم.',
      'Simulate a zener voltage regulator with a load and explain voltage and current limiting.','حاكِ منظّم جهد بثنائي زينر مع حمل واشرح تحديد الجهد والتيار.')
  ];
  /* ---------- Projects Library data: status, simulation binding and explanations (data only) ---------- */
  const E = (f, en, ar) => ({ f, d: { en, ar } });
  const LIB = {
    ohm: {
      status: 'interactive',
      sim: { template: 'divider', params: { Vin: { value: 12 }, R1: { value: 1000 }, R2: { value: 2000 } } },
      info: {
        about: { en: 'A voltage source drives two resistors in series. Ohm\'s law gives the loop current, and the node between the resistors gives the divided voltage Vout.', ar: 'مصدر جهد يغذّي مقاومتين على التسلسل. يعطي قانون أوم تيار الحلقة، وتعطي العقدة بين المقاومتين الجهد المقسَّم Vout.' },
        how: {
          en: ['R1 and R2 are in series, so the same current flows through both (KCL).', 'The voltage drops across R1 and R2 add up to Vin (KVL), so the larger resistor takes the larger share.', 'The divider formula holds only while the load connected to Vout draws almost no current.'],
          ar: ['المقاومتان على التسلسل، فيمرّ فيهما التيار نفسه (قانون كيرشوف للتيارات).', 'مجموع هبوطي الجهد على R1 وR2 يساوي Vin (قانون كيرشوف للجهود)، فتأخذ المقاومة الأكبر حصة أكبر من الجهد.', 'تصحّ صيغة المقسّم فقط عندما لا يسحب الحِمل المتصل بـ Vout إلا تياراً ضئيلاً.']
        },
        eq: [E('V = R · I', 'Ohm\'s law', 'قانون أوم'), E('I = Vin / (R1 + R2)', 'Loop current', 'تيار الحلقة'), E('Vout = Vin · R2 / (R1 + R2)', 'Voltage divider', 'مقسّم الجهد'), E('P = Vin · I = I² · (R1 + R2)', 'Total power', 'الاستطاعة الكلية')],
        tips: {
          en: ['Make R2 much larger than R1 and watch Vout approach Vin.', 'Double both resistors: Vout stays the same, while the current and the power are halved.'],
          ar: ['اجعل R2 أكبر بكثير من R1 وراقب اقتراب Vout من Vin.', 'ضاعف المقاومتين معاً: يبقى Vout كما هو، ويهبط التيار والاستطاعة إلى النصف.']
        }
      }
    },
    laws: {
      status: 'interactive',
      sim: { template: 'series_parallel' },
      info: {
        about: { en: 'One circuit, five laws: a source feeds R1 in series with the parallel pair R2 ∥ R3. Change Vin and the resistors, and see Ohm\'s law, KVL, KCL, power and the series/parallel equivalent resistance worked out step by step, then checked against the simulator.', ar: 'دارة واحدة وخمسة قوانين: مصدر يغذّي R1 على التسلسل مع الزوج المتوازي R2 ∥ R3. غيّر Vin والمقاومات وشاهد قانون أوم وKVL وKCL والاستطاعة والمقاومة المكافئة للتوالي والتوازي تُحسب خطوة بخطوة ثم تُقارَن بحل المحاكي.' },
        how: {
          en: ['Series: the same current flows through R1 and through the parallel part, so the resistances add (Req = R1 + R2∥R3).', 'Parallel: R2 and R3 share the same voltage, so their currents add up at the node (KCL) and R2∥R3 is always smaller than the smaller of the two.', 'KVL: around the loop the source voltage equals the voltage across R1 plus the voltage across R2∥R3.', 'Power: every resistor turns V·I into heat, and the source power equals the sum of the resistor powers.'],
          ar: ['التوالي: يمرّ التيار نفسه في R1 وفي الجزء المتوازي، فتُجمع المقاومات (Req = R1 + R2∥R3).', 'التوازي: لـ R2 وR3 الجهد نفسه، فتُجمع تياراتهما عند العقدة (KCL) وتكون R2∥R3 دائماً أصغر من الأصغر بينهما.', 'KVL: حول الحلقة يساوي جهد المصدر جهد R1 زائد جهد R2∥R3.', 'الاستطاعة: تحوّل كل مقاومة V·I إلى حرارة، وتساوي استطاعة المصدر مجموع استطاعات المقاومات.']
        },
        eq: [E('V = R · I', 'Ohm\'s law', 'قانون أوم'), E('ΣI = 0  →  I = I2 + I3', 'KCL at node a', 'KCL عند العقدة a'), E('ΣV = 0  →  Vin = V1 + V(R2∥R3)', 'KVL around the loop', 'KVL حول الحلقة'), E('P = V · I = I² · R = V² / R', 'Electrical power', 'الاستطاعة الكهربائية'), E('Rseries = R1 + R2 + …', 'Series resistance', 'المقاومة على التوالي'), E('1 / Rparallel = 1/R2 + 1/R3', 'Parallel resistance', 'المقاومة على التوازي')],
        tips: {
          en: ['Make R2 = R3: the total current splits equally (I2 = I3 = I/2) and R2∥R3 = R2/2.', 'Raise R3 a lot: its branch current falls towards 0 and R2∥R3 approaches R2 (watch the plot).', 'Double Vin: every voltage and current doubles, but every power is multiplied by 4.', 'Check the KVL, KCL and power lines in the results: they must always hold.'],
          ar: ['اجعل R2 = R3: ينقسم التيار الكلي بالتساوي (I2 = I3 = I/2) وتصبح R2∥R3 = R2/2.', 'ارفع R3 كثيراً: يتجه تيار فرعها نحو 0 وتقترب R2∥R3 من R2 (راقب المنحنى).', 'ضاعف Vin: تتضاعف كل الجهود والتيارات، لكن تتضاعف كل الاستطاعات أربع مرات.', 'تحقق من أسطر KVL وKCL والاستطاعة في النتائج: يجب أن تتحقق دائماً.']
        },
        exercises: [
          { id: 'ex1', ask: 'I', unit: 'A', set: { Vin: 12, R1: 1000, R2: 2000, R3: 2000 },
            q: { en: 'With Vin = 12 V, R1 = 1 kΩ and R2 = R3 = 2 kΩ, what is the total current I?', ar: 'عندما Vin = 12 V وR1 = 1 kΩ وR2 = R3 = 2 kΩ، ما التيار الكلي I؟' },
            hint: { en: 'First find R2∥R3, then Req = R1 + R2∥R3, then I = Vin / Req.', ar: 'أوجد أولاً R2∥R3 ثم Req = R1 + R2∥R3 ثم I = Vin / Req.' } },
          { id: 'ex2', ask: 'I3', unit: 'A', set: { Vin: 20, R1: 1000, R2: 3000, R3: 6000 },
            q: { en: 'With Vin = 20 V, R1 = 1 kΩ, R2 = 3 kΩ and R3 = 6 kΩ, what current flows through R3?', ar: 'عندما Vin = 20 V وR1 = 1 kΩ وR2 = 3 kΩ وR3 = 6 kΩ، ما التيار المار في R3؟' },
            hint: { en: 'Find the voltage across the parallel part with KVL (Vin − I·R1), then I3 = V / R3.', ar: 'أوجد جهد الجزء المتوازي بـ KVL (Vin − I·R1) ثم I3 = V / R3.' } },
          { id: 'ex3', ask: 'Ptot', unit: 'W', set: { Vin: 12, R1: 1000, R2: 1000, R3: 1000 },
            q: { en: 'With Vin = 12 V and R1 = R2 = R3 = 1 kΩ, how much power does the source deliver?', ar: 'عندما Vin = 12 V وR1 = R2 = R3 = 1 kΩ، ما الاستطاعة التي يقدّمها المصدر؟' },
            hint: { en: 'P = Vin · I, with I = Vin / Req.', ar: 'P = Vin · I مع I = Vin / Req.' } }
        ],
        model: { en: 'Ideal resistors and an ideal voltage source. The simulator and the formulas must agree; if they ever differ, a warning is shown.', ar: 'مقاومات ومصدر جهد مثاليان. يجب أن يتطابق حل المحاكي مع المعادلات؛ وإن اختلفا تظهر رسالة تحذير.' }
      }
    },
    'rc-lowpass': {
      status: 'interactive',
      sim: { template: 'rc_lowpass' },
      info: {
        about: { en: 'A resistor in series and a capacitor to ground. Low frequencies pass; above the cutoff the capacitor shorts the signal to ground and the output falls.', ar: 'مقاومة على التسلسل ومكثف نحو الأرض. تمرّ الترددات المنخفضة، وفوق تردد القطع يحوّل المكثف الإشارة إلى الأرض فينخفض الخرج.' },
        how: {
          en: ['At low frequency the capacitor reactance 1/(2πfC) is large, so almost no current flows and Vout ≈ Vin.', 'At the cutoff frequency the reactance equals R: the gain is 0.707 (−3 dB) and the output lags the input by 45°.', 'Above the cutoff the gain falls by 20 dB per decade and the phase approaches −90°.'],
          ar: ['عند التردد المنخفض تكون ممانعة المكثف 1/(2πfC) كبيرة فلا يمرّ تيار تقريباً ويكون Vout ≈ Vin.', 'عند تردد القطع تساوي الممانعة قيمة R: يصبح الربح 0.707 (−3 dB) ويتأخر الخرج عن الدخل بـ 45°.', 'فوق تردد القطع يهبط الربح 20 dB لكل عقد (decade) ويقترب الطور من −90°.']
        },
        eq: [E('fc = 1 / (2π · R · C)', 'Cutoff frequency', 'تردد القطع'), E('|H| = 1 / √(1 + (f / fc)²)', 'Gain', 'الربح'), E('φ = −arctan(f / fc)', 'Phase', 'الطور'), E('τ = R · C', 'Time constant', 'ثابت الزمن')],
        tips: {
          en: ['Set f equal to fc and check that the gain reads about −3 dB and the phase about −45°.', 'Increase C tenfold: fc drops tenfold.'],
          ar: ['اجعل f مساوياً لـ fc وتحقّق أن الربح نحو −3 dB والطور نحو −45°.', 'اجعل C أكبر بعشر مرات: ينخفض fc إلى عُشر قيمته.']
        }
      }
    },
    'rc-highpass': {
      status: 'interactive',
      sim: { template: 'rc_highpass' },
      info: {
        about: { en: 'A capacitor in series and a resistor to ground. The capacitor blocks DC and low frequencies; above the cutoff the signal passes.', ar: 'مكثف على التسلسل ومقاومة نحو الأرض. يحجب المكثف التيار المستمر والترددات المنخفضة، وتمرّ الإشارة فوق تردد القطع.' },
        how: {
          en: ['At low frequency the large reactance of the capacitor blocks the signal, so Vout is small.', 'At the cutoff frequency the gain is 0.707 (−3 dB) and the output leads the input by 45°.', 'Well above the cutoff the capacitor behaves like a wire and Vout ≈ Vin.'],
          ar: ['عند التردد المنخفض تحجب ممانعة المكثف الكبيرة الإشارة فيكون Vout صغيراً.', 'عند تردد القطع يكون الربح 0.707 (−3 dB) ويتقدّم الخرج على الدخل بـ 45°.', 'فوق تردد القطع بكثير يتصرّف المكثف كسلك ويكون Vout ≈ Vin.']
        },
        eq: [E('fc = 1 / (2π · R · C)', 'Cutoff frequency', 'تردد القطع'), E('|H| = (f / fc) / √(1 + (f / fc)²)', 'Gain', 'الربح'), E('φ = arctan(fc / f)', 'Phase', 'الطور'), E('τ = R · C', 'Time constant', 'ثابت الزمن')],
        tips: {
          en: ['Lower f far below fc: the gain falls by 20 dB for every decade.', 'Compare with the low-pass project: same fc, opposite behaviour.'],
          ar: ['اخفض f إلى ما دون fc بكثير: يهبط الربح 20 dB لكل عقد.', 'قارن مع مشروع التمرير المنخفض: fc نفسه وسلوك معاكس.']
        }
      }
    },
    graetz: {
      status: 'interactive',
      sim: { template: 'rectifier_bridge' },
      info: {
        about: { en: 'Four diodes steer both half-cycles of the AC input through the load in the same direction. A smoothing capacitor charges at the peaks and feeds the load in between.', ar: 'تمرّر أربع ثنائيات نصفَي موجة الدخل المتناوب عبر الحِمل في الاتجاه نفسه. يشحن مكثف التنعيم عند القمم ويغذّي الحِمل بين القمم.' },
        how: {
          en: ['Two diodes conduct in each half-cycle, so the output peak is about Vp minus two diode drops.', 'The output pulsates at twice the input frequency, which makes smoothing easier than with a half-wave rectifier.', 'A larger C, or a larger RL (smaller load current), reduces the ripple.'],
          ar: ['تعمل ثنائيتان في كل نصف دورة، فتكون ذروة الخرج تقريباً Vp ناقص هبوطي جهد ثنائيتين.', 'يتذبذب الخرج بتردد يساوي ضعف تردد الدخل، فيكون التنعيم أسهل منه في المقوّم نصف الموجة.', 'يقلّل ازدياد C أو ازدياد RL (تيار حِمل أصغر) من التموّج.']
        },
        eq: [E('Vpeak ≈ Vp − 2 · VD  (VD ≈ 0.6–0.7 V)', 'Output peak', 'ذروة الخرج'), E('f_ripple = 2 · f', 'Ripple frequency', 'تردد التموّج'), E('ΔV ≈ Vpeak / (2 · f · RL · C)', 'Ripple (peak-to-peak), estimate', 'التموّج (قمة-لقمة)، تقدير'), E('Vavg ≈ Vpeak − ΔV / 2', 'Average output', 'متوسط الخرج')],
        tips: {
          en: ['Set C to 0 to see the unsmoothed full-wave output.', 'Reduce RL (a heavier load) and watch the ripple grow.'],
          ar: ['اجعل C يساوي 0 لترى خرج الموجة الكاملة دون تنعيم.', 'اخفض RL (حِمل أثقل) وراقب نمو التموّج.']
        },
        model: { en: 'Diodes use a simple Shockley model; real diode drops and reverse recovery will differ.', ar: 'تستعمل الثنائيات نموذج شوكلي بسيطاً؛ وستختلف الهبوطات الحقيقية وزمن الاسترجاع العكسي.' }
      }
    },
    opamp: {
      status: 'interactive',
      sim: { template: 'opamp_inv' },
      info: {
        about: { en: 'Negative feedback through Rf sets the gain. The inverting input is a virtual ground, so the input current Vin/R1 flows through Rf.', ar: 'تحدد التغذية العكسية عبر Rf الربح. المدخل العاكس أرضٌ افتراضية، فيمرّ تيار الدخل Vin/R1 عبر Rf.' },
        how: {
          en: ['With a high open-loop gain the inverting input stays at about 0 V (virtual ground).', 'The input current Vin/R1 must flow through Rf, so Vout = −Vin · Rf/R1.', 'The output cannot exceed the supply: beyond ±Vsat it clips, and at high frequency the gain falls because the op-amp bandwidth is limited.'],
          ar: ['مع ربح حلقة مفتوحة كبير يبقى المدخل العاكس عند 0 V تقريباً (أرض افتراضية).', 'يجب أن يمرّ تيار الدخل Vin/R1 عبر Rf، فيكون Vout = −Vin · Rf/R1.', 'لا يتجاوز الخرج جهد التغذية: فوق ±Vsat يُقتطع، وعند التردد العالي ينخفض الربح لأن عرض حزمة المكبّر محدود.']
        },
        eq: [E('Vout = −(Rf / R1) · Vin', 'Closed-loop output', 'الخرج في الحلقة المغلقة'), E('G (dB) = 20 · log10(Rf / R1)', 'Gain in decibels', 'الربح بالديسيبل'), E('Zin ≈ R1', 'Input resistance', 'مقاومة الدخل'), E('f_bw ≈ GBW / (1 + Rf / R1)', 'Bandwidth', 'عرض الحزمة')],
        tips: {
          en: ['Raise Vin or Rf until the output clips at ±Vsat.', 'Raise f towards 100 kHz and watch the closed-loop gain roll off.'],
          ar: ['ارفع Vin أو Rf حتى يُقتطع الخرج عند ±Vsat.', 'ارفع f نحو 100 kHz وراقب هبوط ربح الحلقة المغلقة.']
        },
        model: { en: 'Simple op-amp model: finite gain, ±Vsat limits and a one-pole bandwidth (GBW = 1 MHz); no slew rate or offsets.', ar: 'نموذج مبسّط للمكبّر: ربح محدود وحدّا تشبّع ±Vsat وقطب واحد لعرض الحزمة (GBW = 1 MHz)؛ دون معدّل الاستجابة (slew rate) أو الانزياحات.' }
      }
    },
    'vi-control': {
      status: 'interactive',
      sim: { template: 'zener_reg' },
      info: {
        about: { en: 'A series resistor and a zener diode hold the load voltage nearly constant. The zener takes the extra current when the input or the load changes.', ar: 'تُبقي مقاومة تسلسلية وثنائي زينر جهد الحِمل ثابتاً تقريباً. ويمتصّ الزينر التيار الزائد عند تغيّر الدخل أو الحِمل.' },
        how: {
          en: ['Above its breakdown voltage the zener holds Vout near Vz.', 'The series resistor sets the total current: Is = (Vin − Vz) / Rs.', 'The zener carries what the load does not: IZ = Is − IL. If IZ falls to about zero, regulation is lost.'],
          ar: ['فوق جهد الانهيار يُبقي الزينر Vout قرب Vz.', 'تحدد المقاومة التسلسلية التيار الكلي: Is = (Vin − Vz) / Rs.', 'يحمل الزينر ما لا يحمله الحِمل: IZ = Is − IL. وإذا انخفض IZ إلى ما يقارب الصفر ضاع التنظيم.']
        },
        eq: [E('Is = (Vin − Vz) / Rs', 'Current through the series resistor', 'التيار في المقاومة التسلسلية'), E('IL = Vout / RL', 'Load current', 'تيار الحِمل'), E('IZ = Is − IL', 'Zener current', 'تيار الزينر'), E('PZ = Vz · IZ', 'Zener power', 'استطاعة الزينر')],
        tips: {
          en: ['Lower RL until the "Not regulating" warning appears.', 'Look at the Vout-vs-Vin plot: it flattens at Vz once the zener breaks down.'],
          ar: ['اخفض RL حتى يظهر تحذير «لا تنظيم الآن».', 'انظر إلى منحنى Vout بدلالة Vin: يستوي عند Vz بعد انهيار الزينر.']
        },
        model: { en: 'Simplified zener model (breakdown at Vz); real devices differ in dynamic resistance, knee shape and temperature.', ar: 'نموذج مبسّط للزينر (انهيار عند Vz)؛ تختلف الأجهزة الحقيقية في المقاومة الديناميكية وشكل الركبة والحرارة.' }
      }
    },
    bjt: {
      status: 'interactive',
      sim: { template: 'bjt_bias' },
      info: {
        about: { en: 'Voltage-divider bias sets the base voltage so the transistor sits at a stable operating point (Q) in the active region.', ar: 'يحدد استقطاب مقسّم الجهد جهد القاعدة ليستقرّ الترانزستور عند نقطة تشغيل Q ثابتة في المنطقة الفعّالة.' },
        how: {
          en: ['R1 and R2 set the base voltage VB; the emitter sits one VBE (about 0.7 V) below it.', 'The emitter resistor RE gives negative feedback: IE ≈ (VB − VBE) / RE, nearly independent of β.', 'The collector voltage follows from the load line: VCE = Vcc − IC · RC − IE · RE. Near VCE ≈ 0 the transistor saturates; with VBE too low it is cut off.'],
          ar: ['تحدد R1 وR2 جهد القاعدة VB؛ ويكون الباعث دونه بمقدار VBE (نحو 0.7 V).', 'تعطي مقاومة الباعث RE تغذية عكسية: IE ≈ (VB − VBE) / RE، وتكاد لا تتعلق بـ β.', 'يتحدد جهد المجمّع من خط الحِمل: VCE = Vcc − IC · RC − IE · RE. قرب VCE ≈ 0 يدخل الترانزستور الإشباع، وإذا كان VBE منخفضاً جداً يكون في القطع.']
        },
        eq: [E('VB ≈ Vcc · R2 / (R1 + R2)', 'Base voltage (stiff divider)', 'جهد القاعدة (مقسّم صلب)'), E('IE ≈ (VB − VBE) / RE,  IC ≈ IE', 'Emitter and collector current', 'تيارا الباعث والمجمّع'), E('VCE = Vcc − IC · RC − IE · RE', 'Collector-emitter voltage', 'جهد المجمّع-الباعث'), E('IC(sat) = Vcc / (RC + RE)', 'Load-line intercept', 'تقاطع خط الحِمل')],
        tips: {
          en: ['Change β from 50 to 300: with RE in place the Q-point barely moves.', 'Increase RC until VCE drops below 0.25 V and the region changes to saturation.'],
          ar: ['غيّر β من 50 إلى 300: مع وجود RE تكاد نقطة Q لا تتحرك.', 'ارفع RC حتى ينخفض VCE دون 0.25 V فتتحول المنطقة إلى الإشباع.']
        },
        model: { en: 'Simple Ebers–Moll NPN model without the Early effect; the region is classified from VBE and VCE.', ar: 'نموذج إيبرز–مول بسيط للترانزستور NPN دون تأثير إيرلي؛ تُصنَّف المنطقة من VBE وVCE.' }
      }
    },
    triac: {
      status: 'unsupported',
      info: {
        about: { en: 'A gated AC switch: after a gate pulse it conducts in both directions until the current falls below the holding level.', ar: 'مفتاح تيار متناوب بالبوابة: بعد نبضة البوابة يوصل في الاتجاهين حتى ينخفض التيار دون مستوى الإمساك.' },
        missing: { en: 'Not simulated yet. The engine has no thyristor or TRIAC model (gate triggering, latching and holding current, turn-off). The drawing is an illustration only and no results are computed.', ar: 'غير مُحاكى بعد. لا يحتوي المحرّك على نموذج للثايرستور أو التراياك (التفعيل بالبوابة وتيار التثبيت والإمساك والإطفاء). الرسم للتوضيح فقط ولا تُحسب أي نتائج.' },
        eq: [E('Vrms = Vm · √[(π − α + sin(2α) / 2) / (2π)]', 'Reference only: RMS load voltage with phase-angle control α (resistive load)', 'للمرجع فقط: الجهد الفعّال على الحِمل مع التحكم بزاوية الطور α (حِمل مقاومي)')]
      }
    },
    thyristor: {
      status: 'unsupported',
      info: {
        about: { en: 'A one-way gated switch: it turns on with a gate pulse, stays on (latches) while the current is above the holding level, and turns off when the current drops below it.', ar: 'مفتاح أحادي الاتجاه بالبوابة: يعمل بنبضة بوابة، ويبقى موصِلاً (يتثبّت) ما دام التيار فوق مستوى الإمساك، ويُطفأ عندما ينخفض دونه.' },
        missing: { en: 'Not simulated yet. The engine has no thyristor or SCR model (gate triggering, latching and holding current, turn-off). The drawing is an illustration only and no results are computed.', ar: 'غير مُحاكى بعد. لا يحتوي المحرّك على نموذج للثايرستور أو SCR (التفعيل بالبوابة وتيار التثبيت والإمساك والإطفاء). الرسم للتوضيح فقط ولا تُحسب أي نتائج.' },
        eq: [E('Vdc = Vm · (1 + cos α) / (2π)', 'Reference only: average load voltage, half-wave, resistive load, firing angle α', 'للمرجع فقط: متوسط جهد الحِمل، نصف موجة، حِمل مقاومي، زاوية الإطلاق α')]
      }
    }
  };
  window.ER_PROJECTS.forEach(p => { const l = LIB[p.id]; if (l) Object.assign(p, l); });

  /* Friendly parameter names for the library's controls (keys are the parameter ids of the simulation templates). */
  window.ER_PARAM_NAMES = {
    Vin: { en: 'Input voltage', ar: 'جهد الدخل' }, Vp: { en: 'Peak voltage', ar: 'الجهد الأقصى' }, Vcc: { en: 'Supply voltage', ar: 'جهد التغذية' },
    R: { en: 'Resistance', ar: 'المقاومة' }, R1: { en: 'Resistor R1', ar: 'المقاومة R1' }, R2: { en: 'Resistor R2', ar: 'المقاومة R2' },
    Rf: { en: 'Feedback resistor', ar: 'مقاومة التغذية العكسية' }, Rs: { en: 'Series resistor', ar: 'المقاومة التسلسلية' }, RL: { en: 'Load resistance', ar: 'مقاومة الحِمل' },
    RC: { en: 'Collector resistor', ar: 'مقاومة المجمّع' }, RE: { en: 'Emitter resistor', ar: 'مقاومة الباعث' },
    C: { en: 'Capacitance', ar: 'السعة' }, f: { en: 'Frequency', ar: 'التردد' }, Vz: { en: 'Zener voltage', ar: 'جهد زينر' },
    Vsat: { en: 'Saturation voltage', ar: 'جهد التشبّع' }, beta: { en: 'Current gain β', ar: 'ربح التيار β' }
  };
})();
