# HablaYa English

**Deja de estudiar inglés. Empieza a hablarlo.**

- App en vivo: https://hablayaenglish.vercel.app
- Repositorio: https://github.com/Ciscojes/hablaya

App web instalable (PWA) para aprender inglés desde cero practicando conversaciones reales, con gramática, pronunciación, listening, lectura y escritura en cada unidad.

## Qué incluye (v1)

- Nivel básico completo: unidades 0 a 10, examen final de conversación.
- Cada unidad: gramática, pronunciación, listening, lectura, writing y misión de conversación, más mini-test.
- Asistente de pronunciación con calificación por palabra (Web Speech API).
- Misiones de conversación guiadas por voz con "Sarah", más misiones según el área de trabajo elegida.
- Reto diario de 15 minutos con racha.
- Botón para instalar la app en el teléfono.

## Desarrollo

```bash
npm install
npm run dev      # servidor local
npm test         # pruebas
npm run build    # build de producción en dist/
npm run icons    # regenerar íconos PNG (requiere python3 + playwright)
```

## Notas de voz

- La voz y el reconocimiento usan las APIs del navegador: funcionan mejor en Chrome (Android, escritorio) y Safari (iOS). Si el navegador no tiene reconocimiento de voz, la app permite escribir la respuesta.
- La calificación de pronunciación v1 compara lo que el reconocedor entendió con la frase objetivo. Es una aproximación; la v2 puede conectar un servicio de evaluación por sonido (por ejemplo Azure Pronunciation Assessment).

## Despliegue

Pensado para Vercel (`hablaya.vercel.app`): framework Vite, comando `npm run build`, carpeta `dist`.
