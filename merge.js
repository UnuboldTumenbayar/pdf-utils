const fs = require("fs");
const path = require("path");
const { PDFDocument } = require("pdf-lib");

const PDFS_DIR = path.join(__dirname, "pdfs");
const OUTPUT_DIR = path.join(__dirname, "output");
const OUTPUT_FILE = path.join(OUTPUT_DIR, "merged.pdf");

const SUPPORTED = new Set([".pdf", ".jpg", ".jpeg", ".png"]);

function listInputFiles() {
  return fs
    .readdirSync(PDFS_DIR)
    .filter((file) => SUPPORTED.has(path.extname(file).toLowerCase()))
    .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));
}

async function embedImageAsPage(mergedPdf, bytes, ext) {
  const image =
    ext === ".png"
      ? await mergedPdf.embedPng(bytes)
      : await mergedPdf.embedJpg(bytes);

  const page = mergedPdf.addPage([image.width, image.height]);
  page.drawImage(image, {
    x: 0,
    y: 0,
    width: image.width,
    height: image.height,
  });

  return 1;
}

async function appendPdf(mergedPdf, bytes) {
  const pdf = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const pages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
  pages.forEach((page) => mergedPdf.addPage(page));
  return pdf.getPageCount();
}

async function mergeFiles() {
  if (!fs.existsSync(PDFS_DIR)) {
    console.error(`PDFs directory not found: ${PDFS_DIR}`);
    process.exit(1);
  }

  const files = listInputFiles();

  if (files.length === 0) {
    console.error(`No PDF/JPG/PNG files found in ${PDFS_DIR}`);
    process.exit(1);
  }

  console.log(`Found ${files.length} file(s) to merge:`);
  files.forEach((file, i) => console.log(`  ${i + 1}. ${file}`));

  const mergedPdf = await PDFDocument.create();

  for (const file of files) {
    const filePath = path.join(PDFS_DIR, file);
    const ext = path.extname(file).toLowerCase();
    const bytes = fs.readFileSync(filePath);

    const pageCount =
      ext === ".pdf"
        ? await appendPdf(mergedPdf, bytes)
        : await embedImageAsPage(mergedPdf, bytes, ext);

    console.log(`  Merged: ${file} (${pageCount} page(s))`);
  }

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  const mergedBytes = await mergedPdf.save();
  fs.writeFileSync(OUTPUT_FILE, mergedBytes);

  console.log(`\nDone. Wrote ${mergedPdf.getPageCount()} page(s) to ${OUTPUT_FILE}`);
}

mergeFiles().catch((err) => {
  console.error("Failed to merge files:", err.message);
  process.exit(1);
});
