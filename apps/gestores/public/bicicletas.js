const porId = (id) => document.getElementById(id);
const CAMPOS = ['codigo', 'modelo', 'fechaAlta'];
const CODIGO = /^[A-Za-z0-9._-]{1,30}$/;

let bicicletas = [];
let errores = {}; // campo -> clave del texto de error

const TEXTOS = {
  es: {
    pagina: 'Bicicletas · CicloHub',
    idioma: 'Idioma',
    navPanel: 'Mi panel',
    navEstaciones: 'Estaciones',
    navBicicletas: 'Bicicletas',
    titulo: 'Registrar bicicleta',
    intro: 'Cada bicicleta se da de alta como disponible.',
    codigo: 'Código identificativo',
    ayudaCodigo: 'Letras, números, puntos y guiones. Debe ser único.',
    modelo: 'Modelo',
    fechaAlta: 'Fecha de alta',
    guardar: 'Registrar bicicleta',
    lista: 'Mi flota',
    sinBicicletas: 'Todavía no has registrado ninguna.',
    altaEl: 'Alta',
    estado_DISPONIBLE: 'Disponible',
    errCodigo: 'Usa de 1 a 30 letras, números, puntos o guiones, sin espacios.',
    errModelo: 'Escribe el modelo (hasta 100 caracteres).',
    errFecha: 'Indica una fecha válida que no sea futura.',
    creada: 'Bicicleta registrada como disponible.',
    invalida: 'Revisa los datos: el servidor los ha rechazado.',
    repetida: 'Ya tienes una bicicleta con ese código.',
    fallo: 'No se ha podido conectar con el servidor.',
  },
  en: {
    pagina: 'Bikes · CicloHub',
    idioma: 'Language',
    navPanel: 'My dashboard',
    navEstaciones: 'Stations',
    navBicicletas: 'Bikes',
    titulo: 'Register a bike',
    intro: 'Every bike is registered as available.',
    codigo: 'Identification code',
    ayudaCodigo: 'Letters, numbers, dots and hyphens. It must be unique.',
    modelo: 'Model',
    fechaAlta: 'Registration date',
    guardar: 'Register bike',
    lista: 'My fleet',
    sinBicicletas: "You haven't registered any yet.",
    altaEl: 'Registered',
    estado_DISPONIBLE: 'Available',
    errCodigo: 'Use 1 to 30 letters, numbers, dots or hyphens, with no spaces.',
    errModelo: 'Enter the model (up to 100 characters).',
    errFecha: 'Enter a valid date that is not in the future.',
    creada: 'Bike registered as available.',
    invalida: 'Check the data: the server rejected it.',
    repetida: 'You already have a bike with that code.',
    fallo: 'Could not connect to the server.',
  },
};
const pantalla = iniciarIdioma(TEXTOS);

// El idioma vigente lo deja escrito idioma.js en la propia página.
const idioma = () => (document.documentElement.lang === 'en' ? 'en' : 'es');
const textoDe = (clave) => TEXTOS[idioma()][clave];

function hoy() {
  const ahora = new Date();
  const mes = String(ahora.getMonth() + 1).padStart(2, '0');
  const dia = String(ahora.getDate()).padStart(2, '0');
  return `${ahora.getFullYear()}-${mes}-${dia}`;
}

function ponerError(campo, clave) {
  errores[campo] = clave;
  pintarError(campo);
}

function pintarError(campo) {
  const clave = errores[campo];
  porId(`error-${campo}`).textContent = clave ? textoDe(clave) : '';
  if (clave) porId(campo).setAttribute('aria-invalid', 'true');
  else porId(campo).removeAttribute('aria-invalid');
}

function validar() {
  errores = {};
  if (!CODIGO.test(porId('codigo').value.trim())) errores.codigo = 'errCodigo';
  const modelo = porId('modelo').value.trim();
  if (!modelo || modelo.length > 100) errores.modelo = 'errModelo';
  const fecha = porId('fechaAlta').value;
  if (!fecha || fecha > hoy()) errores.fechaAlta = 'errFecha';
  CAMPOS.forEach(pintarError);
  const primero = CAMPOS.find((campo) => errores[campo]);
  if (primero) porId(primero).focus();
  return !primero;
}

porId('formulario').addEventListener('submit', async (evento) => {
  evento.preventDefault();
  pantalla.avisar('');
  if (!validar()) return;
  try {
    const respuesta = await fetch('bicicletas', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        codigo: porId('codigo').value.trim(),
        modelo: porId('modelo').value.trim(),
        fechaAlta: porId('fechaAlta').value,
      }),
    });
    if (respuesta.status === 401) return location.replace('acceso.html');
    if (respuesta.status === 409) {
      pantalla.avisar('repetida');
      return ponerError('codigo', 'repetida');
    }
    if (!respuesta.ok) return pantalla.avisar(respuesta.status === 400 ? 'invalida' : 'fallo');
    pantalla.avisar('creada');
    porId('formulario').reset();
    porId('fechaAlta').value = hoy();
    await cargarLista();
  } catch {
    pantalla.avisar('fallo');
  }
});

// --- Lista ----------------------------------------------------------------
function pintarLista() {
  porId('sin-bicicletas').hidden = bicicletas.length > 0;
  const formato = new Intl.DateTimeFormat(idioma(), { dateStyle: 'medium', timeZone: 'UTC' });
  porId('lista').replaceChildren(
    ...bicicletas.map((bicicleta) => {
      const elemento = document.createElement('li');
      const codigo = document.createElement('strong');
      codigo.textContent = bicicleta.codigo;
      const fecha = formato.format(new Date(`${bicicleta.fechaAlta}T00:00:00Z`));
      elemento.append(
        codigo,
        `${bicicleta.modelo} · ${textoDe(`estado_${bicicleta.estado}`)} · ${textoDe('altaEl')} ${fecha}`,
      );
      return elemento;
    }),
  );
}

async function cargarLista() {
  const respuesta = await fetch('bicicletas');
  if (respuesta.status === 401) return location.replace('acceso.html');
  if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
  bicicletas = await respuesta.json();
  pintarLista();
}

// Al cambiar de idioma se vuelven a escribir los textos que no son fijos.
porId('idioma').addEventListener('change', () => {
  CAMPOS.forEach(pintarError);
  pintarLista();
});

porId('fechaAlta').value = hoy();
porId('fechaAlta').max = hoy();
cargarLista().catch(() => pantalla.avisar('fallo'));
