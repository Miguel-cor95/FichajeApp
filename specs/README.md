# Especificaciones (Spec-Driven Development)

FichajeApp se desarrolla con **Spec-Driven Development (SDD)**: primero se escribe
y se pule **qué** debe hacer la aplicación y **por qué**; después, **cómo** se va a
construir; y solo entonces se programa. El código se comprueba contra la
especificación, no contra lo que se recuerde de una conversación.

## Flujo y estado

| Paso | Documento | Estado |
|---|---|---|
| 0. Principios | [`constitucion.md`](constitucion.md) | ✅ v1.0 aprobada el 21/11 |
| 1. Especificación (qué y por qué) | [`001-fichaje-mvp/especificacion.md`](001-fichaje-mvp/especificacion.md) | ✅ Aprobada el 21/11 |
| 2. Aclaraciones | Apartado 11 de la especificación | ✅ 13 decisiones cerradas el 21/11 |
| 3. Plan técnico (cómo) | [`001-fichaje-mvp/plan.md`](001-fichaje-mvp/plan.md) | ✅ Aprobado: apartados 1–6 el 22/11, bot y panel (7–8) el 24/11 |
| 4. Tareas | [`001-fichaje-mvp/tareas.md`](001-fichaje-mvp/tareas.md) (se vuelcan a GitHub Projects) | ✅ Aprobado el 24/11 |
| 5. Implementación | Código | En curso. Base del proyecto (T-01 a T-07) y núcleo de fichajes y jornadas (T-08 a T-13) implementados. Punto de control del 26/11 alcanzado. Bot adelantado el 26/11: T-14, T-15 y T-17 a T-21 hechas; faltan el bucle de sondeo (T-16) y la prueba con el móvil (T-22). |

## Relación con la planificación

| Fase de `planificacion.md` | Pasos SDD |
|---|---|
| 1. Análisis (21/11) | 0, 1 y 2 |
| 2. Diseño (22/11 – 23/11) | 3 y 4 |
| 3. Implementación (24/11 – 01/12) | 5 |
| 4. Pruebas (26/11 – 02/12) | Verificar cada criterio de aceptación de la especificación |

## Relación con la memoria

- **8.1 Metodología:** este flujo.
- **4.1 Actores:** apartado 2 de la especificación.
- **4.2 Historias de usuario:** apartado 4 (HU-xx).
- **4.3 Requisitos funcionales:** apartado 5 (RF-xx).
- **4.4 Requisitos no funcionales:** apartado 7 (RNF-xx).
- **4.5 Reglas de negocio:** apartado 6 (RN-xx).
- **7. Pruebas:** los escenarios de aceptación de cada historia y las pruebas de cada RN.

## Trazabilidad

Cada tarea del plan cita los RF o RN que implementa, y cada prueba automática cita
la RN que comprueba. Así, en la memoria se puede mostrar que todo requisito tiene
código y prueba, y que no hay código sin requisito.
