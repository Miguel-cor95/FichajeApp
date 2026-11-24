-- FichajeApp · Datos de demostración (tarea T-06, RF-15, decisión D-11).
--
-- Solo se cargan con el perfil «demo». Son empresas y personas ficticias.
-- Las dos empresas sirven también para enseñar el aislamiento (RN-11) y la zona horaria
-- por empresa (P-05): la segunda está en Canarias, una hora menos que la península.
--
-- Acceso al panel de la demo (contraseña de demostración, no es un secreto):
--   marta / demo-fichaje   → Talleres Norte S.L.
--   jorge / demo-fichaje   → Panadería Atlántica S.L.
-- Las contraseñas se guardan con BCrypt (RNF-04); «{bcrypt}» indica el algoritmo a
-- Spring Security.
--
-- No hay fichajes: se crean en directo durante la demostración desde el bot.

INSERT INTO empresa (id, nombre, zona_horaria) VALUES
    (1, 'Talleres Norte S.L.',      'Europe/Madrid'),
    (2, 'Panadería Atlántica S.L.', 'Atlantic/Canary');

INSERT INTO administrador (id, empresa_id, usuario, hash_contrasena, nombre) VALUES
    (1, 1, 'marta', '{bcrypt}$2a$10$1phpkcUJRt71h6jUWtUo5.F4wx4ROQzwJ3Jm8MCkthgazZQ8.Dj9K', 'Marta Gil'),
    (2, 2, 'jorge', '{bcrypt}$2a$10$D4SddVEvPuw2AO1RGAPU5OHU4/aEiicWHg8txUXjg3IPb5XOgasLm', 'Jorge Díaz');

INSERT INTO empleado (empresa_id, nombre, apellidos, identificador_interno, dado_de_alta_en) VALUES
    (1, 'Ana',    'López Martín',   'TN-001', UTC_TIMESTAMP(6)),
    (1, 'Luis',   'Pérez Gómez',    'TN-002', UTC_TIMESTAMP(6)),
    (1, 'Carmen', 'Ruiz Navarro',   NULL,     UTC_TIMESTAMP(6)),
    (2, 'Pedro',  'Santana Rivero', 'PA-01',  UTC_TIMESTAMP(6)),
    (2, 'Elena',  'Hernández Cruz', 'PA-02',  UTC_TIMESTAMP(6)),
    (2, 'Raúl',   'Medina Suárez',  NULL,     UTC_TIMESTAMP(6));
