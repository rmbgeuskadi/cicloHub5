const TEXTOS = {
  es: {
    pagina: 'Alta de gestor · CicloHub',
    idioma: 'Idioma',
    navPlan: 'Plan Básico',
    navGestores: 'Gestores',
    titulo: 'Alta de gestor',
    intro: 'El gestor se crea con el Plan Básico y recibe un correo para crear su contraseña.',
    nombre: 'Nombre del organismo',
    nif: 'NIF/CIF',
    email: 'Correo electrónico',
    guardar: 'Dar de alta',
    lista: 'Gestores dados de alta',
    sinGestores: 'Todavía no hay ninguno.',
    errorNombre: 'Escribe el nombre del organismo.',
    errorNif: 'Escribe un NIF o CIF válido, por ejemplo P3003000C.',
    errorEmail: 'Escribe un correo válido.',
    exito: 'Gestor dado de alta. Se le ha enviado el correo.',
    sinCorreo: 'Gestor dado de alta, pero no se ha podido enviar el correo.',
    duplicado: 'Ya existe un gestor con ese NIF/CIF o correo.',
    sinPlan: 'Antes hay que definir el Plan Básico.',
    revisa: 'Revisa los campos marcados.',
    fallo: 'No se ha podido conectar con el servidor.',
  },
  en: {
    pagina: 'Register manager · CicloHub',
    idioma: 'Language',
    navPlan: 'Basic Plan',
    navGestores: 'Managers',
    titulo: 'Register manager',
    intro: 'The manager is created with the Basic Plan and gets an email to set a password.',
    nombre: 'Organisation name',
    nif: 'Tax ID (NIF/CIF)',
    email: 'Email',
    guardar: 'Register',
    lista: 'Registered managers',
    sinGestores: 'None yet.',
    errorNombre: 'Enter the organisation name.',
    errorNif: 'Enter a valid NIF or CIF, for example P3003000C.',
    errorEmail: 'Enter a valid email.',
    exito: 'Manager registered. The email has been sent.',
    sinCorreo: 'Manager registered, but the email could not be sent.',
    duplicado: 'A manager with that tax ID or email already exists.',
    sinPlan: 'Define the Basic Plan first.',
    revisa: 'Check the highlighted fields.',
    fallo: 'Could not connect to the server.',
  },
};

const ERRORES = {
  nombre: 'errorNombre',
  nif: 'errorNif',
  email: 'errorEmail',
};
const CAMPOS = Object.keys(ERRORES);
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
    porId(`error-${campo}`).textContent = mal ? textos[ERRORES[campo]] : '';
  }
  porId('aviso').textContent = aviso ? textos[aviso] : '';
}

// Misma comprobación que hace el servidor, para señalar el campo erróneo.
function comprobar({ nombre, nif, email }) {
  const cif = nif.replace(/[\s-]/g, '').toUpperCase();
  erroneos.clear();
  if (!nombre.trim()) erroneos.add('nombre');
  if (!/^(\d{8}[A-Z]|[XYZ]\d{7}[A-Z]|[ABCDEFGHJNPQRSUVW]\d{7}[0-9A-J])$/.test(cif)) {
    erroneos.add('nif');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) erroneos.add('email');
}

async function cargar() {
  try {
    const respuesta = await fetch('gestores');
    if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
    const gestores = await respuesta.json();
    porId('sin-gestores').hidden = gestores.length > 0;
    porId('lista').replaceChildren(
      ...gestores.map(({ nombre, nif, email }) => {
        const elemento = document.createElement('li');
        const titulo = document.createElement('strong');
        titulo.textContent = nombre;
        elemento.append(titulo, `${nif} · ${email}`);
        return elemento;
      }),
    );
  } catch {
    aviso = 'fallo';
  }
  pintar();
}

async function guardar(evento) {
  evento.preventDefault();
  const datos = Object.fromEntries(CAMPOS.map((campo) => [campo, porId(campo).value]));
  comprobar(datos);
  if (erroneos.size > 0) {
    aviso = 'revisa';
    pintar();
    porId([...erroneos][0]).focus();
    return;
  }
  try {
    const respuesta = await fetch('gestores', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(datos),
    });
    if (respuesta.ok) {
      porId('formulario').reset();
      aviso = (await respuesta.json()).correoEnviado ? 'exito' : 'sinCorreo';
      await cargar();
      return;
    }
    aviso = { 404: 'sinPlan', 409: 'duplicado' }[respuesta.status] ?? 'fallo';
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
