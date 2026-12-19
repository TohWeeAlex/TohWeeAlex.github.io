// Sortable port table (Firewall page).
// Click a column heading to sort the table by that column, and click it again
// to reverse the order. Numbers sort by value (53 before 443) and text sorts
// A to Z, ignoring case.

const portTableCollator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

function sortTable(column) {
  const body = document.getElementById("port-table").tBodies[0];
  // The first row holds the column headings, so it stays where it is.
  const rows = Array.from(body.rows).slice(1);
  const cell = (row) => row.cells[column].textContent.trim();
  const ascending = (a, b) => portTableCollator.compare(cell(a), cell(b));

  const alreadyAscending = rows.every((row, i) => i === 0 || ascending(rows[i - 1], row) <= 0);
  rows.sort(alreadyAscending ? (a, b) => ascending(b, a) : ascending);
  body.append(...rows);
}
