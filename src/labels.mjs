/** Format visible course labels without changing paths or heading anchors. */
export function courseLabel(text) {
  return text.replace(/^(\d+(?:-\d+)?)(?=\p{Script=Han})/u, '$1 ')
    .replace(/\((\d+(?:\.\d+)?h)\)$/i, '（$1）');
}
