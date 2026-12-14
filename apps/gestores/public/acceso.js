const pantalla = iniciarIdioma({
  es: {
    pagina: 'Iniciar sesión · CicloHub',
    idioma: 'Idioma',
    titulo: 'Iniciar sesión',
    intro: 'Acceso para organismos gestores.',
    email: 'Correo electrónico',
    password: 'Contraseña',
    entrar: 'Entrar',
    noValidas: 'Credenciales no válidas.',
    bloqueado: 'Demasiados intentos. Prueba más tarde.',
    fallo: 'No se ha podido conectar con el servidor.',
  },
  en: {
    pagina: 'Sign in · CicloHub',
    idioma: 'Language',
    titulo: 'Sign in',
    intro: 'Access for bike service managers.',
    email: 'Email',
    password: 'Password',
    entrar: 'Sign in',
    noValidas: 'Invalid credentials.',
    bloqueado: 'Too many attempts. Try again later.',
    fallo: 'Could not connect to the server.',
  },
});

document.getElementById('formulario').addEventListener('submit', async (evento) => {
  evento.preventDefault();
  pantalla.avisar('');
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;
  if (!email.trim() || !password) return pantalla.avisar('noValidas');
  try {
    const respuesta = await fetch('sesion', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (respuesta.ok) return location.assign('panel.html');
    pantalla.avisar({ 401: 'noValidas', 429: 'bloqueado' }[respuesta.status] ?? 'fallo');
  } catch {
    pantalla.avisar('fallo');
  }
});
