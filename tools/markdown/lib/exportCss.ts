// CSS mandiri untuk berkas HTML hasil ekspor (juga dipakai untuk cetak PDF).
export const EXPORT_CSS = `
:root{color-scheme:light}
body{margin:0;background:#fff;color:#1d2330;font:16px/1.7 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
main{max-width:820px;margin:0 auto;padding:32px 24px 64px;overflow-wrap:anywhere}
h1,h2,h3,h4{line-height:1.3;margin:1.4em 0 .5em}
h1{font-size:1.9em;border-bottom:1px solid #e3e6ec;padding-bottom:.3em}
h2{font-size:1.5em;border-bottom:1px solid #e3e6ec;padding-bottom:.25em}
a{color:#3069e0}
code{font:.9em ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;background:#f1f3f7;padding:2px 6px;border-radius:6px}
pre{background:#f1f3f7;padding:12px 14px;border-radius:10px;overflow:auto}
pre code{background:none;padding:0}
blockquote{margin:1em 0;padding:0 1em;border-left:4px solid #e3e6ec;color:#5d667a}
table{border-collapse:collapse;margin:1em 0}
th,td{border:1px solid #e3e6ec;padding:6px 12px;text-align:left}
th{background:#f7f8fa}
img,svg{max-width:100%;height:auto}
ul.contains-task-list{list-style:none;padding-left:4px}
.md-toc{border:1px solid #e3e6ec;border-radius:10px;padding:8px 14px;background:#f7f8fa}
.md-toc ul{list-style:none;padding-left:0;margin:4px 0}
.md-front{border-collapse:collapse;font-size:14px}
.md-front td:first-child{font-weight:600;background:#f7f8fa}
.mermaid-box{text-align:center;overflow:auto}
.footnotes{font-size:.9em;color:#5d667a;border-top:1px solid #e3e6ec;margin-top:2em}
.hljs-comment,.hljs-quote{color:#6a737d}.hljs-keyword,.hljs-literal{color:#d73a49}.hljs-string,.hljs-attr{color:#0a7a4b}
.hljs-number,.hljs-built_in,.hljs-type{color:#b45309}.hljs-title,.hljs-function{color:#6f42c1}
@media print{main{max-width:none;padding:0}pre{white-space:pre-wrap}a{color:inherit}}
`;
export const KATEX_CSS_URL = 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css';
