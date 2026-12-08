/** Resume un User-Agent en texto legible, p. ej. "Chrome 131 · Windows". El UA completo queda disponible en el tooltip. */
export function describirNavegador(userAgent: string | null | undefined): string {
  const ua = (userAgent ?? '').trim();
  if (!ua || ua === 'unknown') return 'Desconocido';

  const version = (re: RegExp) => ua.match(re)?.[1]?.split('.')[0];
  let navegador = 'Otro';
  if (/Edg(e|A|iOS)?\//.test(ua)) navegador = `Edge ${version(/Edg(?:e|A|iOS)?\/([\d.]+)/) ?? ''}`;
  else if (/OPR\/|Opera/.test(ua)) navegador = `Opera ${version(/OPR\/([\d.]+)/) ?? ''}`;
  else if (/Firefox\/|FxiOS\//.test(ua)) navegador = `Firefox ${version(/(?:Firefox|FxiOS)\/([\d.]+)/) ?? ''}`;
  else if (/Chrome\/|CriOS\//.test(ua)) navegador = `Chrome ${version(/(?:Chrome|CriOS)\/([\d.]+)/) ?? ''}`;
  else if (/Safari\//.test(ua) && /Version\//.test(ua)) navegador = `Safari ${version(/Version\/([\d.]+)/) ?? ''}`;
  else if (/curl\//i.test(ua)) navegador = 'curl';
  else if (/PostmanRuntime/i.test(ua)) navegador = 'Postman';

  let sistema = '';
  if (/Windows/.test(ua)) sistema = 'Windows';
  else if (/Android/.test(ua)) sistema = 'Android';
  else if (/iPhone|iPad|iPod/.test(ua)) sistema = 'iOS';
  else if (/Mac OS X|Macintosh/.test(ua)) sistema = 'macOS';
  else if (/CrOS/.test(ua)) sistema = 'ChromeOS';
  else if (/Linux/.test(ua)) sistema = 'Linux';

  return [navegador.trim(), sistema].filter(Boolean).join(' · ');
}
