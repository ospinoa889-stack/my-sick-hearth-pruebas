# Conectar tu Google Drive

Se hace una sola vez, es gratis y toma unos 10 minutos. Mejor desde un computador.
Google cambia a veces los nombres de los menús; si algo no se llama igual, busca lo más parecido.

1. **Crea un proyecto.** Entra a <https://console.cloud.google.com> con tu cuenta y crea un proyecto nuevo (por ejemplo «Mi música»).
2. **Activa la API de Drive.** Menú → *APIs y servicios* → *Biblioteca* → busca **Google Drive API** → *Habilitar*.
3. **Pantalla de consentimiento.** *APIs y servicios* → *Pantalla de consentimiento de OAuth* → usuarios **Externos** → ponle nombre y tu correo.
   En *Usuarios de prueba* añade **tu mismo correo**: sin eso Google no te deja entrar.
4. **Crea el Client ID.** *Credenciales* → *Crear credenciales* → *ID de cliente de OAuth* → tipo **Aplicación web**.
   En *Orígenes autorizados de JavaScript* pon exactamente `https://ospinoa889-stack.github.io` (sin barra ni nada al final).
5. **Pégalo en la app.** Copia el código que termina en `.apps.googleusercontent.com` y pégalo en
   *Tu música → Fuentes y calidad → Google Drive*.

La primera vez Google avisa que la app «no está verificada». Es la tuya: *Configuración avanzada* → *Continuar*.

El permiso de Google dura **una hora**. Las canciones ya guardadas en el celular suenan sin él. Cuando haga falta renovarlo,
la app te muestra un solo aviso y tú decides cuándo tocarlo.
