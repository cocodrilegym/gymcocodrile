# GYM BATTLE — Proyecto fuente

Este ZIP contiene el código actual de la aplicación, las pantallas, los recursos, los archivos de dependencias, las migraciones disponibles y las pruebas de seguridad. No es un ejecutable de Windows ni un instalador.

## Abrir el código localmente

1. Instala Bun y una versión vigente de Node.js.
2. Extrae el ZIP y abre una terminal en GYM-BATTLE.
3. Copia `.env.example` a `.env`. Solo incluye configuración pública del cliente.
4. Ejecuta `bun install` y después `bun run dev`.

Los datos y las cuentas siguen en Lovable Cloud; este ZIP no incluye una copia de los datos personales, sesiones ni claves privadas. Los archivos de migraciones documentan cambios, pero no son una copia de seguridad de la base de datos. El entrenador IA necesita servicios de servidor y una credencial privada que el entorno de Lovable proporciona: no se incluye en el ZIP y no funcionará por sí solo al ejecutar este código fuera de Lovable. El acceso social también depende de la configuración de Lovable.

## Convertirlo en aplicación de Windows

El proyecto actual usa React y TanStack Start: sigue siendo tecnología web, aunque se puede presentar en una ventana de escritorio con Electron. Eso no lo convierte en una aplicación nativa ni elimina su dependencia de internet.

Para conservar el entrenador IA sin meter claves privadas en el ejecutable, primero publica la app desde Lovable. Después se puede empaquetar un cliente Electron que abra esa dirección publicada. En Windows el paquete contendrá un `.exe` y sus archivos de apoyo; deben permanecer juntos. Un paquete sin firma puede provocar el aviso de editor desconocido de Windows.

Google bloquea el inicio de sesión dentro de Electron: para el cliente de escritorio hay que usar correo y contraseña o implementar un inicio de sesión externo compatible. No se ha modificado la autenticación en esta exportación.

No se incluye un `.exe` en esta entrega: la app todavía no está publicada y entregar un ejecutable vacío o conectado a una dirección de vista previa no sería una aplicación terminada.
