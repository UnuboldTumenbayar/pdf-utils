const fs = require("fs");
const path = require("path");
const { PDFDocument } = require("pdf-lib");

const PDFS_DIR = path.join(__dirname, "pdfs");
const OUTPUT_DIR = path.join(__dirname, "output");
const OUTPUT_FILE = path.join(OUTPUT_DIR, "merged.pdf");

async function mergePdfs() {
  if (!fs.existsSync(PDFS_DIR)) {
    console.error(`PDFs directory not found: ${PDFS_DIR}`);
    process.exit(1);
  }

  const pdfFiles = fs
    .readdirSync(PDFS_DIR)
    .filter((file) => file.toLowerCase().endsWith(".pdf"))
    .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));

  if (pdfFiles.length === 0) {
    console.error(`No PDF files found in ${PDFS_DIR}`);
    process.exit(1);
  }

  console.log(`Found ${pdfFiles.length} PDF(s) to merge:`);
  pdfFiles.forEach((file, i) => console.log(`  ${i + 1}. ${file}`));

  const mergedPdf = await PDFDocument.create();

  for (const file of pdfFiles) {
    const filePath = path.join(PDFS_DIR, file);
    const bytes = fs.readFileSync(filePath);
    const pdf = await PDFDocument.load(bytes, { ignoreEncryption: true });
    const pages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
    pages.forEach((page) => mergedPdf.addPage(page));
    console.log(`  Merged: ${file} (${pdf.getPageCount()} page(s))`);
  }

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  const mergedBytes = await mergedPdf.save();
  fs.writeFileSync(OUTPUT_FILE, mergedBytes);

  console.log(`\nDone. Wrote ${mergedPdf.getPageCount()} page(s) to ${OUTPUT_FILE}`);
}

mergePdfs().catch((err) => {
  console.error("Failed to merge PDFs:", err.message);
  process.exit(1);
});
