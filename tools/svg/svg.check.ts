// Uji pengoptimal SVG. Jalankan: npm run check:svg
import { eq, throws, finish } from '../formatter/check-util';
import { optimizeSvg, fmtNumber, minifyColor, roundNumbers, svgInfo, encodeUri, toBase64Uri, cssBackground, formatBytes, parseXml } from './lib/svgopt';

const INK = `<?xml version="1.0" encoding="UTF-8" standalone="no"?>
<!-- Created with Inkscape -->
<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd">
<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" xmlns:sodipodi="http://sodipodi.sourceforge.net/DTD/sodipodi-0.dtd" version="1.1" width="100.000px" height="50.000" viewBox="0 0 100.000 50.000" id="svg1">
  <sodipodi:namedview id="base" pagecolor="#ffffff"/>
  <metadata><rdf:RDF><cc:Work/></rdf:RDF></metadata>
  <title>Logo</title>
  <defs>
    <linearGradient id="grad1"><stop offset="0.00000" stop-color="#FF0000"/><stop offset="1" stop-color="rgb(0, 0, 255)"/></linearGradient>
  </defs>
  <g inkscape:label="Layer 1" id="layer1">
    <g>
      <rect id="unused" x="10.123456" y="0.500000" width="30" height="20.0" fill="url(#grad1)" style="fill-opacity: 0.50000; stroke: #AABBCC"/>
      <path d="M 10.00000,20.123456 L 30.5,40.00 Z" stroke="#ffffff" inkscape:connector-curvature="0"/>
    </g>
  </g>
</svg>
`;
const r = optimizeSvg(INK);
eq('hasil Inkscape', r.svg, '<svg xmlns="http://www.w3.org/2000/svg" width="100px" height="50" viewBox="0 0 100 50"><title>Logo</title><defs><linearGradient id="grad1"><stop offset="0" stop-color="#f00"/><stop offset="1" stop-color="#00f"/></linearGradient></defs><rect x="10.123" y=".5" width="30" height="20" fill="url(#grad1)" style="fill-opacity:.5;stroke:#abc"/><path d="M 10,20.123 L 30.5,40 Z" stroke="#fff"/></svg>');
eq('ukuran mengecil', r.after < r.before / 2, true);
eq('tanpa peringatan', r.warnings, []);
eq('hapus title/desc', optimizeSvg(INK, { removeTitleDesc: true }).svg.includes('<title>'), false);
eq('id dipertahankan bila opsi mati', optimizeSvg(INK, { removeUnusedIds: false }).svg.includes('id="unused"'), true);
eq('responsif membuang width/height', optimizeSvg(INK, { responsive: true }).svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 50"'), true);
eq('komentar dipertahankan bila diminta', optimizeSvg('<svg><!-- hi --><g id="a"/></svg>', { removeComments: false }).svg, '<svg><!-- hi --></svg>');
eq('presisi 1', optimizeSvg('<svg viewBox="0 0 10 10"><path d="M1.26 2.34 L3.456 4.5"/></svg>', { precision: 1 }).svg, '<svg viewBox="0 0 10 10"><path d="M1.3 2.3 L3.5 4.5"/></svg>');
eq('flag arc tidak rusak', optimizeSvg('<svg><path d="M0 0a1 1 0 011 1"/></svg>').svg, '<svg><path d="M0 0a1 1 0 011 1"/></svg>');
eq('grup tanpa atribut dilebur', optimizeSvg('<svg><g><g><circle r="1.0"/></g></g></svg>').svg, '<svg><circle r="1"/></svg>');
eq('grup berisi atribut tetap', optimizeSvg('<svg><g fill="red"><circle r="1"/></g></svg>').svg, '<svg><g fill="red"><circle r="1"/></g></svg>');
eq('collapseGroups mati', optimizeSvg('<svg><g><circle r="1"/></g></svg>', { collapseGroups: false }).svg, '<svg><g><circle r="1"/></g></svg>');
eq('spasi di <text> dijaga', optimizeSvg('<svg><text x="1"> halo  <tspan>dunia</tspan> </text></svg>').svg, '<svg><text x="1"> halo  <tspan>dunia</tspan> </text></svg>');
eq('id dirujuk href tetap', optimizeSvg('<svg xmlns:xlink="http://www.w3.org/1999/xlink"><path id="p" d="M0 0"/><use xlink:href="#p"/></svg>').svg.includes('id="p"'), true);
eq('id dirujuk style tetap', optimizeSvg('<svg><style>.a{fill:red} #k{stroke:blue}</style><rect id="k"/></svg>').svg.includes('id="k"'), true);
eq('style dirapatkan', optimizeSvg('<svg><style>\n  .a { fill : #FF0000 ; }\n  /* x */\n</style></svg>').svg, '<svg><style>.a{fill:#FF0000}</style></svg>');
eq('self-closing dari pasangan kosong', optimizeSvg('<svg><path d="M0 0"></path></svg>').svg, '<svg><path d="M0 0"/></svg>');
eq('atribut kutip tunggal', optimizeSvg("<svg><rect fill='#FFFFFF' width='10.50'/></svg>").svg, '<svg><rect fill="#fff" width="10.5"/></svg>');
eq('entitas & tidak digandakan', optimizeSvg('<svg><text>a &amp; b &lt; c</text></svg>').svg, '<svg><text>a &amp; b &lt; c</text></svg>');
const w = optimizeSvg('<svg onload="x()"><script>alert(1)</script><a href="https://x.dev"><foreignObject/></a></svg>');
eq('peringatan keamanan', w.warnings.map((x) => x.code).sort(), ['events', 'externalRef', 'foreignObject', 'script'].sort());
const w2 = optimizeSvg('<svg onload="x()"><script>alert(1)</script></svg>', { removeScripts: true });
eq('removeScripts membuang script & handler', [w2.svg.includes('script'), w2.svg.includes('onload')], [false, false]);
throws('bukan svg', () => optimizeSvg('<div/>'), /Bukan SVG/);
throws('kosong', () => optimizeSvg('  '), /Masukkan/);
throws('tag tak ditutup', () => optimizeSvg('<svg><g></svg>'), /tidak valid|belum ditutup/);
throws('dua akar', () => optimizeSvg('<svg/><svg/>'), /tepat satu/);
eq('fmtNumber', [fmtNumber('0.50', 3), fmtNumber('-0.0001', 3), fmtNumber('12.3456', 2), fmtNumber('10', 3), fmtNumber('1e-7', 3), fmtNumber('5.000', 3)], ['.5', '0', '12.35', '10', '0', '5']);
eq('roundNumbers transform', roundNumbers('translate(10.12345, -0.5) rotate(45.0)', 2), 'translate(10.12, -.5) rotate(45)');
eq('minifyColor', ['#AABBCC', '#112233', 'rgb(255,0,0)', '#F00', 'red', '#12345678'].map(minifyColor), ['#abc', '#123', '#f00', '#f00', 'red', '#12345678']);
eq('svgInfo', svgInfo('<svg width="24px" height="12" viewBox="0 0 24 12"><g><path/></g></svg>'), { width: 24, height: 12, viewBox: '0 0 24 12', elements: 2 });
eq('svgInfo rusak', svgInfo('<svg>'), null);
eq('data uri ringkas', encodeUri('<svg a="b#c">100%</svg>'), "data:image/svg+xml,%3Csvg a='b%23c'%3E100%25%3C/svg%3E");
eq('base64', toBase64Uri('<svg/>'), 'data:image/svg+xml;base64,PHN2Zy8+');
eq('css background', cssBackground('<svg/>'), 'background-image: url("data:image/svg+xml,%3Csvg/%3E");');
eq('formatBytes', [formatBytes(512), formatBytes(2048), formatBytes(20480)], ['512 B', '2.00 KB', '20.0 KB']);
eq('parse CDATA', parseXml('<svg><style><![CDATA[a{b:c}]]></style></svg>').length, 1);
finish();
