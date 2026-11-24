-- FichajeApp · Esquema de la base de datos (tarea T-04, plan 001, apartado 3).
--
-- Reglas comunes (plan 3.2):
-- - Instantes en DATETIME(6) y siempre en UTC (D-04, constitución art. IV).
-- - InnoDB y utf8mb4. Claves ajenas sin ON DELETE CASCADE: nada se borra (RN-15).
-- - Los valores fijos (tipo, estado, origen) se guardan como texto y se comprueban con CHECK.

CREATE TABLE empresa (
    id            BIGINT       NOT NULL AUTO_INCREMENT,
    nombre        VARCHAR(100) NOT NULL,
    zona_horaria  VARCHAR(50)  NOT NULL DEFAULT 'Europe/Madrid',
    PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE administrador (
    id                 BIGINT       NOT NULL AUTO_INCREMENT,
    empresa_id         BIGINT       NOT NULL,
    usuario            VARCHAR(50)  NOT NULL,
    hash_contrasena    VARCHAR(100) NOT NULL,   -- BCrypt (RNF-04)
    nombre             VARCHAR(100) NOT NULL,
    intentos_fallidos  INT          NOT NULL DEFAULT 0,   -- RN-16
    bloqueado_hasta    DATETIME(6)  NULL,
    activo             BOOLEAN      NOT NULL DEFAULT TRUE,
    PRIMARY KEY (id),
    CONSTRAINT uk_administrador_usuario UNIQUE (usuario),
    CONSTRAINT fk_administrador_empresa FOREIGN KEY (empresa_id) REFERENCES empresa (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE empleado (
    id                     BIGINT       NOT NULL AUTO_INCREMENT,
    empresa_id             BIGINT       NOT NULL,
    nombre                 VARCHAR(100) NOT NULL,
    apellidos              VARCHAR(150) NOT NULL,
    identificador_interno  VARCHAR(50)  NULL,   -- opcional (P-11)
    estado                 VARCHAR(10)  NOT NULL DEFAULT 'ACTIVO',
    dado_de_alta_en        DATETIME(6)  NOT NULL,
    dado_de_baja_en        DATETIME(6)  NULL,
    PRIMARY KEY (id),
    -- El identificador interno no se repite dentro de una empresa; se admiten varios nulos.
    CONSTRAINT uk_empleado_identificador UNIQUE (empresa_id, identificador_interno),
    CONSTRAINT ck_empleado_estado CHECK (estado IN ('ACTIVO', 'BAJA')),
    CONSTRAINT fk_empleado_empresa FOREIGN KEY (empresa_id) REFERENCES empresa (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Vinculación genérica por canal (D-08): añadir Slack o Teams no cambia el esquema.
CREATE TABLE vinculacion (
    id                BIGINT       NOT NULL AUTO_INCREMENT,
    empleado_id       BIGINT       NOT NULL,
    canal             VARCHAR(20)  NOT NULL,   -- TELEGRAM
    id_externo        VARCHAR(64)  NOT NULL,   -- identificador numérico de usuario (RN-13)
    chat_externo      VARCHAR(64)  NOT NULL,   -- chat privado al que se envían los avisos
    nombre_visible    VARCHAR(150) NOT NULL,   -- RF-21
    vinculada_en      DATETIME(6)  NOT NULL,
    desvinculada_en   DATETIME(6)  NULL,
    desvinculada_por  BIGINT       NULL,
    -- MySQL no tiene índices parciales: estas columnas solo tienen valor mientras la
    -- vinculación está activa, y su índice único impide dos vinculaciones activas.
    id_externo_activo VARCHAR(64) AS (IF(desvinculada_en IS NULL, id_externo, NULL)) STORED,
    empleado_activo   BIGINT      AS (IF(desvinculada_en IS NULL, empleado_id, NULL)) STORED,
    PRIMARY KEY (id),
    CONSTRAINT uk_vinculacion_cuenta_activa   UNIQUE (canal, id_externo_activo),   -- RN-13
    CONSTRAINT uk_vinculacion_empleado_activo UNIQUE (empleado_activo),
    CONSTRAINT fk_vinculacion_empleado FOREIGN KEY (empleado_id) REFERENCES empleado (id),
    CONSTRAINT fk_vinculacion_desvinculada_por FOREIGN KEY (desvinculada_por) REFERENCES administrador (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- El código se guarda solo como hash SHA-256 (D-09).
CREATE TABLE codigo_vinculacion (
    id            BIGINT      NOT NULL AUTO_INCREMENT,
    empleado_id   BIGINT      NOT NULL,
    hash_codigo   CHAR(64)    NOT NULL,
    generado_por  BIGINT      NOT NULL,
    generado_en   DATETIME(6) NOT NULL,
    caduca_en     DATETIME(6) NOT NULL,
    usado_en      DATETIME(6) NULL,
    anulado_en    DATETIME(6) NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_codigo_hash UNIQUE (hash_codigo),
    CONSTRAINT fk_codigo_empleado FOREIGN KEY (empleado_id) REFERENCES empleado (id),
    CONSTRAINT fk_codigo_generado_por FOREIGN KEY (generado_por) REFERENCES administrador (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Un fichaje nunca se modifica (RN-09, D-06). Su hora vigente sale de sus correcciones.
CREATE TABLE fichaje (
    id             BIGINT      NOT NULL AUTO_INCREMENT,
    empleado_id    BIGINT      NOT NULL,
    tipo           VARCHAR(10) NOT NULL,
    instante       DATETIME(6) NOT NULL,   -- hora del mensaje de Telegram (RN-07), en UTC
    origen         VARCHAR(12) NOT NULL,
    registrado_en  DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    INDEX ix_fichaje_empleado_instante (empleado_id, instante),
    CONSTRAINT ck_fichaje_tipo   CHECK (tipo IN ('ENTRADA', 'SALIDA')),
    CONSTRAINT ck_fichaje_origen CHECK (origen IN ('BOT', 'CORRECCION')),
    CONSTRAINT fk_fichaje_empleado FOREIGN KEY (empleado_id) REFERENCES empleado (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE correccion (
    id                 BIGINT       NOT NULL AUTO_INCREMENT,
    fichaje_id         BIGINT       NOT NULL,
    tipo               VARCHAR(15)  NOT NULL,
    instante_anterior  DATETIME(6)  NULL,
    instante_nuevo     DATETIME(6)  NULL,
    motivo             VARCHAR(500) NOT NULL,   -- obligatorio (RN-10)
    administrador_id   BIGINT       NOT NULL,
    realizada_en       DATETIME(6)  NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT ck_correccion_tipo   CHECK (tipo IN ('ANADIR', 'CAMBIAR_HORA', 'ANULAR')),
    CONSTRAINT ck_correccion_motivo CHECK (CHAR_LENGTH(TRIM(motivo)) > 0),
    CONSTRAINT fk_correccion_fichaje FOREIGN KEY (fichaje_id) REFERENCES fichaje (id),
    CONSTRAINT fk_correccion_administrador FOREIGN KEY (administrador_id) REFERENCES administrador (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Registro de acciones del administrador (RF-22, P2).
CREATE TABLE accion_admin (
    id                BIGINT      NOT NULL AUTO_INCREMENT,
    administrador_id  BIGINT      NOT NULL,
    accion            VARCHAR(50) NOT NULL,
    elemento          VARCHAR(50) NOT NULL,
    elemento_id       BIGINT      NULL,
    realizada_en      DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_accion_administrador FOREIGN KEY (administrador_id) REFERENCES administrador (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Avisos de tramo pendiente de salida ya enviados: uno por tramo (RF-20, P2).
CREATE TABLE aviso_tramo (
    fichaje_id  BIGINT      NOT NULL,
    enviado_en  DATETIME(6) NOT NULL,
    PRIMARY KEY (fichaje_id),
    CONSTRAINT fk_aviso_fichaje FOREIGN KEY (fichaje_id) REFERENCES fichaje (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Tablas técnicas (plan 3.1).

-- Protección frente a mensajes repetidos (RN-03, D-16): cada mensaje se atiende una vez.
CREATE TABLE mensaje_procesado (
    canal         VARCHAR(20) NOT NULL,
    id_mensaje    VARCHAR(64) NOT NULL,   -- en Telegram, el update_id
    procesado_en  DATETIME(6) NOT NULL,
    PRIMARY KEY (canal, id_mensaje)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Intentos fallidos de vinculación: se cuentan los de los últimos 15 minutos (RN-12).
CREATE TABLE intento_vinculacion_fallido (
    id          BIGINT      NOT NULL AUTO_INCREMENT,
    canal       VARCHAR(20) NOT NULL,
    id_externo  VARCHAR(64) NOT NULL,
    instante    DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    INDEX ix_intento_cuenta_instante (canal, id_externo, instante)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
