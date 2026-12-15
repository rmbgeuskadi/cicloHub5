const NOMINATIM = 'https://nominatim.openstreetmap.org';
const porId = (id) => document.getElementById(id);
const CAMPOS = ['nombre', 'direccion', 'latitud', 'longitud', 'capacidad'];

let maxAnclajes = null;
let estaciones = [];
let errores = {}; // campo -> clave del texto de error

const pantalla = iniciarIdioma(
  {
    es: {
      lang: 'es',
      pagina: 'Estaciones · CicloHub',
      idioma: 'Idioma',
      navPanel: 'Mi panel',
      navEstaciones: 'Estaciones',
      navBicicletas: 'Bicicletas',
      titulo: 'Registrar estación',
      intro: 'Escribe la dirección y búscala en el mapa, o pulsa el mapa para situar la estación.',
      nombre: 'Nombre',
      direccion: 'Dirección',
      buscar: 'Buscar en el mapa',
      latitud: 'Latitud',
      longitud: 'Longitud',
      capacidad: 'Número de anclajes',
      maxPlan: 'Máximo según tu plan:',
      guardar: 'Registrar estación',
      mapa: 'Mapa',
      ayudaMapa:
        'Con el teclado, puedes escribir las coordenadas en los campos de latitud y longitud.',
      lista: 'Mis estaciones',
      sinEstaciones: 'Todavía no has registrado ninguna.',
      anclajes: 'anclajes',
      errNombre: 'Escribe el nombre de la estación.',
      errDireccion: 'Escribe la dirección.',
      errSinValidar: 'Pulsa «Buscar en el mapa» para comprobar la dirección.',
      errLatitud: 'La latitud debe estar entre -90 y 90.',
      errLongitud: 'La longitud debe estar entre -180 y 180.',
      errCapacidad: 'Indica un número entero de anclajes, desde 1.',
      errCapacidadPlan: 'Tu plan no permite tantos anclajes.',
      validada: 'Dirección localizada en el mapa.',
      buscando: 'Buscando…',
      noEncontrada: 'No se ha encontrado esa dirección. Prueba con otra o pulsa el mapa.',
      servicioMapas: 'El servicio de mapas no responde. Inténtalo de nuevo en unos segundos.',
      creada: 'Estación registrada.',
      invalida: 'Revisa los datos: el servidor los ha rechazado.',
      repetida: 'Ya tienes una estación con ese nombre.',
      sinPlan: 'Todavía no está definido el Plan Básico.',
      fallo: 'No se ha podido conectar con el servidor.',
    },
    en: {
      lang: 'en',
      pagina: 'Stations · CicloHub',
      idioma: 'Language',
      navPanel: 'My dashboard',
      navEstaciones: 'Stations',
      navBicicletas: 'Bikes',
      titulo: 'Register a station',
      intro:
        'Type the address and search for it on the map, or click the map to place the station.',
      nombre: 'Name',
      direccion: 'Address',
      buscar: 'Search on the map',
      latitud: 'Latitude',
      longitud: 'Longitude',
      capacidad: 'Number of docks',
      maxPlan: 'Maximum on your plan:',
      guardar: 'Register station',
      mapa: 'Map',
      ayudaMapa:
        'With the keyboard, you can type the coordinates in the latitude and longitude fields.',
      lista: 'My stations',
      sinEstaciones: "You haven't registered any yet.",
      anclajes: 'docks',
      errNombre: 'Enter the station name.',
      errDireccion: 'Enter the address.',
      errSinValidar: 'Press “Search on the map” to check the address.',
      errLatitud: 'Latitude must be between -90 and 90.',
      errLongitud: 'Longitude must be between -180 and 180.',
      errCapacidad: 'Enter a whole number of docks, from 1.',
      errCapacidadPlan: 'Your plan does not allow that many docks.',
      validada: 'Address found on the map.',
      buscando: 'Searching…',
      noEncontrada: 'That address was not found. Try another one or click the map.',
      servicioMapas: 'The map service is not responding. Try again in a few seconds.',
      creada: 'Station registered.',
      invalida: 'Check the data: the server rejected it.',
      repetida: 'You already have a station with that name.',
      sinPlan: 'The Basic Plan has not been defined yet.',
      fallo: 'Could not connect to the server.',
    },
  },
  repintar,
);

// --- Mapa ---------------------------------------------------------------
const mapa = L.map('mapa').setView([40.2, -3.7], 5);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19,
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
}).addTo(mapa);
let marcador = null;
let direccionValida = false;
let consulta = 0; // descarta respuestas de consultas antiguas

function situar(latitud, longitud, zoom) {
  if (marcador) marcador.setLatLng([latitud, longitud]);
  else marcador = L.marker([latitud, longitud], { keyboard: false }).addTo(mapa);
  mapa.setView([latitud, longitud], zoom ?? Math.max(mapa.getZoom(), 16));
}

function ponerCoordenadas(latitud, longitud) {
  porId('latitud').value = redondear(latitud);
  porId('longitud').value = redondear(longitud);
  limpiarError('latitud');
  limpiarError('longitud');
}

const redondear = (n) => Math.round(n * 1e6) / 1e6;

// --- Servicio de mapas (Nominatim): se llama solo cuando la persona lo pide ---
async function geocodificar(direccion) {
  const url = `${NOMINATIM}/search?format=jsonv2&limit=1&accept-language=${pantalla.texto('lang')}&q=${encodeURIComponent(direccion)}`;
  const respuesta = await fetch(url);
  if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
  const [primero] = await respuesta.json();
  return primero ? { latitud: Number(primero.lat), longitud: Number(primero.lon) } : null;
}

async function direccionDe(latitud, longitud) {
  const url = `${NOMINATIM}/reverse?format=jsonv2&accept-language=${pantalla.texto('lang')}&lat=${latitud}&lon=${longitud}`;
  const respuesta = await fetch(url);
  if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
  const datos = await respuesta.json();
  return datos.display_name ? String(datos.display_name).slice(0, 200) : null;
}

function estadoDireccion(clave) {
  porId('estado-direccion').dataset.estado = clave;
  porId('estado-direccion').textContent = clave ? pantalla.texto(clave) : '';
}

async function buscar() {
  const direccion = porId('direccion').value.trim();
  if (!direccion) return ponerError('direccion', 'errDireccion');
  const esta = ++consulta;
  estadoDireccion('buscando');
  try {
    const sitio = await geocodificar(direccion);
    if (esta !== consulta) return;
    if (!sitio) return fallarDireccion('noEncontrada');
    ponerCoordenadas(sitio.latitud, sitio.longitud);
    situar(sitio.latitud, sitio.longitud);
    validarDireccion();
  } catch {
    if (esta === consulta) fallarDireccion('servicioMapas');
  }
}

// Desde un punto del mapa o de las coordenadas escritas se obtiene la dirección.
async function desdeCoordenadas(latitud, longitud) {
  ponerCoordenadas(latitud, longitud);
  situar(latitud, longitud);
  const esta = ++consulta;
  estadoDireccion('buscando');
  try {
    const direccion = await direccionDe(latitud, longitud);
    if (esta !== consulta) return;
    if (!direccion) return fallarDireccion('noEncontrada');
    porId('direccion').value = direccion;
    limpiarError('direccion');
    validarDireccion();
  } catch {
    if (esta === consulta) fallarDireccion('servicioMapas');
  }
}

function validarDireccion() {
  direccionValida = true;
  limpiarError('direccion');
  estadoDireccion('validada');
}

function fallarDireccion(clave) {
  direccionValida = false;
  estadoDireccion('');
  ponerError('direccion', clave);
}

mapa.on('click', (evento) => desdeCoordenadas(evento.latlng.lat, evento.latlng.lng));
porId('buscar').addEventListener('click', buscar);
porId('direccion').addEventListener('input', () => {
  direccionValida = false;
  estadoDireccion('');
});
for (const campo of ['latitud', 'longitud']) {
  porId(campo).addEventListener('change', () => {
    const latitud = leerNumero('latitud');
    const longitud = leerNumero('longitud');
    if (entre(latitud, -90, 90) && entre(longitud, -180, 180)) desdeCoordenadas(latitud, longitud);
  });
}

// --- Formulario ---------------------------------------------------------
const leerNumero = (id) => (porId(id).value.trim() === '' ? NaN : Number(porId(id).value));
const entre = (n, minimo, maximo) => Number.isFinite(n) && n >= minimo && n <= maximo;

function ponerError(campo, clave) {
  errores[campo] = clave;
  pintarError(campo);
}

function limpiarError(campo) {
  delete errores[campo];
  pintarError(campo);
}

function pintarError(campo) {
  const clave = errores[campo];
  porId(`error-${campo}`).textContent = clave ? pantalla.texto(clave) : '';
  if (clave) porId(campo).setAttribute('aria-invalid', 'true');
  else porId(campo).removeAttribute('aria-invalid');
}

function validar() {
  errores = {};
  if (!porId('nombre').value.trim()) errores.nombre = 'errNombre';
  if (!porId('direccion').value.trim()) errores.direccion = 'errDireccion';
  else if (!direccionValida) errores.direccion = 'errSinValidar';
  if (!entre(leerNumero('latitud'), -90, 90)) errores.latitud = 'errLatitud';
  if (!entre(leerNumero('longitud'), -180, 180)) errores.longitud = 'errLongitud';
  const capacidad = leerNumero('capacidad');
  if (!Number.isInteger(capacidad) || capacidad < 1) errores.capacidad = 'errCapacidad';
  else if (maxAnclajes !== null && capacidad > maxAnclajes) errores.capacidad = 'errCapacidadPlan';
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
    const respuesta = await fetch('estaciones', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        nombre: porId('nombre').value.trim(),
        direccion: porId('direccion').value.trim(),
        latitud: leerNumero('latitud'),
        longitud: leerNumero('longitud'),
        capacidad: leerNumero('capacidad'),
      }),
    });
    if (respuesta.status === 401) return location.replace('acceso.html');
    if (!respuesta.ok) {
      return pantalla.avisar(
        { 400: 'invalida', 404: 'sinPlan', 409: 'repetida' }[respuesta.status] ?? 'fallo',
      );
    }
    pantalla.avisar('creada');
    porId('formulario').reset();
    direccionValida = false;
    estadoDireccion('');
    if (marcador) marcador.remove();
    marcador = null;
    await cargarLista();
  } catch {
    pantalla.avisar('fallo');
  }
});

// --- Datos del gestor y lista -------------------------------------------
function repintar() {
  porId('ayuda-capacidad').textContent =
    maxAnclajes === null ? '' : `${pantalla.texto('maxPlan')} ${maxAnclajes}`;
  estadoDireccion(porId('estado-direccion').dataset.estado ?? '');
  CAMPOS.forEach(pintarError);
  pintarLista();
}

function pintarLista() {
  porId('sin-estaciones').hidden = estaciones.length > 0;
  const lista = porId('lista');
  lista.replaceChildren(
    ...estaciones.map((estacion) => {
      const elemento = document.createElement('li');
      const nombre = document.createElement('strong');
      nombre.textContent = estacion.nombre;
      elemento.append(
        nombre,
        `${estacion.direccion} · ${estacion.capacidad} ${pantalla.texto('anclajes')}`,
      );
      return elemento;
    }),
  );
}

async function cargarLista() {
  const respuesta = await fetch('estaciones');
  if (respuesta.status === 401) return location.replace('acceso.html');
  if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
  estaciones = await respuesta.json();
  pintarLista();
}

async function iniciar() {
  try {
    const perfil = await fetch('sesion');
    if (perfil.status === 401) return location.replace('acceso.html');
    if (!perfil.ok) throw new Error(`HTTP ${perfil.status}`);
    maxAnclajes = (await perfil.json()).limites.maxAnclajesPorEstacion;
    porId('capacidad').max = String(maxAnclajes);
    repintar();
    await cargarLista();
  } catch {
    pantalla.avisar('fallo');
  }
}

iniciar();
