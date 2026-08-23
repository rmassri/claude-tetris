# Clima

    Skill para consultar el clima de cualquier ubicación sin necesidad de API key, usando el servicio público wttr.in.

    ## Cómo usarla

    1. **Determinar la ubicación**
       - Si el usuario indicó una ciudad/ubicación (en `$ARGUMENTS` o en el mensaje), úsala.
       - Si no indicó ninguna, pregúntale qué ciudad quiere consultar (no asumas una ubicación por defecto).
       - Si el nombre de la ciudad es ambiguo (ej. "Santiago", "Córdoba", "San José" existen en varios países), pídele que aclare agregando el país, ej. `Santiago,Chile` en vez de `Santiago`.

    2. **Consultar los datos**
       - Usa la herramienta `WebFetch` con la URL:
         `https://wttr.in/<ubicacion>?format=j1`
         (reemplaza espacios por `+` o usa `Ciudad,País`).
       - En el `prompt` de WebFetch pide explícitamente: temperatura actual, sensación térmica (`FeelsLike`), descripción del clima, humedad, velocidad y dirección del viento, y si corresponde, pronóstico de los
    próximos días (`weather[].date`, `maxtempC`, `mintempC`, `chanceofrain`).

    3. **Presentar el resultado**
       - Responde en español, breve y concreto: ciudad, temperatura actual y sensación térmica, condición (soleado/nublado/lluvia/etc.), humedad y viento.
       - Si el usuario pidió pronóstico, agrega una lista corta con los próximos días (fecha, máx/mín, probabilidad de lluvia).

    4. **Vista rápida en ASCII (opcional)**
       - Si el usuario quiere algo más visual/tipo terminal, usa `https://wttr.in/<ubicacion>` (sin `?format=j1`) y muestra el resultado en un bloque de código tal como viene.
