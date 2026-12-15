const pantalla = iniciarIdioma({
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
  },
});

async function cargar() {
  try {
    const respuesta = await fetch('sesion');
    if (respuesta.status === 401) return location.replace('acceso.html');
    if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
    const { nombre, nif, email, limites } = await respuesta.json();
    for (const [id, valor] of Object.entries({ nombre, nif, email, ...limites })) {
      document.getElementById(id).textContent = valor;
    }
  } catch {
    pantalla.avisar('fallo');
  }
}

cargar();
