# Manaure · Valor presente neto del impuesto de transporte

Informe interactivo del producto P8 de la Fase 2 para el municipio de Manaure
(La Guajira): verificación del umbral de municipio no productor y cuantificación
del impuesto de transporte por gasoductos causado por el gas del campo Chuchupa.

Elaborado por **SASIR Consultoría y Desarrollo SAS** (NIT 900.896.577-7).

## Qué es

Un sitio estático de un solo archivo HTML más tres scripts. No necesita
servidor, compilación ni dependencias: basta servir la carpeta.

El panel de supuestos no muestra cifras precalculadas. `motor.js` reproduce la
función `vpn_escenario()` del análisis en R y recalcula el flujo mes a mes sobre
la curva de declinación proyectada, capitalizando el retroactivo. Mover un
control equivale a volver a correr el modelo.

## Archivos

| Archivo | Contenido |
|---|---|
| `index.html` | La página: estructura, estilos y textos |
| `datos.js` | Series mensuales, proyección por horizonte y resultados del análisis en R |
| `motor.js` | Motor de valor presente neto y punto de equilibrio |
| `pagina.js` | Composición de la página y gráficas en SVG |

## Publicar con GitHub Pages

1. En el repositorio, **Settings → Pages**.
2. En *Source*, elegir **Deploy from a branch**.
3. Rama `main`, carpeta `/ (root)`. Guardar.

La URL queda en `https://<usuario>.github.io/<repositorio>/` y tarda un par de
minutos en quedar disponible la primera vez.

## Verificación

Las cifras del sitio reproducen al peso las del análisis en R
(`Analisis_Manaure.Rmd`) y las del modelo en Excel. Los datos de origen son el
anexo de producción fiscalizada de la ANH, los boletines electrónicos de
operación de TGI y de Promigas, y las resoluciones de asignación del Sistema
General de Regalías.

Cifras en pesos constantes de diciembre de 2025. Período analizado: enero de
2012 a octubre de 2026.
