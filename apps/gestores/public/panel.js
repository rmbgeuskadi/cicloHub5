let codigos = [];

const pantalla = iniciarIdioma(
  {
    es: {
      pagina: 'Mi panel · CicloHub',
      idioma: 'Idioma',
      navPanel: 'Mi panel',
      navEstaciones: 'Estaciones',
      navBicicletas: 'Bicicletas',
      titulo: 'Mi panel',
      datos: 'Mi organismo y mi plan',
      nif: 'NIF/CIF',
      email: 'Correo electrónico',
      maxEstaciones: 'Máximo de estaciones',
      maxAnclajesPorEstacion: 'Máximo de anclajes por estación',
      maxBicicletas: 'Máximo de bicicletas',
      fallo: 'No se han podido cargar los datos.',
      codigos: 'Códigos de activación',
      ayudaCodigos:
        'Genera un código y dáselo al usuario para que se registre. Solo sirve una vez.',
      generar: 'Generar código',
      sinCodigos: 'Todavía no has generado ninguno.',
      ACTIVO: 'Activo',
      USADO: 'Usado',
      generado: 'Código generado.',
      falloGenerar: 'No se ha podido generar el código. Inténtalo de nuevo.',
    },
    en: {
      pagina: 'My dashboard · CicloHub',
      idioma: 'Language',
      navPanel: 'My dashboard',
      navEstaciones: 'Stations',
      navBicicletas: 'Bikes',
      titulo: 'My dashboard',
      datos: 'My organisation and plan',
      nif: 'Tax ID (NIF/CIF)',
      email: 'Email',
      maxEstaciones: 'Maximum number of stations',
      maxAnclajesPorEstacion: 'Maximum docks per station',
      maxBicicletas: 'Maximum number of bikes',
      fallo: 'Your data could not be loaded.',
      codigos: 'Activation codes',
      ayudaCodigos:
        'Generate a code and give it to the user so they can sign up. It works only once.',
      generar: 'Generate code',
      sinCodigos: "You haven't generated any yet.",
      ACTIVO: 'Active',
      USADO: 'Used',
      generado: 'Code generated.',
      falloGenerar: 'The code could not be generated. Try again.',
    },
  },
  pintarCodigos,
);

async function cargar() {
  try {
    const respuesta = await fetch('sesion');
    if (respuesta.status === 401) return location.replace('acceso.html');
    if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
    const { nombre, nif, email, limites } = await respuesta.json();
    for (const [id, valor] of Object.entries({ nombre, nif, email, ...limites })) {
      document.getElementById(id).textContent = valor;
    }
    await cargarCodigos();
  } catch {
    pantalla.avisar('fallo');
  }
}

// --- Códigos de activación ----------------------------------------------
async function cargarCodigos() {
  const respuesta = await fetch('codigos-activacion');
  if (respuesta.status === 401) return location.replace('acceso.html');
  if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
  codigos = await respuesta.json();
  pintarCodigos();
}

function pintarCodigos() {
  document.getElementById('sin-codigos').hidden = codigos.length > 0;
  document.getElementById('lista').replaceChildren(
    ...codigos.map(({ codigo, estado, creadoEn }) => {
      const elemento = document.createElement('li');
      const texto = document.createElement('strong');
      texto.textContent = codigo;
      const fecha = new Date(creadoEn).toLocaleDateString(document.documentElement.lang);
      elemento.append(texto, ` ${pantalla.texto(estado)} · ${fecha}`);
      return elemento;
    }),
  );
}

const boton = document.getElementById('generar');
boton.addEventListener('click', async () => {
  pantalla.avisar('');
  boton.disabled = true; // evita generar dos códigos con un doble clic
  try {
    const respuesta = await fetch('codigos-activacion', { method: 'POST' });
    if (respuesta.status === 401) return location.replace('acceso.html');
    if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
    codigos = [await respuesta.json(), ...codigos];
    pintarCodigos();
    pantalla.avisar('generado');
  } catch {
    pantalla.avisar('falloGenerar');
  } finally {
    boton.disabled = false;
  }
});

cargar();
