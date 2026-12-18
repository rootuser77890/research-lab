# Research Lab

Run `node websites/preview.mjs` from the repository root, then visit http://localhost:3000/. Use Ctrl+C to stop the server. Restart it after editing either server module.

## Explore the library

1. Choose Add → Subject, then New topic. Frame the topic as a question.
2. Open that topic and add a source. Paste a public URL, enter text or attach a PDF. Write a takeaway before saving.
3. Add a note. Use **bold**, *italic*, lists, quotes or headings. Expand TL;DR to add exactly three points or leave it empty.
4. Choose a saved source, enter any quoted words and insert a citation at the cursor. Use the note picker to link another idea.
5. Apply the same tag to topics or cards in different subjects. Shared tags reveals those overlaps.
6. In Canvas, drag card handles. Select Connect on two cards to toggle a solid line. Dashed lines come from references in the text.
7. Press / to search the current view. Random Dive picks a saved link or note from across the library.

## Link a private PDF

Upload your PDF to a private folder in Google Drive. Choose Share → Copy link with General access set to Restricted. In Research Lab, choose Add → Google Drive file, select a topic, paste the link and enter a title and takeaway. Save and choose Open in Google Drive while signed in to the account that has access.

The app skips title and icon lookups for Drive links. Only the file lives in Drive. Cards and notes stay in this browser, and library exports include the links. Keep exports private.

## Storage and hosting

The app stores records in localStorage and PDF attachments in IndexedDB. Each browser and site address has a separate library. Export library downloads JSON without the PDF files. Keep copies of PDFs separately. Clearing site data removes local records. Previous Quick Notes are copied into Earlier notes when initializing a library.

The local metadata helper requests public HTTPS pages for titles and icons. Enter only links you are happy to request. GitHub Pages serves the three static files in websites/lab. It cannot run the helper, so the browser tries direct lookup there. Some sites block this and the title defaults to the hostname. You can always edit it.
