# 🎁 Regalista

**El regalo en grupo, sin caos de WhatsApp.** Nadie se descarga otra app para apuntar cumpleaños: Regalista funciona con **un enlace**. Creas el evento, lo compartes en el grupo y cada uno entra sin registro a poner su parte del bote, votar la idea y marcar quién lo compra para que no se repita.

## Qué hace

- 🎂 **Crear un cumpleaños** con fecha, objetivo de bote y pistas de gustos.
- 📲 **Compartir por enlace**: el evento viaja codificado en la propia URL (Web Share o copiar enlace), sin cuentas ni servidor.
- 💸 **Bote en grupo** con barra de progreso y aportaciones de 5/10/15/20 €.
- ❤️ **Ideas de regalo con votos**, precio y aviso de si cabe en el bote.
- 🛒 **«Lo compro yo»** para que nadie repita regalo, y marca de comprado.
- 📋 **Resumen listo para pegar** en el grupo de WhatsApp.
- 🎅 **Amigo invisible** en 10 segundos, con revelado secreto por persona.
- 💾 Persistencia en `localStorage`; demo con datos de ejemplo.

> **Demo:** no hay pagos reales ni registro. Todo vive en el navegador y en el enlace compartido.

## Desarrollo

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # chequeo TS + build en dist/
```

Publicable en GitHub Pages tal cual (`base: './'`): https://atuch17.github.io/Regalista/

## Idea de negocio (nota)

Como agenda de cumpleaños pierde contra el calendario del móvil. Como coordinador de regalos en grupo por enlace resuelve lo que el WhatsApp no resuelve. Monetización plausible: afiliación al comprar el regalo, no suscripción.
