# FichajeApp

Registro de jornada laboral por Telegram, con un panel web para la empresa.

El empleado ficha la entrada y la salida con un toque desde un chat de Telegram, sin instalar
nada más. El administrador consulta, corrige y exporta los fichajes de su plantilla desde el
navegador. Varias empresas pueden compartir la misma instalación sin ver los datos de las demás.

Es mi proyecto de fin de ciclo de Desarrollo de Aplicaciones Multiplataforma (curso 2026/2027).

![Panel web con los fichajes de la semana](docs/memoria/img/panel_fichajes_captura.png)

## Por qué

El [artículo 34.9 del Estatuto de los Trabajadores](https://www.boe.es/buscar/act.php?id=BOE-A-2015-11430#a34)
obliga a registrar cada día a qué hora empieza y termina la jornada de cada trabajador, y a
conservar esos registros cuatro años. En teletrabajo, ese inicio suele quedarse en un «buenos
días, empiezo» por chat, que no sirve como registro. FichajeApp convierte ese mismo gesto en un
fichaje.

## Qué hace

**El empleado, desde Telegram**

- Vincula su cuenta con un código de un solo uso que le da la empresa.
- Ficha con los botones `Entrada` y `Salida`, y consulta sus horas con `Hoy` y `Semana`.
- Recibe un aviso si olvida fichar la salida o si la empresa corrige uno de sus fichajes.

**El administrador, desde el panel web**

- Da de alta y de baja a los empleados y genera sus códigos de vinculación.
- Ve los fichajes por empleado y por fechas, con los totales y los olvidos destacados.
- Corrige fichajes indicando siempre el motivo. El original no se borra y queda el historial.
- Exporta los registros de un periodo a CSV.

<p>
  <img src="docs/presentacion/img/bot_fichar.png" alt="Conversación con el bot: entrada, consulta de hoy y salida" width="400">
</p>

### Comandos del bot

| Comando | Qué hace |
|---|---|
| `/entrada` | Ficha la entrada. |
| `/salida` | Ficha la salida. |
| `/hoy` | Muestra los tramos y el total de hoy. |
| `/semana` | Muestra el total de cada día de la semana. |
| `/historial` | Muestra las jornadas de los últimos 30 días. |
| `/ayuda` | Explica qué se puede hacer. |

También vale escribir `entrada`, `salida`, `hoy` o `semana`. El bot solo funciona en chat privado.

## Reglas que cuida

- **Hora real:** cuenta la hora en que Telegram recibió el mensaje, aunque la aplicación estuviera
  parada en ese momento. Telegram guarda los mensajes pendientes 24 horas.
- **Sin duplicados:** si Telegram entrega dos veces el mismo mensaje, se registra un solo fichaje.
- **Olvidos:** una entrada sin salida pasa a «pendiente de salida» a las 16 horas. La aplicación
  no se inventa la hora: solo la cierra una corrección.
- **Noches y cambios de hora:** un turno que cruza la medianoche cuenta entero el día de la
  entrada, y la duración es siempre el tiempo real transcurrido.
- **Nada se borra:** el usuario de MySQL con el que trabaja la aplicación no tiene permiso para
  borrar en ninguna tabla, ni para modificar los fichajes y las correcciones.
- **Empresas aisladas:** pedir un dato de otra empresa devuelve un 404, como si no existiera.

La lista completa está en la [especificación](specs/001-fichaje-mvp/especificacion.md).

## Tecnologías

| Parte | Con qué está hecha |
|---|---|
| Lenguaje y base | Java 21, Spring Boot 4.1.3, Maven |
| Panel web | Thymeleaf y CSS, sin JavaScript; Spring Security |
| Bot | Telegram Bot API con *long polling*, llamada con el `RestClient` de Spring |
| Datos | MySQL 8, Spring Data JPA, Flyway |
| Pruebas | JUnit, Spring Boot Test y un MySQL real |

## Arquitectura

Es una sola aplicación Spring Boot con el bot y el panel, dividida en tres capas:

- **`dominio`**: las reglas del registro de jornada. Es Java puro, sin Spring ni base de datos.
- **`aplicacion`**: los casos de uso, como fichar, vincular, corregir o exportar.
- **`infraestructura`**: el bot, el panel web, la seguridad y el acceso a MySQL.

![Capas de la aplicación y sus dependencias](docs/memoria/img/arquitectura_capas.png)

Los casos de uso no conocen Telegram: avisan al empleado a través de la interfaz
`CanalMensajeria`. Así se podría añadir otro canal, como Slack o Teams, sin tocar las reglas. Las
decisiones y sus motivos están en el [plan técnico](specs/001-fichaje-mvp/plan.md).

## Ponerlo en marcha

Hace falta un JDK 21 o superior, Maven, MySQL 8 en el puerto 3306 y un bot de Telegram, que se
crea gratis hablando con [@BotFather](https://t.me/BotFather).

1. Clonar el repositorio:

   ```bash
   git clone https://github.com/Miguel-cor95/FichajeApp.git
   cd FichajeApp
   ```

2. Copiar `.env.ejemplo` como `.env` y rellenar sus cuatro valores: dos contraseñas de MySQL, que
   eliges tú, y el token y el nombre de usuario del bot. El `.env` está en `.gitignore` y no debe
   subirse nunca.

   ```bash
   cp .env.ejemplo .env
   ```

3. Crear las bases de datos y los usuarios de MySQL, poniendo las mismas contraseñas que en el
   `.env`: `@pass_app` es `FICHAJEAPP_DB_PASSWORD` y `@pass_migra` es
   `FICHAJEAPP_DB_MIGRA_PASSWORD`.

   ```bash
   mysql -u root -p --init-command="SET @pass_app='...'; SET @pass_migra='...'" -e "source db/crear-usuarios.sql"
   ```

4. Arrancar con el perfil `demo`, que carga los datos de demostración y enciende el bot. Las
   tablas las crea Flyway en el primer arranque.

   ```bash
   mvn spring-boot:run -Dspring-boot.run.profiles=demo
   ```

5. Entrar en <http://localhost:8080> con uno de estos usuarios. Las empresas y las personas son
   ficticias.

   | Usuario | Contraseña | Empresa |
   |---|---|---|
   | `marta` | `demo-fichaje` | Talleres Norte S.L. |
   | `jorge` | `demo-fichaje` | Panadería Atlántica S.L. (hora de Canarias) |

6. Para fichar, abrir la ficha de un empleado en el panel, generar su código y enviárselo al bot
   por Telegram.

Si MySQL está en otro puerto, se puede indicar en el `.env` con la línea
`spring.datasource.url=jdbc:mysql://localhost:3307/fichajeapp`.

## Pruebas

Hay 210 pruebas automáticas: 82 unitarias y 128 de integración.

```bash
mvn test
```

Ejecuta solo las unitarias, que no necesitan MySQL ni el token del bot.

```bash
mvn verify
```

Ejecuta todas. Las de integración usan la base de datos `fichajeapp_test`, que se crea en el paso 3,
y tampoco necesitan el token. Si MySQL está en otro puerto:

```bash
SPRING_DATASOURCE_URL=jdbc:mysql://localhost:3307/fichajeapp_test mvn verify
```

## Limitaciones

- Está pensada como demostración en local. Publicarla en Internet exigiría HTTPS.
- Las empresas y los administradores se cargan como datos iniciales: no se crean desde el panel.
- Excel en la web no separa solo las columnas del CSV y hay que hacerlo a mano. En LibreOffice se
  abre bien directamente.
- Los chats con bots de Telegram no tienen cifrado de extremo a extremo. Por eso el bot solo
  trata los datos necesarios para fichar y consultar las horas.

## Documentación

He seguido *Spec-Driven Development*: primero escribí qué debía hacer la aplicación, después cómo,
y solo entonces se programó.

| Documento | Qué contiene |
|---|---|
| [Constitución](specs/constitucion.md) | Los principios del proyecto. |
| [Especificación](specs/001-fichaje-mvp/especificacion.md) | Historias de usuario, requisitos y reglas de negocio. |
| [Plan técnico](specs/001-fichaje-mvp/plan.md) | Arquitectura, modelo de datos, bot y pantallas. |
| [Tareas](specs/001-fichaje-mvp/tareas.md) | Los pasos de la implementación. |
| [Memoria (PDF)](docs/memoria/Memoria_FichajeApp.pdf) | La memoria completa del proyecto. |

## Autor y uso de IA

Miguel Cortés Dos Santos.

He usado Claude Code (Anthropic) como apoyo durante todo el proyecto: para debatir la arquitectura
y las alternativas, y para hacer gran parte del código, de las pruebas y de la documentación. La
idea, los requisitos y las decisiones son míos.
