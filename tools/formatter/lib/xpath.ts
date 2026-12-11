// XPath memakai mesin bawaan browser (DOMParser + document.evaluate). Hanya berjalan di browser.
export interface XPathResult2 { kind: string; items: string[] }

export function runXPath(xml: string, expr: string): XPathResult2 {
  if (!expr.trim()) throw new Error('Ekspresi XPath masih kosong.');
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  const bad = doc.getElementsByTagName('parsererror')[0];
  if (bad) throw new Error(`XML tidak valid: ${(bad.textContent ?? '').trim().split('\n')[0]}`);
  let res: XPathResult;
  try { res = doc.evaluate(expr, doc, null, XPathResult.ANY_TYPE, null); }
  catch (e) { throw new Error(`XPath tidak valid: ${e instanceof Error ? e.message.split('\n')[0] : e}. Bila XML memakai xmlns bawaan, pakai local-name(), mis. //*[local-name()="item"].`); }
  const ser = new XMLSerializer();
  switch (res.resultType) {
    case XPathResult.NUMBER_TYPE: return { kind: 'angka', items: [String(res.numberValue)] };
    case XPathResult.STRING_TYPE: return { kind: 'teks', items: [res.stringValue] };
    case XPathResult.BOOLEAN_TYPE: return { kind: 'boolean', items: [String(res.booleanValue)] };
    default: {
      const items: string[] = [];
      for (let n = res.iterateNext(); n; n = res.iterateNext()) {
        if (n.nodeType === Node.ELEMENT_NODE) items.push(ser.serializeToString(n));
        else if (n.nodeType === Node.ATTRIBUTE_NODE) items.push(`${(n as Attr).name}="${(n as Attr).value}"`);
        else items.push(n.textContent ?? '');
      }
      return { kind: 'node', items };
    }
  }
}
