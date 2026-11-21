# Especificaciones (Spec-Driven Development)

FichajeApp se desarrolla con **Spec-Driven Development (SDD)**: primero se escribe
y se pule **qué** debe hacer la aplicación y **por qué**; después, **cómo** se va a
construir; y solo entonces se programa. El código se comprueba contra la
especificación, no contra lo que se recuerde de una conversación.

## Flujo y estado

| Paso | Documento | Estado |
|---|---|---|
| 0. Principios | [`constitucion.md`](constitucion.md) | Borrador v1.0 |
| 1. Especificación (qué y por qué) | [`001-fichaje-mvp/especificacion.md`](001-fichaje-mvp/especificacion.md) | Borrador, con preguntas abiertas |
| 2. Aclaraciones | Apartado 11 de la especificación | En curso |
| 3. Plan técnico (cómo) | `001-fichaje-mvp/plan.md` | Pendiente: se escribe cuando el paso 2 esté cerrado |
| 4. Tareas | `001-fichaje-mvp/tareas.md` (se vuelcan a GitHub Projects) | Pendiente |
| 5. Implementación | Código | No se empieza hasta cerrar los pasos 1 a 4 |

## Relación con la planificación

| Fase de `planificacion.md` | Pasos SDD |
|---|---|
| 1. Análisis (21/11 – 27/11) | 0, 1 y 2 |
| 2. Diseño (28/11 – 04/12) | 3 y 4 |
| 3. Implementación (05/12 – 21/12) | 5 |
| 4. Pruebas (22/12 – 26/12) | Verificar cada criterio de aceptación de la especificación |

## Relación con la memoria

- **8.1 Metodología:** este flujo.
- **4.1 Requisitos funcionales:** apartado 5 de la especificación (RF-xx).
- **4.2 Requisitos no funcionales:** apartado 7 (RNF-xx).
- **4.3 Reglas de negocio:** apartado 6 (RN-xx).
- **7. Pruebas:** los escenarios de aceptación de cada historia y las pruebas de cada RN.

## Trazabilidad

Cada tarea del plan cita los RF o RN que implementa, y cada prueba automática cita
la RN que comprueba. Así, en la memoria se puede mostrar que todo requisito tiene
código y prueba, y que no hay código sin requisito.
