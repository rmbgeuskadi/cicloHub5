// Traducción común: cada pantalla declara sus TEXTOS y llama a iniciarIdioma.
function iniciarIdioma(textos, alCambiar = () => {}) {
  const selector = document.getElementById('idioma');
  let idioma = navigator.language.startsWith('en') ? 'en' : 'es';
  try {
    const elegido = localStorage.getItem('idioma');
    if (elegido in textos) idioma = elegido;
  } catch {
    // Sin almacenamiento local se usa el idioma del navegador.
  }
  let aviso = '';

  function pintar() {
    document.documentElement.lang = idioma;
    document.title = textos[idioma].pagina;
    selector.value = idioma;
    for (const elemento of document.querySelectorAll('[data-t]')) {
      elemento.textContent = textos[idioma][elemento.dataset.t];
    }
    document.getElementById('aviso').textContent = aviso ? textos[idioma][aviso] : '';
  }

  selector.addEventListener('change', () => {
    idioma = selector.value;
    try {
      localStorage.setItem('idioma', idioma);
    } catch {
      // No es imprescindible.
    }
    pintar();
    alCambiar();
  });
  pintar();

  return {
    texto: (clave) => textos[idioma][clave],
    avisar(clave) {
      aviso = clave;
      pintar();
    },
  };
}
