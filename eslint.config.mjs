// Vérificateur de code (lancé par build.sh si ESLint est installé) : attrape les fonctions/variables inexistantes,
// les clés en double, etc. avant qu’elles ne cassent l’appli chez un utilisateur.
export default [{
  files: ['**/*.js'],
  languageOptions: { ecmaVersion: 2022, sourceType: 'script', globals: { Node: 'readonly',
    window: 'readonly', document: 'readonly', navigator: 'readonly', location: 'readonly', localStorage: 'readonly', sessionStorage: 'readonly', indexedDB: 'readonly', console: 'readonly',
    setTimeout: 'readonly', clearTimeout: 'readonly', setInterval: 'readonly', clearInterval: 'readonly', requestAnimationFrame: 'readonly', cancelAnimationFrame: 'readonly', performance: 'readonly',
    fetch: 'readonly', URL: 'readonly', URLSearchParams: 'readonly', Blob: 'readonly', File: 'readonly', FileReader: 'readonly', Image: 'readonly', Audio: 'readonly', AudioContext: 'readonly', webkitAudioContext: 'readonly',
    SpeechSynthesisUtterance: 'readonly', MediaRecorder: 'readonly', speechSynthesis: 'readonly', crypto: 'readonly', TextEncoder: 'readonly', TextDecoder: 'readonly', atob: 'readonly', btoa: 'readonly', alert: 'readonly', confirm: 'readonly', prompt: 'readonly',
    getComputedStyle: 'readonly', innerWidth: 'readonly', innerHeight: 'readonly', scrollX: 'readonly', scrollY: 'readonly', matchMedia: 'readonly', addEventListener: 'readonly', removeEventListener: 'readonly', history: 'readonly', screen: 'readonly',
    Notification: 'readonly', DOMParser: 'readonly', XMLSerializer: 'readonly', MutationObserver: 'readonly', IntersectionObserver: 'readonly', ResizeObserver: 'readonly', Worker: 'readonly', ClipboardItem: 'readonly', DataView: 'readonly',
    CompressionStream: 'readonly', DecompressionStream: 'readonly', Response: 'readonly', Request: 'readonly', Headers: 'readonly', FormData: 'readonly', AbortController: 'readonly', BroadcastChannel: 'readonly', caches: 'readonly',
    Element: 'readonly', HTMLElement: 'readonly', HTMLCanvasElement: 'readonly', CustomEvent: 'readonly', Event: 'readonly', PointerEvent: 'readonly', KeyboardEvent: 'readonly', ImageData: 'readonly', OffscreenCanvas: 'readonly', Path2D: 'readonly', createImageBitmap: 'readonly',
    devicePixelRatio: 'readonly', visualViewport: 'readonly', origin: 'readonly', self: 'readonly', globalThis: 'readonly', queueMicrotask: 'readonly', structuredClone: 'readonly', Intl: 'readonly', WebAssembly: 'readonly', NDEFReader: 'readonly', SpeechRecognition: 'readonly', webkitSpeechRecognition: 'readonly',
    // bibliothèques chargées à la demande
    qrcode: 'readonly', jsQR: 'readonly', maplibregl: 'readonly', mlcontour: 'readonly', jspdf: 'readonly', Tesseract: 'readonly', Chart: 'readonly',
  } },
  rules: { 'no-undef': 'error', 'no-dupe-keys': 'error', 'no-redeclare': 'error', 'no-const-assign': 'error', 'no-func-assign': 'error', 'no-dupe-else-if': 'error', 'use-isnan': 'error', 'valid-typeof': 'error', 'no-unsafe-negation': 'error', 'no-unreachable': 'warn', 'no-self-assign': 'warn' },
}];
