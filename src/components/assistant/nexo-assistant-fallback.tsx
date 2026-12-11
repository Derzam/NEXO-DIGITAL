/**
 * NEXO-ASSISTANT-V1 · Póster del robot: un render estático de la misma escena 3D con la
 * paleta de Nexo. Se muestra mientras la escena no se ha cargado y queda como versión
 * definitiva sin WebGL, con movimiento reducido o con ahorro de datos.
 */
export const ASSISTANT_POSTER = { src: "/images/assistant/nexo-assistant.webp", width: 320, height: 400 } as const;

export function NexoAssistantFallback({ className }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- tiny fixed asset; next/image would add a runtime request chain.
    <img
      className={className}
      src={ASSISTANT_POSTER.src}
      width={ASSISTANT_POSTER.width}
      height={ASSISTANT_POSTER.height}
      alt=""
      decoding="async"
      fetchPriority="low"
      draggable={false}
      data-nexo-assistant-poster=""
    />
  );
}
