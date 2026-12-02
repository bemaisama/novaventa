export { drawLine, drawWrap, openDocsPNG, renderCardToPNG } from './exporters/canvas-exporter.js';
export {
  buildCopyScript,
  escapeHtml,
  groupProductsByPerson,
  openFailedReport,
  openHtmlBlobTab,
  openPrintableDoc,
  openSubtotalsTable,
} from './exporters/html-reports.js';
export { toJPEGDataURL } from './image-loader.js';

export function exportBackup(stateData: AppState): void {
  const json = JSON.stringify(stateData, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `novaventa-backup-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 100);
}
