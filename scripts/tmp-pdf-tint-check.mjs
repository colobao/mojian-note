import { buildPdfPrintStyles } from "../src/shared/export/pdf-print-styles.js"
import { resolvePdfPage } from "../src/shared/export/pdf-document.js"
const page = resolvePdfPage({ paperTint: true, paperTintColor: "#fbf5e8", marginPreset: "custom", margins: { top: 20, right: 25, bottom: 20, left: 25 }, pageSize: "A4" })
const css = buildPdfPrintStyles(page)
console.log(/html, body \{ background: #fbf5e8 !important; \}/.test(css), /@page \{ size: 210mm 297mm; margin: 20mm 25mm 20mm 25mm/.test(css))
const off = buildPdfPrintStyles(resolvePdfPage({ paperTint: false }))
console.log(!/fbf5e8/.test(off), /size: 210mm 297mm/.test(off))
