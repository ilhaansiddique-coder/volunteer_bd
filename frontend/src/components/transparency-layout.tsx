import type { ReactNode } from 'react';

export function TransparencyHeader({ title, subtitle, eyebrow }: { title: string; subtitle?: string; eyebrow?: string }) {
  return <header className="transparency-hero">
    <div className="transparency-shell">
      {eyebrow && <p className="transparency-eyebrow">{eyebrow}</p>}
      <h1>{title}</h1>
      {subtitle && <p className="transparency-subtitle">{subtitle}</p>}
    </div>
  </header>;
}

export function TransparencyTable({ headings, rows }: {
  headings: string[];
  rows: { id: string; cells: ReactNode[] }[];
}) {
  return <div className="transparency-table-wrap">
    <table className="transparency-table">
      <thead><tr>{headings.map((heading) => <th key={heading} scope="col">{heading}</th>)}</tr></thead>
      <tbody>{rows.map((row) => <tr key={row.id}>{row.cells.map((cell, index) =>
        <td key={index} data-label={headings[index]}><div className="transparency-cell">{cell}</div></td>
      )}</tr>)}</tbody>
    </table>
  </div>;
}
