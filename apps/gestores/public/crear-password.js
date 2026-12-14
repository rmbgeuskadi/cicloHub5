const TEXTOS = {
  es: {
    pagina: 'Crear contraseña · CicloHub',
    idioma: 'Idioma',
    titulo: 'Crea tu contraseña',
    intro: 'Debe tener entre 8 y 72 caracteres.',
    password: 'Contraseña',
    repetida: 'Repite la contraseña',
    guardar: 'Guardar contraseña',
    corta: 'La contraseña debe tener entre 8 y 72 caracteres.',
    distintas: 'Las contraseñas no coinciden.',
    exito: 'Contraseña creada. Ya puedes cerrar esta página.',
    enlace: 'El enlace no es válido o ha caducado.',
    fallo: 'No se ha podido conectar con el servidor.',
  },
  en: {
    pagina: 'Create password · CicloHub',
    idioma: 'Language',
    titulo: 'Create your password',
    intro: 'It must be between 8 and 72 characters long.',
    password: 'Password',
    repetida: 'Repeat the password',
    guardar: 'Save password',
    corta: 'The password must be between 8 and 72 characters long.',
    distintas: 'The passwords do not match.',
    exito: 'Password created. You can close this page.',
    enlace: 'The link is not valid or has expired.',
    fallo: 'Could not connect to the server.',
  },
};

const porId = (id) => document.getElementById(id);
let idioma = navigator.language.startsWith('en') ? 'en' : 'es';
let aviso = location.hash.length > 1 ? '' : 'enlace';

function pintar() {
  const textos = TEXTOS[idioma];
  document.documentElement.lang = idioma;
  document.title = textos.pagina;
  porId('idioma').value = idioma;
  for (const elemento of document.querySelectorAll('[data-t]')) {
    elemento.textContent = textos[elemento.dataset.t];
  }
  porId('aviso').textContent = aviso ? textos[aviso] : '';
}

async function enviar() {
  const password = porId('password').value;
  if (password.length < 8 || new TextEncoder().encode(password).length > 72) return 'corta';
  if (password !== porId('repetida').value) return 'distintas';
  try {
    const respuesta = await fetch('gestores/password', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ token: location.hash.slice(1), password }),
    });
    if (respuesta.status === 204) {
      porId('formulario').hidden = true;
      return 'exito';
    }
    return respuesta.status === 400 ? 'enlace' : 'fallo';
  } catch {
    return 'fallo';
  }
}

porId('idioma').addEventListener('change', (evento) => {
  idioma = evento.target.value;
  pintar();
});
porId('formulario').addEventListener('submit', async (evento) => {
  evento.preventDefault();
  aviso = await enviar();
  pintar();
});
pintar();
