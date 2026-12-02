export function triggerFileDownload(blob: Blob, fileName: string) {
  const downloadUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = downloadUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(downloadUrl);
}

export function triggerRemoteFileDownload(fileUrl: string, fileName?: string) {
  const link = document.createElement('a');

  // 远端文件下载直接复用浏览器原生 a 标签行为，兼容 TOS 这类已经可直接访问的文件地址。
  link.href = fileUrl;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';

  if (fileName) {
    // 同源或浏览器支持时优先带上文件名，跨域场景即使 download 失效也仍会正常打开远端地址。
    link.download = fileName;
  }

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
