import type { ReactNode } from "react";
import { shouldStackTable } from "./tableLayout";

export function ContentTable({
  stacked,
  children,
  label,
}: {
  stacked?: boolean;
  children: ReactNode;
  label?: string;
}) {
  return (
    <div className="lf-table-frame overflow-x-auto">
      <table
        aria-label={label}
        data-stack={stacked || undefined}
        className="lf-table w-full border-separate border-spacing-0 rounded-md border border-[var(--lf-border)] bg-[var(--lf-surface)] text-[var(--lf-text)] overflow-hidden"
      >
        {children}
      </table>
    </div>
  );
}

export function TableCellContent({
  label,
  children,
}: {
  label?: string;
  children: ReactNode;
}) {
  return (
    <>
      {label && (
        <span className="lf-cell-label" aria-hidden="true">
          {label}
        </span>
      )}
      <span className="lf-cell-text">{children}</span>
    </>
  );
}

export function TeachingTable({
  headers,
  rows,
}: {
  headers: string[];
  rows: string[][];
}) {
  const stacked = shouldStackTable(headers);

  return (
    <ContentTable label="语法接续" stacked={stacked}>
      <thead>
        <tr>
          {headers.map((header, column) => (
            <th
              key={column}
              scope="col"
              className="text-left"
            >
              {header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, index) => (
          <tr
            key={index}
            className="transition-colors hover:bg-[var(--lf-surface-hover)]/60"
          >
            <th
              scope="row"
              className="text-left font-semibold text-[var(--lf-text)] align-top"
            >
              <TableCellContent label={stacked ? headers[0] : undefined}>
                <span lang="ja">{row[0]}</span>
              </TableCellContent>
            </th>
            {row.slice(1).map((value, cell) => (
              <td
                  key={cell}
                  className="text-left align-top border-l border-[var(--lf-border)]"
                >
                <TableCellContent
                  label={stacked ? headers[cell + 1] : undefined}
                >
                  <span lang="ja">{value}</span>
                </TableCellContent>
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </ContentTable>
  );
}
