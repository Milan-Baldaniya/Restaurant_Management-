# The QR standee: one printed design for every table

Every table of every restaurant gets the same printed card, the Restonu **QR standee**: the owner's Canva template (a header "restonu x <the restaurant>", the Gujarati
headline "ભૂખ લાગી છે? / સ્કેન કરો અને મેનુ જુઓ!", an orange frame around the QR code, a yellow plate with the table's name, a checker band), redrawn in code. It is **4 x 6 inches** (portrait), the size most QR stands take.
What changes from table to table: the QR code (that table's own V2 link, `?menu=v2&table=N&t=<secret>`) and the **name on the yellow plate**. What changes from restaurant to
restaurant: the **restaurant mark in the header** (below).

## Where it lives

| What | File |
|---|---|
| The drawing (one pure function, `standeeSvg`), the name rules, the QR path | `src/components/admin/venue/standee.ts` |
| SVG and PNG files (logo and fonts written into them) | `src/components/admin/venue/standeeFiles.ts` |
| The Tables page card (preview, Edit name, SVG, PNG, Print, Rotate, Delete) | `TableQrCard.tsx`, `TablesAdminPage.tsx` |
| The name dialog (live preview, 24 characters) | `TableNameDialog.tsx` |
| The print pages (one standee per 4 x 6 inch page, the named page `standee`) | `QrPrintSheet.tsx`, `src/styles/print.css` |
| The name, stored | `public.tables.label` (text, at most 24 characters in the screens, 40 in the table); `tables_set_label(p_restaurant, p_number, p_label)`; `app.table_json` returns it (`supabase/migrations/20261208120000_table_label.sql`) |
| The restaurant's logo for the header (measured for the screen, read as data for a file) | `venueLogo.ts` |
| Fonts (Oswald Bold, Montserrat Medium, Baloo Bhai 2 Gujarati; SIL OFL) | `public/fonts/standee/` (declared in `src/styles/print.css`, written into the SVG/PNG files) |

## Rules

- **Size.** The drawing is 1200 x 1800 units (2:3). The PNG is 1200 x 1800 px = 4 x 6 inches at 300 dpi; the SVG carries `width="4in" height="6in"`; the print page is `@page standee { size: 4in 6in; margin: 0 }`, one standee per page. Another paper in the browser's print dialog still works but scales the card.
- **The name.** Empty prints `TABLE NO.01` (the number, two digits; the parcel counter prints `PARCEL`). An owner's own name ("Garden 2", "Family room", Hindi or Gujarati text) is printed in capitals, shrinks when it is long, and is squeezed only past 62 units of type. It changes nothing else: the table number, the link and the secret stay.
- **The header: "restonu x <the restaurant>".** One row, centred on the card, drawn by `headerRow`: the Restonu logo, a heavy "x", and the restaurant. **No box** is drawn
  (the Canva template has a dashed placeholder there). The restaurant is shown as its **logo when the logo is a wide mark** (at least 1.7 times wider than tall, so it
  reads beside the Restonu logo and carries the name), **otherwise as its name**: one line in the largest size that fits, or two or three lines (split at the spaces that
  make them most even) when that gives bigger letters; only an unbreakable very long word is squeezed sideways, and a name is cut at 60 characters. Latin letters are
  drawn in capitals in Oswald, Gujarati names in Baloo Bhai 2. A squarish round logo gives way to the name (a small mark would not say the restaurant's name). With no
  restaurant given the row is just the Restonu logo. The logo is measured in the browser first (`useVenueLogo`), so for a moment after the Tables page opens a card shows
  the name; a download reads the logo as data and falls back to the name if it cannot be read.
- **The QR code.** Error correction M, black (`#000000`) on white, a quiet zone of 4 modules on every side (the standard), drawn as one path. Rotating a table's secret changes the code on the card (print it again).
- **The artwork is fixed.** The colours (cream, orange, yellow, black) are the template's own and do not follow the restaurant's colour or the admin's theme: a printed standee is paper. The Restonu mark uses the active full-logo asset from the India-timezone seasonal brand helper (Christmas artwork through 10 January, regular logo afterwards); the flower, the smiley, the sparkles and the coil are drawn in code (own vector shapes, not Canva's stickers), so there is nothing to license.
- **The language of the card.** The headline is Gujarati, as in the template ("ભૂખ લાગી છે?" = "Hungry?", "સ્કેન કરો અને મેનુ જુઓ!" = "Scan and see the menu!"), set in Baloo Bhai 2
  ExtraBold and Medium; the plate and the web address are English. The labels in the admin (buttons, dialog) are in English, Hindi and Gujarati. The web address printed is
  `www.restonu.in` (the live domain; the Canva sketch shows .com).

## Checked

Rendered in Chrome at three names (default, a long one, Gujarati); the QR decodes from the render (OpenCV); the downloaded PNG shows the embedded fonts and the logo; `tests/unit/standee.test.mjs`, the Tables tests of `tests/e2e/admin-venue.spec.ts` (laptop, mobile and tablet, with axe and 44 px targets in English, Hindi and Gujarati), `tests/db/tenancy.test.mjs` (the function: manager yes, cook no, other restaurant no, 24 characters).

**Not checked:** a real printer (the print dialog's paper choice and the margins of the printer) and a real phone scanning a printed card. Print one and scan it before ordering stands.
