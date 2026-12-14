const TEXTOS = {
  es: {
    pagina: 'Crear contraseña · CicloHub',
    idioma: 'Idioma',
    irAcceso: 'Iniciar sesión',
    titulo: 'Crea tu contraseña',
    intro: 'Elige una contraseña segura.',
    longitud: 'Al menos 12 caracteres',
    mayuscula: 'Una letra mayúscula',
    minuscula: 'Una letra minúscula',
    numero: 'Un número',
    simbolo: 'Un símbolo, por ejemplo - ! ?',
    password: 'Contraseña',
    repetida: 'Repite la contraseña',
    guardar: 'Guardar contraseña',
    insegura: 'La contraseña no cumple todos los requisitos.',
    distintas: 'Las contraseñas no coinciden.',
    exito: 'Contraseña creada. Ya puedes cerrar esta página.',
    enlace: 'El enlace no es válido o ha caducado.',
    fallo: 'No se ha podido conectar con el servidor.',
  },
  en: {
    pagina: 'Create password · CicloHub',
    idioma: 'Language',
    irAcceso: 'Sign in',
    titulo: 'Create your password',
    intro: 'Choose a strong password.',
    longitud: 'At least 12 characters',
    mayuscula: 'One uppercase letter',
    minuscula: 'One lowercase letter',
    numero: 'One number',
    simbolo: 'One symbol, for example - ! ?',
    password: 'Password',
    repetida: 'Repeat the password',
    guardar: 'Save password',
    insegura: 'The password does not meet all the requirements.',
    distintas: 'The passwords do not match.',
    exito: 'Password created. You can close this page.',
    enlace: 'The link is not valid or has expired.',
    fallo: 'Could not connect to the server.',
  },
};

const porId = (id) => document.getElementById(id);

// Los mismos requisitos que comprueba el servidor.
const REQUISITOS = {
  longitud: /.{12,}/,
  mayuscula: /\p{Lu}/u,
  minuscula: /\p{Ll}/u,
  numero: /\d/,
  simbolo: /[^\p{L}\p{N}]/u,
};

function marcarRequisitos() {
  const password = porId('password').value;
  for (const [nombre, patron] of Object.entries(REQUISITOS)) {
    porId(`req-${nombre}`).classList.toggle('cumplido', patron.test(password));
  }
}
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
  const valida =
    Object.values(REQUISITOS).every((patron) => patron.test(password)) &&
    new TextEncoder().encode(password).length <= 72;
  if (!valida) return 'insegura';
  if (password !== porId('repetida').value) return 'distintas';
  try {
    const respuesta = await fetch('gestores/password', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ token: location.hash.slice(1), password }),
    });
    if (respuesta.status === 204) {
      porId('formulario').hidden = true;
      porId('ir-acceso').hidden = false;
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
porId('password').addEventListener('input', marcarRequisitos);
porId('formulario').addEventListener('submit', async (evento) => {
  evento.preventDefault();
  aviso = await enviar();
  pintar();
});
pintar();
