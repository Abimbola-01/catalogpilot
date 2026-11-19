# Sample output

These files show what a finished job looks like. They were produced by `npm run sample` from the **synthetic** file
`sample-data/messy-gadgets.csv`. The products, prices, stock and warranty terms are invented and must not be used as real product facts.

| File | What it is |
| --- | --- |
| `messy-gadgets/catalogpilot-catalogue.csv` | The customer's original columns exactly as uploaded, followed by `cp_` columns (status, approved text, checks, tidied values). |
| `messy-gadgets/catalogpilot-validation-report.csv` | A row-by-row list of what was found, most important first. |
| `messy-gadgets/delivery-note.txt` | The message that goes to the customer with the two files. The store name and feedback link are examples. |
| `BEFORE_AFTER.md` | A readable before-and-after of the product names and what needed a decision. |

Open the CSV files in Excel, Numbers or Google Sheets. They are saved so the naira sign displays correctly.
