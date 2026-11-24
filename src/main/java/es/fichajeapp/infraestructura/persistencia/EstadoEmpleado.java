package es.fichajeapp.infraestructura.persistencia;

/** Un empleado de baja no puede fichar, pero sus datos se conservan (RN-14). */
public enum EstadoEmpleado {
    ACTIVO,
    BAJA
}
