-- FichajeApp · Crear las bases de datos y los usuarios de MySQL (tarea T-03, decisión D-07).
--
-- Se ejecuta UNA VEZ, como root, desde la carpeta del proyecto. Las contraseñas no van en
-- este archivo: se pasan al ejecutarlo, y deben ser las mismas que pongas en el .env.
--
--   mysql -u root -p --init-command="SET @pass_app='...'; SET @pass_migra='...'" -e "source db/crear-usuarios.sql"
--
-- (Funciona igual en Linux, en la consola de Windows y en PowerShell.)
--
-- Se puede repetir sin problema: no borra nada y vuelve a poner las contraseñas.
--
-- Permisos (D-07):
--   fichajeapp_migra  lo usa solo Flyway: crea y modifica las tablas. Tiene GRANT OPTION
--                     para que las migraciones repartan los permisos de cada tabla.
--   fichajeapp        lo usa la aplicación: aquí solo recibe SELECT. Los INSERT y UPDATE
--                     se conceden tabla a tabla en la migración del esquema, porque MySQL
--                     no permite dar permisos sobre tablas que todavía no existen.
--                     Nunca tiene DELETE (RN-09, RN-15).

CREATE DATABASE IF NOT EXISTS fichajeapp      CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE DATABASE IF NOT EXISTS fichajeapp_test CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- Las contraseñas llegan en variables; QUOTE() las escapa.
SET @sql = CONCAT('CREATE USER IF NOT EXISTS ''fichajeapp_migra''@''localhost'' IDENTIFIED BY ', QUOTE(@pass_migra));
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;
SET @sql = CONCAT('ALTER USER ''fichajeapp_migra''@''localhost'' IDENTIFIED BY ', QUOTE(@pass_migra));
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

SET @sql = CONCAT('CREATE USER IF NOT EXISTS ''fichajeapp''@''localhost'' IDENTIFIED BY ', QUOTE(@pass_app));
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;
SET @sql = CONCAT('ALTER USER ''fichajeapp''@''localhost'' IDENTIFIED BY ', QUOTE(@pass_app));
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

-- Flyway: todo sobre las dos bases, con permiso para conceder permisos.
GRANT ALL PRIVILEGES ON fichajeapp.*      TO 'fichajeapp_migra'@'localhost' WITH GRANT OPTION;
GRANT ALL PRIVILEGES ON fichajeapp_test.* TO 'fichajeapp_migra'@'localhost' WITH GRANT OPTION;

-- Aplicación: solo lectura a nivel de base. El resto, en la migración (tabla a tabla).
GRANT SELECT ON fichajeapp.*      TO 'fichajeapp'@'localhost';
GRANT SELECT ON fichajeapp_test.* TO 'fichajeapp'@'localhost';

FLUSH PRIVILEGES;
