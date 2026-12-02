# Examly

Banco de preguntas local para certificaciones. El banco inicial se distribuye
en `prisma/questions.db`, por lo que quien clone el repositorio recibirá las
preguntas existentes sin configurar una base de datos ni un archivo `.env`.

## Inicio

1. Instala las dependencias: `npm install`.
2. Genera el cliente de acceso: `npm run db:generate`.
3. Inicia la aplicación: `npm run dev`.
4. Abre `http://localhost:3000`.

Para inspeccionar y editar el banco directamente: `npm run db:studio`.

`npm run db:setup` aplica las migraciones pendientes cuando se publique una
nueva versión del esquema. No ejecutes `npm run db:seed` sobre el banco que se
distribuye: ese script solamente sirve para reconstruir una base de ejemplo.

## Modelo

- `Certificacion`: proveedor, código y versión de una certificación.
- `Tema`: pertenece a una certificación y puede tener un peso porcentual.
- `Pregunta`: enunciado, tipo, dificultad, explicación, estado y fecha de actualización.
- `Respuesta`: opciones de una pregunta; admite una o varias correctas.
- `PreguntaCertificacion` y `PreguntaTema`: permiten reutilizar una pregunta.
- `RecursoMultimedia`: imagen, audio, video o documento de una pregunta o respuesta.

Para recursos locales, añade el archivo al repositorio, por ejemplo en
`media/diagrama-vpc.png`, y guarda esa ruta relativa en el campo `url`.

## Estructura

- `app/`: interfaz React y rutas API de Next.js.
- `app/api/`: backend local; se ejecuta junto a la interfaz, no en un servidor externo.
- `lib/prisma.ts`: cliente compartido para consultar SQLite.
- `prisma/questions.db`: banco de preguntas que se distribuye al clonar.
