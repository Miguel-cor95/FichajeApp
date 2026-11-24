-- FichajeApp · Permisos del usuario de la aplicación, tabla a tabla (decisión D-07).
--
-- db/crear-usuarios.sql solo le da SELECT sobre toda la base. Aquí se añade lo justo para
-- escribir. MySQL no permite conceder permisos sobre tablas que todavía no existen, por eso
-- esto va en una migración, que ejecuta fichajeapp_migra (tiene GRANT OPTION).
--
-- El usuario fichajeapp NUNCA tiene DELETE (RN-15), y en fichaje y correccion solo puede
-- insertar: el registro no se reescribe (RN-09, constitución art. II).
-- Los nombres de tabla sin base de datos se refieren a la base en la que se ejecuta la
-- migración (fichajeapp o fichajeapp_test).

-- empresa: solo lectura (las empresas se cargan como datos iniciales, RF-15).
GRANT UPDATE         ON administrador               TO 'fichajeapp'@'localhost';   -- intentos fallidos (RN-16)
GRANT INSERT, UPDATE ON empleado                    TO 'fichajeapp'@'localhost';   -- alta, edición y baja
GRANT INSERT, UPDATE ON vinculacion                 TO 'fichajeapp'@'localhost';   -- vincular y desvincular
GRANT INSERT, UPDATE ON codigo_vinculacion          TO 'fichajeapp'@'localhost';   -- marcar usado o anulado
GRANT INSERT         ON fichaje                     TO 'fichajeapp'@'localhost';
GRANT INSERT         ON correccion                  TO 'fichajeapp'@'localhost';
GRANT INSERT         ON accion_admin                TO 'fichajeapp'@'localhost';
GRANT INSERT         ON aviso_tramo                 TO 'fichajeapp'@'localhost';
GRANT INSERT         ON mensaje_procesado           TO 'fichajeapp'@'localhost';
GRANT INSERT         ON intento_vinculacion_fallido TO 'fichajeapp'@'localhost';
