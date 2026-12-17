// Tabel dengan bahasa visual HeroUI (kelas .table__* dari @heroui/styles).

export function DataTable({ className = '', children, ...props }) {
  return (
    <div className="table-root table-root--secondary">
      <div className="table__scroll-container">
        <table className={`table__content ${className}`} {...props}>
          {children}
        </table>
      </div>
    </div>
  );
}

export function THead({ className = '', children, ...props }) {
  return (
    <thead className={`table__header ${className}`} {...props}>
      {children}
    </thead>
  );
}

export function TBody({ className = '', children, ...props }) {
  return (
    <tbody className={`table__body ${className}`} {...props}>
      {children}
    </tbody>
  );
}

export function TRow({ className = '', children, ...props }) {
  return (
    <tr className={`table__row ${className}`} {...props}>
      {children}
    </tr>
  );
}

export function TCol({ className = '', children, ...props }) {
  return (
    <th className={`table__column ${className}`} {...props}>
      {children}
    </th>
  );
}

export function TCell({ className = '', children, ...props }) {
  return (
    <td className={`table__cell ${className}`} {...props}>
      {children}
    </td>
  );
}
