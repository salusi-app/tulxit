import type { SelectHTMLAttributes } from 'react';

/** <select> native (tetap aksesibel) dengan panah dan gaya seragam; gaya ada di globals.css (.sel). */
export default function Sel(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <span className="sel-wrap"><select {...props} className="sel" /></span>;
}
