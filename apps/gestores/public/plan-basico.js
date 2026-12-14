const TEXTOS = {
  es: {
    pagina: 'Plan Básico · CicloHub',
    idioma: 'Idioma',
    navPlan: 'Plan Básico',
    navGestores: 'Gestores',
    titulo: 'Plan Básico',
    intro: 'Define los límites que tendrán los gestores con este plan.',
    maxEstaciones: 'Máximo de estaciones',
    maxAnclajesPorEstacion: 'Máximo de anclajes por estación',
    maxBicicletas: 'Máximo de bicicletas',
    guardar: 'Guardar plan',
    guardado: 'Plan guardado',
    sinPlan: 'Todavía no está definido.',
    campoNoValido: 'Escribe un número entero mayor que 0.',
    exito: 'Plan guardado correctamente.',
    revisa: 'Revisa los campos marcados.',
    fallo: 'No se ha podido conectar con el servidor.',
  },
  en: {
    pagina: 'Basic Plan · CicloHub',
    idioma: 'Language',
    navPlan: 'Basic Plan',
    navGestores: 'Managers',
    titulo: 'Basic Plan',
    intro: 'Set the limits for managers subscribed to this plan.',
    maxEstaciones: 'Maximum number of stations',
    maxAnclajesPorEstacion: 'Maximum docks per station',
    maxBicicletas: 'Maximum number of bikes',
    guardar: 'Save plan',
    guardado: 'Saved plan',
    sinPlan: 'Not defined yet.',
    campoNoValido: 'Enter a whole number greater than 0.',
    exito: 'Plan saved.',
    revisa: 'Check the highlighted fields.',
    fallo: 'Could not connect to the server.',
  },
};

const CAMPOS = ['maxEstaciones', 'maxAnclajesPorEstacion', 'maxBicicletas'];
const porId = (id) => document.getElementById(id);

let idioma = idiomaInicial();
let aviso = '';
const erroneos = new Set();

// El idioma elegido se recuerda al cambiar de pantalla.
function idiomaInicial() {
  try {
    const elegido = localStorage.getItem('idioma');
    if (elegido in TEXTOS) return elegido;
  } catch {
    // Sin almacenamiento local se usa el idioma del navegador.
  }
  return navigator.language.startsWith('en') ? 'en' : 'es';
}

function recordarIdioma() {
  try {
    localStorage.setItem('idioma', idioma);
  } catch {
    // No es imprescindible.
  }
}

function pintar() {
  const textos = TEXTOS[idioma];
  document.documentElement.lang = idioma;
  document.title = textos.pagina;
  porId('idioma').value = idioma;
  for (const elemento of document.querySelectorAll('[data-t]')) {
    elemento.textContent = textos[elemento.dataset.t];
  }
  for (const campo of CAMPOS) {
    const mal = erroneos.has(campo);
    porId(campo).setAttribute('aria-invalid', String(mal));
    porId(`error-${campo}`).textContent = mal ? textos.campoNoValido : '';
  }
  porId('aviso').textContent = aviso ? textos[aviso] : '';
}

function mostrarPlan(plan) {
  for (const campo of CAMPOS) {
    porId(campo).value = plan[campo];
    porId(`ver-${campo}`).textContent = plan[campo];
  }
  porId('plan').hidden = false;
  porId('sin-plan').hidden = true;
}

async function cargar() {
  try {
    const respuesta = await fetch('planes/basico');
    if (respuesta.ok) mostrarPlan(await respuesta.json());
    else if (respuesta.status !== 404) aviso = 'fallo';
  } catch {
    aviso = 'fallo';
  }
  pintar();
}

async function guardar(evento) {
  evento.preventDefault();
  const limites = Object.fromEntries(CAMPOS.map((campo) => [campo, Number(porId(campo).value)]));
  erroneos.clear();
  for (const campo of CAMPOS) {
    if (!Number.isInteger(limites[campo]) || limites[campo] <= 0) erroneos.add(campo);
  }
  if (erroneos.size > 0) {
    aviso = 'revisa';
    pintar();
    porId([...erroneos][0]).focus();
    return;
  }
  try {
    const respuesta = await fetch('planes/basico', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(limites),
    });
    if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
    mostrarPlan(await respuesta.json());
    aviso = 'exito';
  } catch {
    aviso = 'fallo';
  }
  pintar();
}

porId('idioma').addEventListener('change', (evento) => {
  idioma = evento.target.value;
  recordarIdioma();
  pintar();
});
porId('formulario').addEventListener('submit', guardar);
pintar();
cargar();
